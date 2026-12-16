import sys
from pathlib import Path

import pytest

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT / "backend"))

from app import create_app
from app.services.model_service import train_model


@pytest.fixture(scope="session")
def trained_model(tmp_path_factory):
    directory = tmp_path_factory.mktemp("model")
    model_path = directory / "model.joblib"
    metrics_path = directory / "metrics.json"
    metrics = train_model(
        PROJECT_ROOT / "jobguard_ai_cleaned_dataset_800.csv",
        model_path,
        metrics_path,
    )
    return model_path, metrics_path, metrics


@pytest.fixture
def client(tmp_path, trained_model):
    model_path, metrics_path, _ = trained_model
    app = create_app(
        {
            "TESTING": True,
            "DEBUG": False,
            "PORT": 5000,
            "FRONTEND_ORIGIN": "http://localhost:5173",
            "MAX_UPLOAD_BYTES": 5 * 1024 * 1024,
            "MODEL_PATH": model_path,
            "METRICS_PATH": metrics_path,
            "DATASET_PATH": PROJECT_ROOT / "jobguard_ai_cleaned_dataset_800.csv",
            "DATABASE_PATH": tmp_path / "history.sqlite3",
        }
    )
    return app.test_client()

