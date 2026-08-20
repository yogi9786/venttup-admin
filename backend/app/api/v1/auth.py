from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.security import verify_password, create_access_token, get_password_hash
from app.core.config import settings
from app.models.user import User, Role, PermissionModel
from app.schemas.auth import LoginRequest, TokenResponse, UserOut, UserCreate, UserUpdate
from app.api.deps import get_current_user

router = APIRouter()

@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate Admin/Staff user and return signed JWT."""
    user = db.query(User).filter(User.email == request.email.lower().strip()).first()
    if not user or not verify_password(request.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password. Please verify your credentials."
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account has been deactivated. Please contact your system administrator."
        )

    # Collect permissions
    permissions = set()
    role_names = []
    for role in user.roles:
        role_names.append(role.name)
        for perm in role.permissions:
            permissions.add(perm.name)

    primary_role = role_names[0] if role_names else ("Super Admin" if user.is_superuser else "Viewer")

    # Update last login
    user.last_login = datetime.now(timezone.utc)
    db.commit()

    # Create JWT
    expires_delta = timedelta(days=7) if request.remember_me else timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token = create_access_token(
        subject=user.id,
        role=primary_role,
        permissions=list(permissions),
        expires_delta=expires_delta
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "department": user.department,
            "designation": user.designation,
            "avatar_url": user.avatar_url,
            "is_superuser": user.is_superuser,
            "role": primary_role,
            "roles": role_names,
            "permissions": list(permissions)
        }
    }

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    """Get profile and permissions of authenticated user."""
    permissions = set()
    role_names = []
    for role in current_user.roles:
        role_names.append(role.name)
        for perm in role.permissions:
            permissions.add(perm.name)

    primary_role = role_names[0] if role_names else ("Super Admin" if current_user.is_superuser else "Viewer")

    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "phone": current_user.phone,
        "department": current_user.department,
        "designation": current_user.designation,
        "avatar_url": current_user.avatar_url,
        "is_superuser": current_user.is_superuser,
        "role": primary_role,
        "roles": role_names,
        "permissions": list(permissions),
        "last_login": current_user.last_login,
        "created_at": current_user.created_at
    }

@router.put("/profile")
def update_profile(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update authenticated user's own profile information."""
    if "full_name" in payload and payload["full_name"]:
        current_user.full_name = payload["full_name"].strip()
    if "phone" in payload:
        current_user.phone = payload["phone"]
    if "avatar_url" in payload:
        current_user.avatar_url = payload["avatar_url"]
    if "department" in payload and payload["department"]:
        current_user.department = payload["department"]
    if "designation" in payload and payload["designation"]:
        current_user.designation = payload["designation"]

    db.commit()
    db.refresh(current_user)
    return {"status": "success", "message": "Profile updated successfully"}

@router.post("/change-password")
def change_password(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Change authenticated user's password."""
    current_pass = payload.get("current_password")
    new_pass = payload.get("new_password")

    if not current_pass or not new_pass:
        raise HTTPException(status_code=400, detail="Current password and new password are required.")

    if not verify_password(current_pass, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password.")

    if len(new_pass) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    current_user.hashed_password = get_password_hash(new_pass)
    db.commit()
    return {"status": "success", "message": "Password changed successfully."}

