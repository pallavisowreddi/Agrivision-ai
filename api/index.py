import os
import sys

# Ensure the backend package is importable in Vercel's serverless runtime
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.database import init_db, SessionLocal
from app.models.db_models import FieldModel
from app.main import app, seed_default_admin
from app.ml.common.model_loader import model_registry

# Initialize SQLite tables and seed demo data on cold start
try:
    init_db()
    seed_default_admin()
    db = SessionLocal()
    try:
        if db.query(FieldModel).count() == 0:
            from scripts.seed_database import seed
            seed()
    finally:
        db.close()
    model_registry.load_models()
except Exception as exc:
    print(f"Vercel startup init note: {exc}")
