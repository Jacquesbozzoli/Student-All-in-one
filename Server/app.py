import os
from dotenv import load_dotenv
from flask import Flask, jsonify, request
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






@app.route("/api/todos/gettodos", methods=['GET'])
def get_todos():
    query = (
        db.select(Section)
        .order_by(Section.id)
    )
    sections = db.session.scalars(query).all()  
    return jsonify([s.to_dict() for s in sections]), 200



@app.route("/api/todos/addtodo", methods=['POST'])
def add_todo():
    data = request.get_json()

    section_id = data["sectionId"]
    section = db.session.get(Section, section_id)
    if not section:
        return jsonify({"error": "Section not found"}), 404

    new_task = Task(
        task_text=data["taskText"],
        task_priority=int(data["taskPriority"]),
        section_id=section.id,
    )

    db.session.add(new_task)
    db.session.commit()

    return jsonify(new_task.to_dict()), 201



@app.route("/api/todos/addsection", methods=['POST'])
def add_section():
    data = request.get_json()

    new_section = Section(
        title=data["sectionTitle"],
        tasks=[]
    )

    db.session.add(new_section)
    db.session.commit()

    return jsonify(new_section.to_dict()), 201



@app.route("/api/todos/deletesection/<int:section_id>", methods=['DELETE'])
def remove_section(section_id):
    section = db.session.get(Section, section_id)
    if not section:
        return jsonify({"error": "Section not found"}), 404
    db.session.delete(section)
    db.session.commit()
    return "", 204 # No content



@app.route("/api/todos/deletetask/<int:task_id>", methods=['DELETE'])
def remove_task(task_id):
    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    db.session.delete(task)
    db.session.commit()
    return "", 204



@app.route("/api/todos/edittask/<int:task_id>", methods=['PUT'])
def edit_task(task_id):
    data = request.get_json()

    task = db.session.get(Task, task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    
    task.task_text = data["taskText"]
    task.task_priority = int(data["taskPriority"])
    db.session.commit()

    return jsonify(task.to_dict()), 200






if __name__ == "__main__":
    app.run(debug=True)