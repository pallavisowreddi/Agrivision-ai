import os
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

if os.getenv("VERCEL"):
    default_database_path = Path("/tmp/agrivision.db")
else:
    default_database_path = Path(__file__).resolve().parents[2] / "agrivision.db"

raw_db_url = os.getenv("DATABASE_URL", "").strip()
SQLALCHEMY_DATABASE_URL = raw_db_url if raw_db_url else f"sqlite:///{default_database_path.as_posix()}"
if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
    SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql://", 1)

is_sqlite = SQLALCHEMY_DATABASE_URL.startswith("sqlite")
engine_kwargs = {"pool_pre_ping": True}
if is_sqlite:
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_engine(SQLALCHEMY_DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def init_db():
    Base.metadata.create_all(bind=engine)

    if not is_sqlite:
        return

    # Safe SQLite column migration for new fields
    with engine.connect() as conn:
        def add_column_if_missing(table: str, column: str, col_type: str):
            try:
                result = conn.execute(text(f"PRAGMA table_info({table});")).fetchall()
                col_names = [row[1] for row in result]
                if column not in col_names:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_type};"))
                    conn.commit()
            except Exception as e:
                print(f"Migration notice ({table}.{column}): {e}")

        add_column_if_missing("users", "full_name", "VARCHAR")
        add_column_if_missing("users", "role", "VARCHAR DEFAULT 'Farm Manager'")
        add_column_if_missing("field_analysis", "user_id", "VARCHAR")
        add_column_if_missing("field_analysis", "image_path", "VARCHAR")
        add_column_if_missing("field_analysis", "mask_path", "VARCHAR")
        add_column_if_missing("disease_predictions", "user_id", "VARCHAR")
        add_column_if_missing("disease_predictions", "image_path", "VARCHAR")
        add_column_if_missing("yield_predictions", "user_id", "VARCHAR")
        add_column_if_missing("assistant_messages", "user_id", "VARCHAR")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
