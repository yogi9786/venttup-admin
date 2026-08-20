from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr
from datetime import datetime

class LoginRequest(BaseModel):
    email: str
    password: str
    remember_me: Optional[bool] = False

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

class UserBase(BaseModel):
    email: str
    full_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    department: Optional[str] = "Sales"
    designation: Optional[str] = "Executive"
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    password: Optional[str] = None
    role_id: Optional[int] = None
    role_ids: Optional[List[int]] = []
    role_name: Optional[str] = None
    is_superuser: Optional[bool] = False
    send_credentials_email: Optional[bool] = True

class UserUpdate(BaseModel):
    email: Optional[str] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    role_id: Optional[int] = None
    role_ids: Optional[List[int]] = None
    role_name: Optional[str] = None
    is_superuser: Optional[bool] = None
    send_credentials_email: Optional[bool] = False

class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None
    permissions: List[str] = []

class RoleCreate(RoleBase):
    pass

class RoleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    permissions: Optional[List[str]] = None

from pydantic import field_validator

class RoleSchema(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_system: bool = False
    permissions: List[str] = []
    users_count: Optional[int] = 0

    @field_validator("permissions", mode="before")
    def transform_permissions(cls, v):
        if not v:
            return []
        result = []
        for item in v:
            if isinstance(item, str):
                result.append(item)
            elif hasattr(item, "name"):
                result.append(item.name)
            elif isinstance(item, dict) and "name" in item:
                result.append(item["name"])
        return result

    class Config:
        from_attributes = True

class UserOut(UserBase):
    id: int
    is_superuser: bool
    last_login: Optional[datetime] = None
    created_at: Optional[datetime] = None
    roles: List[RoleSchema] = []
    role: Optional[str] = None
    permissions: List[str] = []
    email_dispatched: Optional[bool] = None

    @field_validator("role", mode="before")
    def compute_primary_role(cls, v, info):
        return v

    class Config:
        from_attributes = True

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class ResendCredentialsRequest(BaseModel):
    new_password: Optional[str] = None

