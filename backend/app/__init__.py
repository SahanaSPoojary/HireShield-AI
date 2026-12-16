import logging
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

from flask import Flask, jsonify
from flask_cors import CORS

from .config import Config
from .database import init_db
from .routes import api


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)
    app.config["MAX_CONTENT_LENGTH"] = app.config["MAX_UPLOAD_BYTES"]
    app.config["DATASET_PATH"] = Path(app.config["DATASET_PATH"])
    app.config["MODEL_PATH"] = Path(app.config["MODEL_PATH"])
    app.config["METRICS_PATH"] = Path(app.config["METRICS_PATH"])
    app.config["DATABASE_PATH"] = Path(app.config["DATABASE_PATH"])

    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    frontend_origin = app.config["FRONTEND_ORIGIN"]
    frontend_origins = [frontend_origin]
    parsed_origin = urlsplit(frontend_origin)
    if parsed_origin.hostname in {"localhost", "127.0.0.1"}:
        alternate_host = "127.0.0.1" if parsed_origin.hostname == "localhost" else "localhost"
        alternate_netloc = alternate_host
        if parsed_origin.port is not None:
            alternate_netloc += f":{parsed_origin.port}"
        alternate_origin = urlunsplit(
            (parsed_origin.scheme, alternate_netloc, "", "", "")
        )
        if alternate_origin not in frontend_origins:
            frontend_origins.append(alternate_origin)
    CORS(app, resources={r"/api/*": {"origins": frontend_origins}})
    app.register_blueprint(api, url_prefix="/api")
    init_db(app.config["DATABASE_PATH"])

    @app.errorhandler(413)
    def request_too_large(_error):
        limit = app.config["MAX_UPLOAD_BYTES"] // (1024 * 1024)
        return jsonify({"error": f"Upload exceeds the configured {limit} MB limit."}), 413

    return app

