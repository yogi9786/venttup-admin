import secrets
import string
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.api.deps import require_permission, get_current_user
from app.core.permissions import Permission, ALL_PERMISSIONS, MODULE_GROUPS, ROLE_PERMISSIONS_MAP
from app.models.user import User, Role, PermissionModel
from app.schemas.auth import (
    UserOut, UserCreate, UserUpdate, RoleSchema, RoleCreate, RoleUpdate,
    ResendCredentialsRequest
)
from app.core.security import get_password_hash
from app.services.email_service import BrevoEmailService

router = APIRouter()

def generate_random_password(length: int = 10) -> str:
    """Generate a clean, memorable temporary password."""
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length)) + "!9"


@router.get("", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.USERS_MANAGE.value))
):
    """List all staff users in the system."""
    return db.query(User).order_by(User.id.asc()).all()


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.USERS_MANAGE.value))
):
    """Create a new user, assign role, and dispatch credentials email via Brevo."""
    clean_email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == clean_email).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"User with email '{clean_email}' already exists.")

    # Determine password
    raw_password = payload.password.strip() if payload.password and payload.password.strip() else generate_random_password()

    # Only Super Admin can create a Superuser
    is_super = bool(payload.is_superuser and current_user.is_superuser)

    user = User(
        email=clean_email,
        hashed_password=get_password_hash(raw_password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        avatar_url=payload.avatar_url,
        department=payload.department or "Sales",
        designation=payload.designation or "Executive",
        is_active=payload.is_active if payload.is_active is not None else True,
        is_superuser=is_super
    )

    # Resolve Role
    assigned_roles: List[Role] = []
    if payload.role_ids:
        assigned_roles = db.query(Role).filter(Role.id.in_(payload.role_ids)).all()
    elif payload.role_id:
        r = db.query(Role).filter(Role.id == payload.role_id).first()
        if r:
            assigned_roles = [r]
    elif payload.role_name:
        r = db.query(Role).filter(Role.name.ilike(payload.role_name.strip())).first()
        if r:
            assigned_roles = [r]

    # Fallback to default Sales role if no role provided
    if not assigned_roles:
        default_role = db.query(Role).filter(Role.name == "Sales").first() or db.query(Role).first()
        if default_role:
            assigned_roles = [default_role]

    user.roles = assigned_roles
    db.add(user)
    db.commit()
    db.refresh(user)

    # Dispatch Welcome & Credentials Email via Brevo
    email_dispatched = False
    if payload.send_credentials_email:
        primary_role_name = assigned_roles[0].name if assigned_roles else "Staff"
        try:
            email_dispatched = await BrevoEmailService.send_user_credentials_email(
                db=db,
                recipient_email=user.email,
                recipient_name=user.full_name,
                password=raw_password,
                role_name=primary_role_name,
                department=user.department,
                designation=user.designation
            )
        except Exception:
            email_dispatched = False

    user_out = UserOut.from_orm(user)
    user_out.email_dispatched = email_dispatched
    return user_out


@router.put("/{user_id}", response_model=UserOut)
async def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.USERS_MANAGE.value))
):
    """Update employee details, role, status, or reset password."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.email is not None:
        clean_email = payload.email.lower().strip()
        if clean_email != user.email:
            existing = db.query(User).filter(User.email == clean_email, User.id != user_id).first()
            if existing:
                raise HTTPException(status_code=400, detail="Email is already used by another account.")
            user.email = clean_email
    if payload.phone is not None:
        user.phone = payload.phone
    if payload.avatar_url is not None:
        user.avatar_url = payload.avatar_url
    if payload.department is not None:
        user.department = payload.department
    if payload.designation is not None:
        user.designation = payload.designation
    if payload.is_active is not None:
        user.is_active = payload.is_active

    if payload.is_superuser is not None and current_user.is_superuser:
        user.is_superuser = payload.is_superuser

    raw_password = None
    if payload.password and payload.password.strip():
        raw_password = payload.password.strip()
        user.hashed_password = get_password_hash(raw_password)

    # Update Role assignment
    if payload.role_ids is not None:
        user.roles = db.query(Role).filter(Role.id.in_(payload.role_ids)).all()
    elif payload.role_id is not None:
        r = db.query(Role).filter(Role.id == payload.role_id).first()
        if r:
            user.roles = [r]
    elif payload.role_name is not None:
        r = db.query(Role).filter(Role.name.ilike(payload.role_name.strip())).first()
        if r:
            user.roles = [r]

    db.commit()
    db.refresh(user)

    # Optionally trigger credentials email if password was updated
    email_dispatched = False
    if payload.send_credentials_email and raw_password:
        primary_role_name = user.roles[0].name if user.roles else "Staff"
        try:
            email_dispatched = await BrevoEmailService.send_user_credentials_email(
                db=db,
                recipient_email=user.email,
                recipient_name=user.full_name,
                password=raw_password,
                role_name=primary_role_name,
                department=user.department,
                designation=user.designation
            )
        except Exception:
            email_dispatched = False

    user_out = UserOut.from_orm(user)
    user_out.email_dispatched = email_dispatched
    return user_out


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.USERS_MANAGE.value))
):
    """Delete a staff user account."""
    if current_user.id == user_id:
        raise HTTPException(status_code=400, detail="You cannot delete your own logged-in account.")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.email == "admin@venttup.com" or (user.is_superuser and not current_user.is_superuser):
        raise HTTPException(status_code=403, detail="Cannot delete root Super Admin account.")

    db.delete(user)
    db.commit()
    return {"status": "success", "message": f"User '{user.full_name}' deleted successfully."}


@router.post("/{user_id}/resend-credentials")
async def resend_credentials(
    user_id: int,
    payload: Optional[ResendCredentialsRequest] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.USERS_MANAGE.value))
):
    """Generate or set a new password and resend credentials email to the user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    new_pass = payload.new_password.strip() if payload and payload.new_password and payload.new_password.strip() else generate_random_password()
    user.hashed_password = get_password_hash(new_pass)
    db.commit()

    primary_role_name = user.roles[0].name if user.roles else "Staff"
    success = await BrevoEmailService.send_user_credentials_email(
        db=db,
        recipient_email=user.email,
        recipient_name=user.full_name,
        password=new_pass,
        role_name=primary_role_name,
        department=user.department,
        designation=user.designation
    )

    return {
        "status": "success" if success else "warning",
        "message": f"Credentials email dispatched to {user.email}",
        "email_sent": success,
        "temporary_password": new_pass
    }


