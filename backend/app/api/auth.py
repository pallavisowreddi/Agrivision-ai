import hashlib
import hmac
import secrets
from typing import Optional
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.db_models import User, UserSession

router = APIRouter()

class UserRegister(BaseModel):
    username: str
    password: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = "Farm Manager"

class UserLogin(BaseModel):
    username: str  # Can be username or email
    password: str

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return f"pbkdf2_sha256$120000${salt.hex()}${digest.hex()}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not hashed_password:
        return False
    try:
        algorithm, iterations, salt_hex, digest_hex = hashed_password.split("$")
        candidate = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode(),
            bytes.fromhex(salt_hex),
            int(iterations)
        ).hex()
        return algorithm == "pbkdf2_sha256" and hmac.compare_digest(candidate, digest_hex)
    except Exception:
        return False

def get_current_user_from_token(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> Optional[User]:
    if not authorization:
        return None
    token = authorization.replace("Bearer ", "").strip()
    session = db.query(UserSession).filter(UserSession.token == token).first()
    if not session:
        return None
    return db.query(User).filter(User.id == session.user_id).first()

@router.post("/register")
def register(req: UserRegister, db: Session = Depends(get_db)):
    clean_username = req.username.strip()
    clean_email = req.email.strip().lower() if req.email else None
    
    if len(clean_username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters long.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

    # Check if username exists
    if db.query(User).filter(User.username.ilike(clean_username)).first():
        raise HTTPException(status_code=409, detail="Username is already registered. Please choose another.")
    
    # Check if email exists
    if clean_email and db.query(User).filter(User.email.ilike(clean_email)).first():
        raise HTTPException(status_code=409, detail="Email is already in use. Please log in instead.")

    user_id = f"usr-{uuid4().hex[:12]}"
    hashed = hash_password(req.password)
    user = User(
        id=user_id,
        username=clean_username,
        email=clean_email,
        full_name=req.full_name.strip() if req.full_name else clean_username.title(),
        role=req.role or "Farm Manager",
        hashed_password=hashed
    )
    db.add(user)
    
    # Create persistent session
    token = secrets.token_urlsafe(32)
    db.add(UserSession(token=token, user_id=user_id))
    db.commit()

    return {
        "message": "User registered successfully",
        "token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
        }
    }

@router.post("/login")
def login(req: UserLogin, db: Session = Depends(get_db)):
    identifier = req.username.strip()
    # Match by username or email
    user = db.query(User).filter(
        (User.username.ilike(identifier)) | (User.email.ilike(identifier))
    ).first()

    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username/email or password.")

    token = secrets.token_urlsafe(32)
    db.add(UserSession(token=token, user_id=user.id))
    db.commit()

    return {
        "token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role or "Farm Manager",
        }
    }

@router.get("/me")
def get_current_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header.")
    token = authorization.replace("Bearer ", "").strip()
    session = db.query(UserSession).filter(UserSession.token == token).first()
    if not session:
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    
    user = db.query(User).filter(User.id == session.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
        
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "full_name": user.full_name or user.username.title(),
        "role": user.role or "Farm Manager",
        "createdAt": user.created_at.isoformat() if user.created_at else None,
    }

@router.post("/logout")
def logout(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    if authorization:
        token = authorization.replace("Bearer ", "").strip()
        db.query(UserSession).filter(UserSession.token == token).delete()
        db.commit()
    return {"message": "Logged out successfully"}
