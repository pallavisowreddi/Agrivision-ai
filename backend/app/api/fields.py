import json
from math import cos, radians
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.db_models import FieldModel, FieldAnalysisModel
from app.schemas.api_schemas import FieldCreate

router = APIRouter()


def _nearby_field_from_element(element: dict, latitude: float, longitude: float) -> dict | None:
    geometry = element.get("geometry") or []
    if len(geometry) < 3:
        return None
    coordinates = [[point["lat"], point["lon"]] for point in geometry if "lat" in point and "lon" in point]
    if len(coordinates) < 3:
        return None
    center_lat = sum(point[0] for point in coordinates) / len(coordinates)
    center_lon = sum(point[1] for point in coordinates) / len(coordinates)
    tags = element.get("tags") or {}
    name = tags.get("name") or f"Nearby crop field {element.get('id')}"
    return {
        "id": f"osm-{element.get('type', 'way')}-{element.get('id')}",
        "name": name,
        "crop": tags.get("crop", "Unknown crop"),
        "location": "OpenStreetMap nearby field",
        "area": None,
        "latitude": center_lat,
        "longitude": center_lon,
        "boundaryGeojson": {"type": "Polygon", "coordinates": [[[point[1], point[0]] for point in coordinates]]},
        "source": "openstreetmap",
        "distanceKm": round(((center_lat - latitude) ** 2 + ((center_lon - longitude) * cos(radians(latitude))) ** 2) ** 0.5 * 111, 2),
        "healthScore": None,
        "healthSource": "unavailable_until_field_analysis",
    }

def serialize_field(field: FieldModel, db: Session) -> dict:
    analysis = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == field.id).order_by(FieldAnalysisModel.created_at.desc()).first()
    health_score = analysis.health_score if analysis else None
    status = None
    if health_score is not None:
        status = "healthy" if health_score >= 75 else "moderate" if health_score >= 50 else "high_risk"
    return {
        "id": field.id,
        "name": field.name,
        "crop": field.crop,
        "location": field.location,
        "area": field.area,
        "latitude": field.latitude,
        "longitude": field.longitude,
        "locationAccuracy": field.location_accuracy,
        "boundaryGeojson": field.boundary_geojson,
        "areaSource": field.area_source,
        "healthScore": health_score,
        "lastAnalysisDate": analysis.created_at.isoformat() if analysis and analysis.created_at else None,
        "status": status,
        "createdAt": field.created_at.isoformat() if field.created_at else None,
        "updatedAt": field.updated_at.isoformat() if field.updated_at else None,
    }

@router.get("")
def get_fields(db: Session = Depends(get_db)):
    return [serialize_field(field, db) for field in db.query(FieldModel).order_by(FieldModel.created_at.desc()).all()]

@router.post("")
def create_field(request: FieldCreate, db: Session = Depends(get_db)):
    if request.latitude is None or request.longitude is None:
        raise HTTPException(status_code=422, detail="A real field latitude and longitude are required.")
    field = FieldModel(id=f"field-{uuid4().hex[:12]}", name=request.name, crop=request.crop, location=request.location, area=request.area, latitude=request.latitude, longitude=request.longitude, location_accuracy=request.location_accuracy, boundary_geojson=request.boundary_geojson, area_source=request.area_source)
    db.add(field)
    db.commit()
    db.refresh(field)
    return serialize_field(field, db)


@router.get("/nearby")
def get_nearby_fields(latitude: float, longitude: float, radius_km: float = 10.0):
    radius_km = max(1.0, min(radius_km, 25.0))
    query = f"""
    [out:json][timeout:20];
    (way[landuse=farmland](around:{radius_km * 1000},{latitude},{longitude});
     way[landuse= farmyard](around:{radius_km * 1000},{latitude},{longitude}););
    out tags geom;
    """.replace("landuse= farmyard", "landuse=farmyard")
    request = Request(
        "https://overpass-api.de/api/interpreter?" + urlencode({"data": query}),
        headers={"User-Agent": "AgriVision-AI/1.0 field-health-map"},
    )
    try:
        with urlopen(request, timeout=25) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except Exception as error:
        return {"source": "openstreetmap", "available": False, "message": f"Nearby field discovery unavailable: {error}", "fields": []}
    fields = []
    seen: set[str] = set()
    for element in payload.get("elements", []):
        field = _nearby_field_from_element(element, latitude, longitude)
        if field and field["id"] not in seen:
            fields.append(field)
            seen.add(field["id"])
    return {"source": "openstreetmap", "available": True, "fields": fields[:100]}

@router.get("/{field_id}")
def get_field(field_id: str, db: Session = Depends(get_db)):
    field = db.query(FieldModel).filter(FieldModel.id == field_id).first()
    if not field:
        raise HTTPException(status_code=404, detail="Field not found.")
    return serialize_field(field, db)
