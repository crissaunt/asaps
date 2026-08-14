from typing import Generator
from sqlmodel import SQLModel, Session, create_engine

DATABASE_URL = "sqlite:///./asaps.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)


def init_db() -> None:
    """Initialize database tables."""
    SQLModel.metadata.create_all(engine)


def get_session() -> Generator[Session, None, None]:
    """FastAPI dependency for database session management."""
    with Session(engine) as session:
        yield session
