import argparse
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from app.config import Config
from app.services.model_service import train_model


def main():
    parser = argparse.ArgumentParser(description="Train HireShield's text classifier.")
    parser.add_argument("--dataset", default=os.getenv("DATASET_PATH", str(Config.DATASET_PATH)))
    parser.add_argument("--model", default=str(Config.MODEL_PATH))
    parser.add_argument("--metrics", default=str(Config.METRICS_PATH))
    args = parser.parse_args()
    metrics = train_model(args.dataset, args.model, args.metrics)
    print(f"Trained model on {metrics['rows']} rows; held-out metrics:")
    for name in ("accuracy", "precisionFake", "recallFake", "f1Fake", "rocAuc", "prAuc"):
        print(f"  {name}: {metrics[name]:.3f}")
    print(f"  split: {metrics['splitStrategy']}")
    print(f"  near-duplicate pairs: {metrics['nearDuplicatePairsAt90Percent']}")
    print(f"  model saved: {Path(args.model)}")


if __name__ == "__main__":
    main()

