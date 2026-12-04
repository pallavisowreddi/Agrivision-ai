import os
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Header
from sqlalchemy.orm import Session
from uuid import uuid4
from app.database import get_db
from app.models.db_models import DiseasePredictionModel
from app.api.auth import get_current_user_from_token
from app.ml.common.model_loader import model_registry

router = APIRouter()

UPLOADS_ROOT = "/tmp/uploads" if os.getenv("VERCEL") else os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "uploads"))
LEAVES_DIR = os.path.join(UPLOADS_ROOT, "leaves")
os.makedirs(LEAVES_DIR, exist_ok=True)

def build_model_not_ready_error(details: str):
    return {
        "error": True,
        "code": "MODEL_NOT_READY",
        "message": "Disease model is currently unavailable. Status: NOT READY.",
        "details": details,
        "model_name": "disease_model",
        "model_version": "v1",
        "next_action": "Configure DISEASE_MODEL_PATH and provide a valid trained artifact before disease prediction.",
    }

@router.post("/predict")
async def predict_disease(
    file: UploadFile = File(...),
    crop_type: str = Form("Maize"),
    field_id: str | None = Form(None),
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    image_bytes = await file.read()
    engine = model_registry.get_disease_model()
    if not engine.available:
        raise HTTPException(
            status_code=503,
            detail=build_model_not_ready_error("Disease model unavailable. Configure DISEASE_MODEL_PATH."),
        )
    try:
        result = engine.predict(image_bytes=image_bytes, crop_type=crop_type)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=build_model_not_ready_error(str(error))) from error
    
    prediction_id = f"dis-{uuid4().hex[:12]}"
    
    # Save uploaded leaf image to disk storage
    ext = os.path.splitext(file.filename or "leaf.jpg")[1] or ".jpg"
    leaf_filename = f"{prediction_id}{ext}"
    with open(os.path.join(LEAVES_DIR, leaf_filename), "wb") as f_leaf:
        f_leaf.write(image_bytes)
    image_url = f"/uploads/leaves/{leaf_filename}"

    user = get_current_user_from_token(authorization, db)

    db.add(DiseasePredictionModel(
        id=prediction_id,
        field_id=field_id,
        user_id=user.id if user else None,
        image_path=image_url,
        crop_type=crop_type,
        disease=result["disease"],
        confidence=result["confidence"],
        risk_level=result["riskLevel"],
        recommendation_json=result,
    ))
    db.commit()

    return {"id": prediction_id, "fieldId": field_id, **result, "imageUrl": image_url}

@router.get("/history")
def get_disease_history(limit: int = 20, db: Session = Depends(get_db)):
    records = db.query(DiseasePredictionModel).order_by(DiseasePredictionModel.created_at.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "fieldId": r.field_id,
            "cropType": r.crop_type,
            "disease": r.disease,
            "confidence": r.confidence,
            "riskLevel": r.risk_level,
            "imageUrl": r.image_path,
            "createdAt": r.created_at.isoformat() if r.created_at else None,
            "recommendation": r.recommendation_json,
        }
        for r in records
    ]
