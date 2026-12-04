from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from uuid import uuid4
from app.database import get_db
from app.models.db_models import AssistantMessageModel, FieldAnalysisModel, FieldModel
from app.schemas.api_schemas import AssistantChatRequest, AssistantChatResponse

router = APIRouter()

@router.post("/chat", response_model=AssistantChatResponse)
def chat_assistant(req: AssistantChatRequest, db: Session = Depends(get_db)):
    message = req.message.strip()
    lower = message.lower()
    field = db.query(FieldModel).filter(FieldModel.id == req.field_id).first() if req.field_id else None
    analysis = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == req.field_id).order_by(FieldAnalysisModel.created_at.desc()).first() if req.field_id else None

    if req.field_id and any(term in lower for term in ("health", "status", "risk", "analysis", "field")):
        if not field:
            reply = "That field is not available in the database. I can still answer general agriculture questions, or you can select a real field."
        elif not analysis:
            reply = f"{field.name} is registered, but it has no stored field analysis yet. Upload an aerial image and run Field Analysis before asking for field-specific health or risk guidance."
        else:
            reply = f"The latest stored analysis for {field.name} reports a health score of {analysis.health_score}% and {analysis.risk_percentage}% affected area."
    elif any(term in lower for term in ("disease", "blight", "rust", "leaf", "leaves", "pathology")):
        reply = "For leaf disease concerns, inspect both sides of representative leaves, record crop growth stage and recent weather, and compare symptoms with a validated crop-specific diagnostic model. Do not treat Agriculture-Vision aerial anomaly classes as leaf diseases."
    elif any(term in lower for term in ("soil", "fertilizer", "fertiliser", "nutrient")):
        reply = "Use a recent soil test to guide fertilizer rates. Match nitrogen, phosphorus, potassium, pH, and organic matter recommendations to the crop and growth stage, and avoid applying nutrients without measured field conditions."
    elif any(term in lower for term in ("weed", "irrigation", "water", "moisture")):
        reply = "For weeds and irrigation, scout by field zone, confirm the weed species and soil moisture, then use targeted control and irrigation scheduling based on crop stage, weather, and measured soil water rather than a uniform field-wide treatment."
    elif any(term in lower for term in ("agriculture-vision", "aerial", "drone", "anomaly", "segmentation")):
        reply = "Agriculture-Vision is an aerial farmland anomaly segmentation dataset. Its classes include patterns such as weed clusters, standing water, waterways, cloud shadow, double plant, and planter skip; it is not a crop leaf disease dataset."
    elif any(term in lower for term in ("yield", "harvest", "production")):
        reply = "Yield prediction requires a trained, loaded model plus measured agronomic inputs. This installation does not fabricate a yield estimate when the trained yield_model_v1.pkl artifact is unavailable."
    else:
        reply = "I can help with crop health, leaves and diseases, soil and fertilizer, weeds, irrigation, Agriculture-Vision anomaly segmentation, and general farming practices. Ask a specific agriculture question, or select a real field for stored field-analysis context."

    db.add(AssistantMessageModel(id=f"msg-{uuid4().hex[:12]}", field_id=field.id if field else None, user_message=message, assistant_response=reply))
    db.commit()
    return {"reply": reply}
