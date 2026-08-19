from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission, ALL_PERMISSIONS
from app.models.user import User, Role, PermissionModel
from app.schemas.auth import UserOut, UserCreate, UserUpdate, RoleSchema
from app.core.security import get_password_hash

router = APIRouter()

@router.get("", response_model=List[UserOut])
def list_users(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.USERS_MANAGE.value))):
    return db.query(User).all()

@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.USERS_MANAGE.value))
):
    existing = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists.")

    user = User(
        email=payload.email.lower().strip(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name,
        phone=payload.phone,
        department=payload.department or "Sales",
        designation=payload.designation or "Executive",
        is_active=payload.is_active,
        is_superuser=False
    )

    if payload.role_ids:
        roles = db.query(Role).filter(Role.id.in_(payload.role_ids)).all()
        user.roles = roles

    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.get("/roles")
def list_roles(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.USERS_MANAGE.value))):
    roles = db.query(Role).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "description": r.description,
            "is_system": r.is_system,
            "permissions": [p.name for p in r.permissions],
            "users_count": len(r.users)
        }
        for r in roles
    ]

@router.get("/permissions")
def list_available_permissions(current_user = Depends(require_permission(Permission.USERS_MANAGE.value))):
    return ALL_PERMISSIONS
