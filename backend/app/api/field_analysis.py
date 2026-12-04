import os
import io
import base64
from typing import Optional
from uuid import uuid4
from datetime import datetime
from math import cos, radians, sqrt
from PIL import Image
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import FieldModel, FieldAnalysisModel, FieldImage, HealthZoneModel
from app.api.auth import get_current_user_from_token
from app.ml.common.model_loader import model_registry

router = APIRouter()

UPLOADS_ROOT = "/tmp/uploads" if os.getenv("VERCEL") else os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "uploads"))
FIELDS_DIR = os.path.join(UPLOADS_ROOT, "fields")
MASKS_DIR = os.path.join(UPLOADS_ROOT, "masks")
os.makedirs(FIELDS_DIR, exist_ok=True)
os.makedirs(MASKS_DIR, exist_ok=True)

def _field_coordinates(field: FieldModel) -> list[list[float]]:
    boundary = field.boundary_geojson if isinstance(field.boundary_geojson, dict) else None
    if boundary and boundary.get("type") == "Polygon" and boundary.get("coordinates"):
        return [[point[1], point[0]] for point in boundary["coordinates"][0]]
    if field.latitude is None or field.longitude is None:
        return []
    side_km = sqrt(max(field.area or 1.0, 1.0) / 100.0)
    lat_delta = side_km / 111.0
    lon_delta = side_km / max(1.0, 111.0 * abs(cos(radians(field.latitude))))
    return [
        [field.latitude - lat_delta / 2, field.longitude - lon_delta / 2],
        [field.latitude - lat_delta / 2, field.longitude + lon_delta / 2],
        [field.latitude + lat_delta / 2, field.longitude + lon_delta / 2],
        [field.latitude + lat_delta / 2, field.longitude - lon_delta / 2],
        [field.latitude - lat_delta / 2, field.longitude - lon_delta / 2],
    ]

def _zone_type(score: float) -> str:
    if score >= 75:
        return "healthy"
    if score >= 50:
        return "moderate_risk"
    if score >= 25:
        return "high_risk"
    return "critical"

def build_model_not_ready_error(model_name: str, details: str):
    return {
        "error": True,
        "code": "MODEL_NOT_READY",
        "message": f"{model_name} is currently unavailable. Status: NOT READY.",
        "details": details,
        "model_name": model_name,
        "model_version": "v1",
        "next_action": f"Configure a trained {model_name} artifact before requesting predictions.",
    }

