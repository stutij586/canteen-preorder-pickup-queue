import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()


class Config:
    """Base configuration loaded from environment variables."""

    SECRET_KEY = os.getenv("SECRET_KEY")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)

    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///canteen.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    DEMO_STUDENT_EMAIL = os.getenv("DEMO_STUDENT_EMAIL", "student@canteen.edu")
    DEMO_STUDENT_PASSWORD = os.getenv("DEMO_STUDENT_PASSWORD")
    DEMO_STAFF_EMAIL = os.getenv("DEMO_STAFF_EMAIL", "kitchen@canteen.edu")
    DEMO_STAFF_PASSWORD = os.getenv("DEMO_STAFF_PASSWORD")

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    ]


class TestingConfig(Config):
    """Isolated in-memory configuration for automated tests."""

    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
