from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import LocationModel

router = APIRouter()

def serialize_location(location: LocationModel) -> dict:
    return {"latitude": location.latitude, "longitude": location.longitude, "accuracy": location.accuracy, "altitude": location.altitude, "heading": location.heading, "speed": location.speed, "timestamp": int(location.recorded_at.timestamp() * 1000)}

@router.get("/current")
def current_location(db: Session = Depends(get_db)):
    location = db.query(LocationModel).order_by(LocationModel.recorded_at.desc()).first()
    if not location:
        return {"available": False, "message": "No location has been recorded with user permission."}
    return {"available": True, **serialize_location(location)}

@router.post("")
def save_location(payload: dict, db: Session = Depends(get_db)):
    if "latitude" not in payload or "longitude" not in payload:
        return {"available": False, "message": "Latitude and longitude are required."}
    location = LocationModel(id=f"loc-{uuid4().hex[:12]}", latitude=payload["latitude"], longitude=payload["longitude"], accuracy=payload.get("accuracy"), altitude=payload.get("altitude"), heading=payload.get("heading"), speed=payload.get("speed"), recorded_at=datetime.fromtimestamp(payload.get("timestamp", datetime.utcnow().timestamp() * 1000) / 1000))
    db.add(location)
    db.commit()
    db.refresh(location)
    return {"available": True, **serialize_location(location)}

@router.get("/history")
def location_history(limit: int = 50, db: Session = Depends(get_db)):
    return [serialize_location(item) for item in db.query(LocationModel).order_by(LocationModel.recorded_at.desc()).limit(min(limit, 200)).all()]