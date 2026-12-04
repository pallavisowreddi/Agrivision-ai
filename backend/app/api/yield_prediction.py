from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.db_models import FieldModel, FieldAnalysisModel, YieldPredictionModel
from uuid import uuid4
from app.schemas.api_schemas import YieldPredictRequest
from app.ml.common.model_loader import model_registry

router = APIRouter()


def build_model_not_ready_error():
    return {
        "error": True,
        "code": "MODEL_NOT_READY",
        "message": "Yield model is currently unavailable. Model: yield_model_v1. Status: NOT READY.",
        "details": "The yield regression model has not been trained or loaded. Configure YIELD_MODEL_PATH and provide a valid trained artifact before prediction.",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "model_name": "yield_model_v1",
        "model_version": "v1",
        "next_action": "Train or load the yield model before requesting predictions.",
    }


@router.post("/predict")
def predict_yield(req: YieldPredictRequest, db: Session = Depends(get_db)):
    field = db.query(FieldModel).filter(FieldModel.id == req.fieldId).first() if req.fieldId else None
    analysis = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == req.fieldId).order_by(FieldAnalysisModel.created_at.desc()).first() if req.fieldId else None
    health_score = analysis.health_score if analysis else (req.healthScore if req.healthScore is not None else 88.0)
    affected_pct = analysis.risk_percentage if analysis else (req.affectedAreaPercent if req.affectedAreaPercent is not None else 8.5)

    engine = model_registry.get_yield_model()
    if getattr(engine, "model", None) is None:
        raise HTTPException(status_code=503, detail=build_model_not_ready_error())
    try:
        result = engine.predict(
            crop=req.crop,
            rainfall=req.rainfallMm,
            temp=req.temperatureCelsius,
            fert=req.fertilizerKgPerHa,
            pest=req.pesticideKgPerHa,
            area_ha=req.areaHectares or 10.0,
            health_score=health_score,
            affected_pct=affected_pct,
        )
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail={
                "error": True,
                "code": "MODEL_NOT_READY",
                "message": "Yield model is currently unavailable.",
                "details": str(error),
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "model_name": "yield_model_v1",
                "model_version": "v1",
                "next_action": "Train or load the yield model before requesting predictions.",
            },
        ) from error

    prediction_id = f"yp-{uuid4().hex[:12]}"
    db.add(YieldPredictionModel(id=prediction_id, field_id=field.id if field else None, crop=req.crop, predicted_yield=result["predictedYield"], unit=result["unit"], features_json={**req.model_dump(), "healthScore": health_score, "affectedAreaPercent": affected_pct}))
    db.commit()
    return {
        "id": prediction_id,
        **result,
        "features": {**req.model_dump(), "healthScore": health_score, "affectedAreaPercent": affected_pct},
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
