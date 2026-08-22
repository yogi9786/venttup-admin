import json
from typing import List, Union, Optional
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "VentUp B2B Manufacturing Admin ERP"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"

    # Server Network
    SERVER_HOST: str = "0.0.0.0"
    SERVER_PORT: int = 8007
    FRONTEND_URL: str = "https://venttup.duckdns.org"

    # CORS
    CORS_ORIGINS: Union[List[str], str] = [
        "https://venttup.duckdns.org",
        "http://venttup.duckdns.org",
        "http://YOUR_VPS_IP:3007",
        "http://localhost:3007",
        "http://127.0.0.1:3007",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*"
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, str) and v.startswith("["):
            try:
                return json.loads(v)
            except Exception:
                return [v]
        elif isinstance(v, list):
            return v
        return ["*"]

    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/venttup_erp"
    DB_AUTO_FALLBACK_SQLITE: bool = True
    SQLITE_FALLBACK_URL: str = "sqlite:///./venttup_erp.db"

    # JWT Security
    JWT_SECRET_KEY: str = "9f823a0187c3e8e29a0b12c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours

    # Super Admin Seed
    ADMIN_NAME: str = "Venttup Super Admin"
    ADMIN_EMAIL: str = "admin@venttup.com"
    ADMIN_PASSWORD: str = "Admin@123456"

    # Brevo Email Configuration
    BREVO_API_KEY: str = "xkeysib-mock-b2b-manufacturing-erp-key-2026"
    BREVO_SENDER_EMAIL: str = "notifications@venttup-erp.com"
    BREVO_SENDER_NAME: str = "Venttup Manufacturing ERP"
    BREVO_SANDBOX_MODE: bool = False

    # Zoho Books / Zoho CRM Integration Settings
    ZOHO_CLIENT_ID: Optional[str] = None
    ZOHO_CLIENT_SECRET: Optional[str] = None
    ZOHO_REFRESH_TOKEN: Optional[str] = None
    ZOHO_ORGANIZATION_ID: Optional[str] = None
    ZOHO_DOMAIN: str = "zoho.in"

    # Company Defaults (Indian B2B GST compliance)
    COMPANY_NAME: str = "Venttup Precision Manufacturing Pvt. Ltd."
    COMPANY_GSTIN: str = "27AAACV1234F1Z8"
    COMPANY_PAN: str = "AAACV1234F"
    COMPANY_STATE: str = "Maharashtra"
    COMPANY_STATE_CODE: str = "27"
    COMPANY_EMAIL: str = "info@venttup-manufacturing.com"
    COMPANY_PHONE: str = "+91 98765 43210"
    COMPANY_ADDRESS: str = "Plot 42, Industrial Model Township, Chakan, Pune, Maharashtra 410501, India"
    COMPANY_CURRENCY: str = "INR"
    COMPANY_CURRENCY_SYMBOL: str = "₹"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True
    )


settings = Settings()
