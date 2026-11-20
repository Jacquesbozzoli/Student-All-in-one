from flask import Flask, jsonify, request
import json
from flask_cors import CORS

app = Flask(__name__)
cors = CORS(app, origins='*')

def read_todos():
    with open("Todos.json", "r", encoding="utf-8") as file:
            return json.load(file)

def write_todos(todos):
     with open("Todos.json", "w", encoding="utf-8") as f:
        json.dump(todos, f, indent=2)
            



@app.route("/api/todos", methods=['GET'])
def get_todos():
    todos = read_todos()
    return jsonify(todos), 200


@app.route("/api/todos", methods=['POST'])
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