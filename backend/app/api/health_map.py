from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.db_models import FieldModel, HealthZoneModel

router = APIRouter()

@router.get("/{field_id}/health-map")
def get_health_map(field_id: str, db: Session = Depends(get_db)):
    field = db.query(FieldModel).filter(FieldModel.id == field_id).first()
    if not field:
        return []
    zones = db.query(HealthZoneModel).filter(HealthZoneModel.field_id == field_id).all()
    return [
        {
            "id": zone.id,
            "fieldId": zone.field_id,
            "name": zone.geometry_json.get("name", zone.zone_type) if isinstance(zone.geometry_json, dict) else zone.zone_type,
            "zoneType": zone.zone_type,
            "score": zone.score,
            "areaHa": zone.geometry_json.get("areaHa") if isinstance(zone.geometry_json, dict) else None,
            "coordinates": zone.geometry_json.get("coordinates", []) if isinstance(zone.geometry_json, dict) else [],
            "anomalyType": zone.geometry_json.get("anomalyType") if isinstance(zone.geometry_json, dict) else None,
            "details": zone.geometry_json.get("details", "") if isinstance(zone.geometry_json, dict) else "",
            "overlaySource": zone.geometry_json.get("overlaySource", "analysis-derived") if isinstance(zone.geometry_json, dict) else "analysis-derived",
        }
        for zone in zones
        if isinstance(zone.geometry_json, dict) and zone.geometry_json.get("coordinates")
    ]