# ==============================================================================
# Role Management Endpoints (Requires roles.manage - Super Admin Only)
# ==============================================================================

@router.get("/roles")
def list_roles(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all available system roles with their permissions."""
    roles = db.query(Role).order_by(Role.id.asc()).all()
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


@router.post("/roles", status_code=status.HTTP_201_CREATED)
def create_role(
    payload: RoleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.ROLES_MANAGE.value))
):
    """Create a new custom system role. (Super Admin Only)"""
    clean_name = payload.name.strip()
    existing = db.query(Role).filter(Role.name.ilike(clean_name)).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Role '{clean_name}' already exists.")

    role = Role(
        name=clean_name,
        description=payload.description,
        is_system=False
    )

    # Attach permissions
    if payload.permissions:
        perms = db.query(PermissionModel).filter(PermissionModel.name.in_(payload.permissions)).all()
        role.permissions = perms

    db.add(role)
    db.commit()
    db.refresh(role)

    return {
        "id": role.id,
        "name": role.name,
        "description": role.description,
        "is_system": role.is_system,
        "permissions": [p.name for p in role.permissions],
        "users_count": 0
    }


@router.put("/roles/{role_id}")
def update_role(
    role_id: int,
    payload: RoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.ROLES_MANAGE.value))
):
    """Update role description, name, or granted permissions. (Super Admin Only)"""
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    if payload.name and not role.is_system:
        clean_name = payload.name.strip()
        existing = db.query(Role).filter(Role.name.ilike(clean_name), Role.id != role_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Role name already in use.")
        role.name = clean_name

    if payload.description is not None:
        role.description = payload.description

    if payload.permissions is not None:
        perms = db.query(PermissionModel).filter(PermissionModel.name.in_(payload.permissions)).all()
        role.permissions = perms

    db.commit()
    db.refresh(role)

    return {
        "id": role.id,
        "name": role.name,
        "description": role.description,
        "is_system": role.is_system,
        "permissions": [p.name for p in role.permissions],
        "users_count": len(role.users)
    }


@router.delete("/roles/{role_id}")
def delete_role(
    role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(Permission.ROLES_MANAGE.value))
):
    """Delete a custom role. (Super Admin Only - System roles are protected)"""
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    if role.is_system or role.name in ["Super Admin", "Sub Admin", "Sales", "IT Department"]:
        raise HTTPException(status_code=400, detail=f"Cannot delete protected system role '{role.name}'.")

    if role.users and len(role.users) > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete role '{role.name}' because {len(role.users)} user(s) are currently assigned to it.")

    db.delete(role)
    db.commit()
    return {"status": "success", "message": f"Role '{role.name}' deleted successfully."}


@router.get("/permissions")
def list_available_permissions(
    current_user: User = Depends(get_current_user)
):
    """Return all system permissions and categorized module matrix."""
    return {
        "all_permissions": ALL_PERMISSIONS,
        "module_groups": MODULE_GROUPS
    }

