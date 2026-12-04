from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class FieldCreate(BaseModel):
    name: str
    crop: str
    location: str
    area: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_accuracy: Optional[float] = None
    boundary_geojson: Optional[Dict[str, Any]] = None
    area_source: Optional[str] = None

class FieldResponse(BaseModel):
    id: str
    name: str
    crop: str
    location: str
    area: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    locationAccuracy: Optional[float] = None
    boundaryGeojson: Optional[Dict[str, Any]] = None
    areaSource: Optional[str] = None
    healthScore: Optional[float] = None
    status: Optional[str] = "healthy"

class YieldPredictRequest(BaseModel):
    fieldId: Optional[str] = None
    crop: str
    stateRegion: str
    season: str
    areaHectares: float
    rainfallMm: float
    temperatureCelsius: float
    fertilizerKgPerHa: float
    pesticideKgPerHa: float
    healthScore: Optional[float] = None
    affectedAreaPercent: Optional[float] = None

class AssistantChatRequest(BaseModel):
    message: str
    field_id: Optional[str] = None
    context_data: Optional[Dict[str, Any]] = None

class AssistantChatResponse(BaseModel):
    reply: str
