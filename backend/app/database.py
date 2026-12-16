import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path


def connect(path):
    connection = sqlite3.connect(str(path))
    connection.row_factory = sqlite3.Row
    return connection


def init_db(path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                company_name TEXT NOT NULL DEFAULT '',
                job_title TEXT NOT NULL DEFAULT '',
                prediction TEXT NOT NULL,
                risk_score INTEGER NOT NULL,
                result_json TEXT NOT NULL
            )
            """
        )


def save_analysis(path, payload):
    with connect(path) as connection:
        cursor = connection.execute(
            """
            INSERT INTO analyses (created_at, company_name, job_title,
                                  prediction, risk_score, result_json)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                datetime.now(timezone.utc).isoformat(),
                payload["companyName"],
                payload["jobTitle"],
                payload["prediction"],
                payload["riskScore"],
                json.dumps(payload),
            ),
        )
        return cursor.lastrowid


def list_analyses(path):
    with connect(path) as connection:
        rows = connection.execute(
            """
            SELECT id, created_at, company_name, job_title,
                   prediction, risk_score, result_json
            FROM analyses ORDER BY id DESC
            """
        ).fetchall()
    return [dict(row) for row in rows]


def get_analysis(path, analysis_id):
    with connect(path) as connection:
        row = connection.execute(
            "SELECT result_json FROM analyses WHERE id = ?", (analysis_id,)
        ).fetchone()
    return json.loads(row["result_json"]) if row else None


def delete_analysis(path, analysis_id):
    with connect(path) as connection:
        cursor = connection.execute(
            "DELETE FROM analyses WHERE id = ?", (analysis_id,)
        )
        return cursor.rowcount > 0

