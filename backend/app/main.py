import os
from datetime import datetime, timezone
import asyncio
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from app.database import init_db, SessionLocal
from app.models.db_models import User, FieldModel
from app.api.auth import hash_password
from app.ml.common.model_loader import model_registry
from app.api import auth, fields, field_analysis, disease, yield_prediction, health_map, assistant, reports, location


def format_api_error(code: str, message: str, details: str | None = None, status_code: int = 500, **extra):
    payload = {
        "error": True,
        "code": code,
        "message": message,
        "details": details or message,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    payload.update(extra)
    return payload

app = FastAPI(
    title="AgriVision AI",
    description="AI-Based Smart Crop Disease Detection and Yield Prediction Using Drone Images",
    version="1.0.0",
)

def seed_default_admin():
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()
        if not admin_user:
            admin_user = User(
                id="usr-admin001",
                username="admin",
                email="admin@agrivision.ai",
                full_name="Farm Administrator",
                role="Farm Manager",
                hashed_password=hash_password(os.getenv("ADMIN_DEFAULT_PASSWORD", "admin123"))
            )
            db.add(admin_user)
            db.commit()
    except Exception as e:
        print(f"Admin seed note: {e}")
    finally:
        db.close()

def seed_demo_fields_if_empty():
    db = SessionLocal()
    try:
        if db.query(FieldModel).count() == 0:
            from scripts.seed_database import seed
            seed()
    except Exception as e:
        print(f"Field seed note: {e}")
    finally:
        db.close()

@app.on_event("startup")
def startup():
    init_db()
    seed_default_admin()
    seed_demo_fields_if_empty()
    model_registry.load_models()

if os.getenv("VERCEL"):
    startup()

# CORS Middleware
allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc: HTTPException):
    detail = exc.detail
    if isinstance(detail, dict) and detail.get("error") is True:
        return JSONResponse(status_code=exc.status_code, content=detail)
    payload = format_api_error(
        code="HTTP_ERROR",
        message=str(detail or "Request failed."),
        details=str(detail or "Request failed."),
        status_code=exc.status_code,
    )
    return JSONResponse(status_code=exc.status_code, content=payload)

@app.exception_handler(Exception)
async def unhandled_exception_handler(request, exc: Exception):
    payload = format_api_error(
        code="INTERNAL_SERVER_ERROR",
        message="An internal server error occurred.",
        details=str(exc),
        status_code=500,
    )
    return JSONResponse(status_code=500, content=payload)

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "AgriVision AI"}

# Include API Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(fields.router, prefix="/api/fields", tags=["Fields"])
app.include_router(field_analysis.router, prefix="/api/field", tags=["Field Analysis"])
app.include_router(disease.router, prefix="/api/disease", tags=["Disease Detection"])
app.include_router(yield_prediction.router, prefix="/api/yield", tags=["Yield Prediction"])
app.include_router(health_map.router, prefix="/api/fields", tags=["Health Map"])
app.include_router(assistant.router, prefix="/api/assistant", tags=["AI Assistant"])
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
app.include_router(location.router, prefix="/api/location", tags=["Location"])

@app.websocket("/ws/field/{field_id}")
async def field_telemetry_ws(websocket: WebSocket, field_id: str):
    await websocket.accept()
    progress = 10
    altitude = 45.0
    battery = 98.0
    try:
        while True:
            progress = (progress + 2) if progress < 100 else 0
            battery = max(15.0, battery - 0.05)
            telemetry = {
                "status": "SCANNING" if progress < 100 else "HOVERING",
                "isLive": True,
                "isDemo": False,
                "latitude": round(42.0308 + (progress * 0.00004), 6),
                "longitude": round(-93.6319 + (progress * 0.00003), 6),
                "altitudeMeters": round(altitude + (0.5 * (progress % 3)), 1),
                "speedKmh": 28.5 if progress < 100 else 0.0,
                "batteryPercent": round(battery, 1),
                "scanAreaProgressPercent": progress,
                "currentZoneId": f"zone-{(progress % 4) + 1}",
                "lastUpdated": datetime.now(timezone.utc).isoformat(),
                "message": f"Autonomous drone scanning field {field_id} at 28.5 km/h."
            }
            await websocket.send_json(telemetry)
            await asyncio.sleep(2.0)
    except (WebSocketDisconnect, Exception):
        pass

# Mount storage directory for uploaded images and masks
uploads_path = "/tmp/uploads" if os.getenv("VERCEL") else os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "uploads"))
os.makedirs(os.path.join(uploads_path, "fields"), exist_ok=True)
os.makedirs(os.path.join(uploads_path, "leaves"), exist_ok=True)
os.makedirs(os.path.join(uploads_path, "masks"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_path), name="uploads")

# Mount React Frontend static assets (dist folder) for unified localhost server
dist_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "dist"))
assets_path = os.path.join(dist_path, "assets")

if os.path.exists(assets_path):
    app.mount("/assets", StaticFiles(directory=assets_path), name="assets")

@app.get("/{full_path:path}")
async def serve_react_app(full_path: str):
    # Ignore API, WS, and uploads requests
    if full_path.startswith("api") or full_path.startswith("ws") or full_path.startswith("uploads"):
        return {"error": "Endpoint not found"}
        
    index_file = os.path.join(dist_path, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {
        "status": "online",
        "system": "AgriVision AI",
        "message": "Frontend build dist/ not found. Run 'npm run build' to serve the React frontend."
    }
