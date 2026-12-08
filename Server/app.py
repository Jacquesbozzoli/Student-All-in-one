import os
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from flask_migrate import Migrate
from werkzeug.exceptions import HTTPException
from models import db
from routes.auth import auth_bp
from routes.todos import todos_bp
from routes.exams import exams_bp
from routes.google_calendar import google_calendar_bp
from routes.uni_news import uni_news_bp

load_dotenv()

database_url = os.getenv("DATABASE_URL")
secret_key = os.getenv("SECRET_KEY")
if not database_url or not secret_key:
    raise RuntimeError("Imposta DATABASE_URL e SECRET_KEY nel file .env")


app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = database_url
app.config["SECRET_KEY"] = secret_key
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

CORS(
    app,
    origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    supports_credentials=True,
)

db.init_app(app)
migrate = Migrate(app, db)

app.register_blueprint(auth_bp)
app.register_blueprint(todos_bp)
app.register_blueprint(exams_bp)
app.register_blueprint(google_calendar_bp)
app.register_blueprint(uni_news_bp)

# Intercetta qualsiasi eccezione imprevista a livello globale
def register_error_handlers(flask_app):
    @flask_app.errorhandler(Exception)
    def handle_unexpected_error(exc):
        if isinstance(exc, HTTPException):
            return jsonify({"error": exc.description}), exc.code

        db.session.rollback()
        flask_app.logger.exception("Errore interno non gestito: %s", exc)
        return jsonify({"error": "Errore interno del server"}), 500


register_error_handlers(app)


if __name__ == "__main__":
    app.run(debug=os.getenv("FLASK_DEBUG") == "1")
