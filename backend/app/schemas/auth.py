from typing import Optional, List
from pydantic import BaseModel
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
    department: Optional[str] = "Management"
    designation: Optional[str] = "Executive"
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    password: str
    role_ids: Optional[List[int]] = []

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    role_ids: Optional[List[int]] = None

class RoleSchema(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_system: bool = False
    permissions: List[str] = []

    class Config:
        from_attributes = True

class UserOut(UserBase):
    id: int
    is_superuser: bool
    last_login: Optional[datetime] = None
    created_at: datetime
    roles: List[RoleSchema] = []

    class Config:
        from_attributes = True
