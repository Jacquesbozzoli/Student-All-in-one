import os
from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS
from flask_migrate import Migrate
from models import db
from routes.todos import todos_bp
from routes.exams import exams_bp

load_dotenv()


app = Flask(__name__)
CORS(app, origins="*")


database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError("La variabile d'ambiente DATABASE_URL non è impostata nel file .env")


app.config["SQLALCHEMY_DATABASE_URI"] = database_url


db.init_app(app)
migrate = Migrate(app, db)


app.register_blueprint(todos_bp)
app.register_blueprint(exams_bp)






if __name__ == "__main__":
    app.run(debug=True)