@router.post("/upload")
async def upload_field_image(
    file: UploadFile = File(...),
    field_id: Optional[str] = Form(None),
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    if field_id and not db.query(FieldModel).filter(FieldModel.id == field_id).first():
        raise HTTPException(status_code=404, detail="Field not found.")
    if file.content_type not in {"image/png", "image/jpeg", "image/tiff", "image/webp"}:
        raise HTTPException(status_code=415, detail="Unsupported image type.")
    content = await file.read()
    if not content or len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image is empty or exceeds the 50 MB limit.")
    try:
        Image.open(io.BytesIO(content)).verify()
    except Exception as error:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.") from error

    upload_id = f"up-{uuid4().hex[:12]}"
    ext = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    saved_filename = f"{upload_id}{ext}"
    file_path = os.path.join(FIELDS_DIR, saved_filename)
    with open(file_path, "wb") as f:
        f.write(content)
    
    relative_url = f"/uploads/fields/{saved_filename}"

    if field_id:
        db.add(FieldImage(id=upload_id, field_id=field_id, filename=file.filename or "uploaded-image", path=relative_url, uploaded_at=datetime.utcnow()))
        db.commit()

    return {
        "upload_id": upload_id,
        "filename": file.filename,
        "size_bytes": len(content),
        "content_type": file.content_type,
        "url": relative_url,
        "status": "uploaded"
    }

@router.post("/analyze")
async def analyze_field(
    file: Optional[UploadFile] = File(None),
    field_id: Optional[str] = Form(None),
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    if file is None:
        raise HTTPException(status_code=400, detail="A real uploaded field image is required.")
    image_bytes = await file.read()
    if file.content_type not in {"image/png", "image/jpeg", "image/tiff", "image/webp"}:
        raise HTTPException(status_code=415, detail="Unsupported image type.")
        
    field = db.query(FieldModel).filter(FieldModel.id == field_id).first() if field_id else None
    if field_id and not field:
        raise HTTPException(status_code=404, detail="Field not found.")

    user = get_current_user_from_token(authorization, db)

    engine = model_registry.get_segmentation_model()
    if not engine.available:
        raise HTTPException(
            status_code=503,
            detail=build_model_not_ready_error(
                "field_segmentation_model",
                "Configure SEGMENTATION_MODEL_PATH and provide a valid trained artifact before field analysis.",
            ),
        )
    try:
        analysis_res = engine.predict(image_bytes=image_bytes, total_area_ha=field.area if field else None)
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail=build_model_not_ready_error("field_segmentation_model", str(error)),
        ) from error
    
    analysis_id = f"fa-{uuid4().hex[:12]}"
    
    # Save original image to disk storage
    img_ext = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    img_saved_name = f"{analysis_id}_orig{img_ext}"
    with open(os.path.join(FIELDS_DIR, img_saved_name), "wb") as f_out:
        f_out.write(image_bytes)
    image_url = f"/uploads/fields/{img_saved_name}"

    # Save anomaly overlay mask to disk storage & generate base64 data URL
    mask_bytes = analysis_res.pop("maskOverlayPng", None)
    mask_url = None
    mask_file_url = None
    if mask_bytes:
        mask_saved_name = f"{analysis_id}_mask.png"
        with open(os.path.join(MASKS_DIR, mask_saved_name), "wb") as f_mask:
            f_mask.write(mask_bytes)
        mask_file_url = f"/uploads/masks/{mask_saved_name}"
        mask_url = f"data:image/png;base64,{base64.b64encode(mask_bytes).decode('ascii')}"

    analysis_res["imageUrl"] = image_url
    analysis_res["maskUrl"] = mask_url or mask_file_url

    if field:
        db.add(FieldAnalysisModel(
            id=analysis_id,
            field_id=field.id,
            user_id=user.id if user else None,
            image_path=image_url,
            mask_path=mask_file_url,
            health_score=analysis_res["healthScore"],
            risk_percentage=analysis_res["riskPercentage"],
            affected_area=analysis_res["affectedAreaHectares"],
            healthy_area=analysis_res["healthyAreaHectares"],
            analysis_json=analysis_res,
        ))
        coordinates = _field_coordinates(field)
        if coordinates:
            db.query(HealthZoneModel).filter(HealthZoneModel.field_id == field.id).delete()
            db.add(HealthZoneModel(
                id=f"hz-{uuid4().hex[:12]}",
                field_id=field.id,
                zone_type=_zone_type(analysis_res["healthScore"]),
                score=analysis_res["healthScore"],
                geometry_json={
                    "name": "Latest analyzed field health",
                    "areaHa": field.area,
                    "coordinates": coordinates,
                    "anomalyType": analysis_res["anomalies"][0]["type"] if analysis_res["anomalies"] else None,
                    "details": analysis_res["summary"],
                    "overlaySource": "analysis-derived",
                },
            ))
        db.commit()

    return {
        "id": analysis_id,
        "fieldId": field.id if field else None,
        "fieldName": field.name if field else None,
        "imageUrl": image_url,
        **analysis_res
    }

@router.get("/{field_id}/analysis/latest")
def get_latest_analysis(field_id: str, db: Session = Depends(get_db)):
    analysis = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == field_id).order_by(FieldAnalysisModel.created_at.desc()).first()
    return analysis.analysis_json if analysis else None

@router.get("/history")
def get_analyses_history(limit: int = 20, db: Session = Depends(get_db)):
    records = db.query(FieldAnalysisModel).order_by(FieldAnalysisModel.created_at.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "fieldId": r.field_id,
            "healthScore": r.health_score,
            "riskPercentage": r.risk_percentage,
            "affectedArea": r.affected_area,
            "healthyArea": r.healthy_area,
            "imageUrl": r.image_path,
            "maskUrl": r.mask_path,
            "createdAt": r.created_at.isoformat() if r.created_at else None,
        }
        for r in records
    ]
