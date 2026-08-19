import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings
from app.database.base import Base

logger = logging.getLogger(__name__)

def get_engine():
    """Create SQLAlchemy engine with automatic fallback handling."""
    database_url = settings.DATABASE_URL
    connect_args = {}

    if "sqlite" in database_url:
        connect_args = {"check_same_thread": False}
        return create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)

    try:
        engine = create_engine(database_url, pool_pre_ping=True, pool_size=10, max_overflow=20)
        # Test connection
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info(f"Connected successfully to primary database: {database_url.split('@')[-1]}")
        return engine
    except Exception as exc:
        if settings.DB_AUTO_FALLBACK_SQLITE:
            logger.warning(
                f"PostgreSQL connection to {database_url} failed ({exc}). "
                f"Falling back to SQLite: {settings.SQLITE_FALLBACK_URL} for development."
            )
            fallback_engine = create_engine(
                settings.SQLITE_FALLBACK_URL,
                connect_args={"check_same_thread": False},
                pool_pre_ping=True
            )
            return fallback_engine
        else:
            raise exc

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    """FastAPI Dependency for database session management."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
