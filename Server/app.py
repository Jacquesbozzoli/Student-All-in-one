import os
from dotenv import load_dotenv
from flask import Flask, jsonify, request
import json
from flask_cors import CORS
from flask_migrate import Migrate
from models import db, Section, Task



app = Flask(__name__)
cors = CORS(app, origins='*')



load_dotenv()

database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError("La variabile d'ambiente DATABASE_URL non è impostata nel file .env")

app.config["SQLALCHEMY_DATABASE_URI"] = database_url

db.init_app(app)
migrate = Migrate(app, db)




def read_todos():
    with open("todos.json", "r", encoding="utf-8") as file:
        return json.load(file)

def write_todos(todos):
     with open("todos.json", "w", encoding="utf-8") as f:
        json.dump(todos, f, indent=2)
            



@app.route("/api/todos/gettodos", methods=['GET'])
def get_todos():
    todos = read_todos()
    return jsonify(todos), 200


@app.route("/api/todos/addtodo", methods=['POST'])
def add_todo():
    data = request.get_json()
    todos = read_todos()

    if len(todos) > 0:
        max_id = max((t["id"] for s in todos for t in s["tasks"]), default=0)
        new_id = max_id + 1
    else:
        new_id = 1


    section_id = data["sectionId"]
    new_todo={
        "id": new_id,
        "taskText": data["taskText"],
        "taskPriority": int(data["taskPriority"])
    }

    for section in todos:
        if section["id"] == section_id:
            section["tasks"].append(new_todo)
            section["tasks"].sort(key=lambda t: t["taskPriority"], reverse=True)
            write_todos(todos)
            return jsonify(new_todo), 201

    return jsonify({"error": "Sezione non trovata"}), 404 


    





if __name__ == "__main__":
    app.run(debug=True)