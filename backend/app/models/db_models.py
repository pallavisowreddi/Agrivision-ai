from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True)
    full_name = Column(String, nullable=True)
    role = Column(String, default="Farm Manager")
    hashed_password = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

class UserSession(Base):
    __tablename__ = "user_sessions"
    token = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class FieldModel(Base):
    __tablename__ = "fields"
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    name = Column(String, index=True)
    crop = Column(String)
    location = Column(String)
    area = Column(Float, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_accuracy = Column(Float, nullable=True)
    boundary_geojson = Column(JSON, nullable=True)
    area_source = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class FieldImage(Base):
    __tablename__ = "field_images"
    id = Column(String, primary_key=True, index=True)
    field_id = Column(String, ForeignKey("fields.id"))
    filename = Column(String)
    path = Column(String)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

class FieldAnalysisModel(Base):
    __tablename__ = "field_analysis"
    id = Column(String, primary_key=True, index=True)
    field_id = Column(String, ForeignKey("fields.id"))
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    image_id = Column(String, nullable=True)
    image_path = Column(String, nullable=True)
    mask_path = Column(String, nullable=True)
    health_score = Column(Float)
    risk_percentage = Column(Float)
    affected_area = Column(Float)
    healthy_area = Column(Float)
    analysis_json = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

class DiseasePredictionModel(Base):
    __tablename__ = "disease_predictions"
    id = Column(String, primary_key=True, index=True)
    field_id = Column(String, nullable=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    image_path = Column(String, nullable=True)
    crop_type = Column(String)
    disease = Column(String)
    confidence = Column(Float)
    risk_level = Column(String)
    recommendation_json = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

class YieldPredictionModel(Base):
    __tablename__ = "yield_predictions"
    id = Column(String, primary_key=True, index=True)
    field_id = Column(String, nullable=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    crop = Column(String)
    predicted_yield = Column(Float)
    unit = Column(String, default="tons/hectare")
    features_json = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

class HealthZoneModel(Base):
    __tablename__ = "health_zones"
    id = Column(String, primary_key=True, index=True)
    field_id = Column(String, ForeignKey("fields.id"))
    zone_type = Column(String)
    geometry_json = Column(JSON)
    score = Column(Float)

class AssistantMessageModel(Base):
    __tablename__ = "assistant_messages"
    id = Column(String, primary_key=True, index=True)
    field_id = Column(String, nullable=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    user_message = Column(Text)
    assistant_response = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class LocationModel(Base):
    __tablename__ = "locations"
    id = Column(String, primary_key=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    accuracy = Column(Float, nullable=True)
    altitude = Column(Float, nullable=True)
    heading = Column(Float, nullable=True)
    speed = Column(Float, nullable=True)
    recorded_at = Column(DateTime, default=datetime.utcnow)
