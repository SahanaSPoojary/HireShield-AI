import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]


class Config:
    DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    PORT = int(os.getenv("PORT", "5000"))
    FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    DATASET_PATH = PROJECT_ROOT / os.getenv(
        "DATASET_PATH", "jobguard_ai_cleaned_dataset_800.csv"
    )
    MODEL_PATH = PROJECT_ROOT / os.getenv(
        "MODEL_PATH", "backend/models/fraud_pipeline.joblib"
    )
    METRICS_PATH = PROJECT_ROOT / os.getenv(
        "METRICS_PATH", "backend/models/metrics.json"
    )
    DATABASE_PATH = PROJECT_ROOT / os.getenv(
        "DATABASE_PATH", "backend/data/history.sqlite3"
    )
    MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "5")) * 1024 * 1024

