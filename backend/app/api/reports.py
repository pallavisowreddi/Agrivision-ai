from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
import io
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.db_models import FieldModel, FieldAnalysisModel, DiseasePredictionModel, YieldPredictionModel

router = APIRouter()

def build_report(field_id: str, db: Session) -> dict:
    field = db.query(FieldModel).filter(FieldModel.id == field_id).first()
    if not field:
        raise HTTPException(status_code=404, detail="Field not found.")
    analysis = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == field_id).order_by(FieldAnalysisModel.created_at.desc()).first()
    disease = db.query(DiseasePredictionModel).filter(DiseasePredictionModel.field_id == field_id).order_by(DiseasePredictionModel.created_at.desc()).first()
    yield_prediction = db.query(YieldPredictionModel).filter(YieldPredictionModel.field_id == field_id).order_by(YieldPredictionModel.created_at.desc()).first()
    return {
        "id": f"report-{field_id}",
        "fieldId": field_id,
        "fieldName": field.name,
        "crop": field.crop,
        "area": field.area,
        "reportType": "comprehensive",
        "analysis": analysis.analysis_json if analysis else None,
        "disease": ({"id": disease.id, **(disease.recommendation_json or {}), "cropType": disease.crop_type, "confidence": disease.confidence, "disease": disease.disease, "riskLevel": disease.risk_level} if disease else None),
        "yieldPred": ({"id": yield_prediction.id, **(yield_prediction.features_json or {}), "predictedYield": yield_prediction.predicted_yield, "unit": yield_prediction.unit} if yield_prediction else None),
        "summary": "Stored records are shown below. Missing analyses are marked Not available.",
        "recommendations": ["No recommendations are available without a stored analysis record."],
        "generatedAt": field.updated_at.isoformat() if field.updated_at else None,
        "author": "AgriVision AI",
    }

@router.get("/{field_id}")
def get_report(field_id: str, db: Session = Depends(get_db)):
    return build_report(field_id, db)

@router.get("/{field_id}/pdf")
def get_pdf_report(field_id: str, db: Session = Depends(get_db)):
    report = build_report(field_id, db)
    field = db.query(FieldModel).filter(FieldModel.id == field_id).first()
    analysis = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == field_id).order_by(FieldAnalysisModel.created_at.desc()).first()
    disease = db.query(DiseasePredictionModel).filter(DiseasePredictionModel.field_id == field_id).order_by(DiseasePredictionModel.created_at.desc()).first()
    yield_prediction = db.query(YieldPredictionModel).filter(YieldPredictionModel.field_id == field_id).order_by(YieldPredictionModel.created_at.desc()).first()
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    
    # Title & Header
    p.setFont("Helvetica-Bold", 20)
    p.drawString(50, 750, "AgriVision AI — Field Audit Report")
    
    p.setFont("Helvetica", 10)
    p.drawString(50, 730, f"Field: {field.name} | ID: {field_id}")
    p.line(50, 720, 560, 720)
    
    # Summary Section
    p.setFont("Helvetica-Bold", 14)
    p.drawString(50, 690, "1. Executive Summary")
    p.setFont("Helvetica", 10)
    p.drawString(50, 670, f"Health score: {analysis.health_score if analysis else 'Not available'}")
    p.drawString(50, 655, f"Affected area: {analysis.risk_percentage if analysis else 'Not available'}%")
    
    # Pathology
    p.setFont("Helvetica-Bold", 14)
    p.drawString(50, 620, "2. Pathology Diagnostic")
    p.setFont("Helvetica", 10)
    p.drawString(50, 600, f"Disease: {disease.disease if disease else 'Not available'}")
    p.drawString(50, 585, f"Confidence: {disease.confidence if disease else 'Not available'}")
    
    # Yield
    p.setFont("Helvetica-Bold", 14)
    p.drawString(50, 550, "3. Agronomic Yield Forecast")
    p.setFont("Helvetica", 10)
    p.drawString(50, 530, f"Predicted yield: {yield_prediction.predicted_yield if yield_prediction else 'Not available'} {yield_prediction.unit if yield_prediction else ''}")
    
    # Action Plan
    p.setFont("Helvetica-Bold", 14)
    p.drawString(50, 495, "4. Prioritized Action Plan")
    p.setFont("Helvetica", 10)
    p.drawString(60, 475, "No recommendations can be derived without real analysis records.")
    
    # Footer
    p.line(50, 50, 560, 50)
    p.setFont("Helvetica-Oblique", 9)
    p.drawString(50, 35, "AgriVision AI — report contains only available stored records and explicit unavailable states.")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    pdf_bytes = buffer.getvalue()
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=AgriVision_Report_{field_id}.pdf"}
    )
