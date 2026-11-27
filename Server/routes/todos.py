from flask import Blueprint, jsonify, request, session
from models import db, Section, Task
from routes.auth import login_required

todos_bp = Blueprint("todos", __name__, url_prefix="/api/todos")


def get_user_section(section_id):
    section = db.session.get(Section, section_id)
    if section and section.user_id == session["user_id"]:
        return section
    return None


def get_user_task(task_id):
    task = db.session.get(Task, task_id)
    if task and get_user_section(task.section_id):
        return task
    return None



@todos_bp.route("/gettodos", methods=["GET"])
@login_required
def get_todos():
    query = (
        db.select(Section)
        .where(Section.user_id == session["user_id"])
        .order_by(Section.id)
    )
    sections = db.session.scalars(query).all()
    return jsonify([s.to_dict() for s in sections]), 200


@todos_bp.route("/addtodo", methods=["POST"])
@login_required
def add_todo():
    data = request.get_json()

    section = get_user_section(data["sectionId"])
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


@todos_bp.route("/addsection", methods=["POST"])
@login_required
def add_section():
    data = request.get_json()

    new_section = Section(
        title=data["sectionTitle"],
        user_id=session["user_id"],
        tasks=[],
    )

    db.session.add(new_section)
    db.session.commit()

    return jsonify(new_section.to_dict()), 201


@todos_bp.route("/deletesection/<int:section_id>", methods=["DELETE"])
@login_required
def remove_section(section_id):
    section = get_user_section(section_id)
    if not section:
        return jsonify({"error": "Section not found"}), 404
    db.session.delete(section)
    db.session.commit()
    return "", 204


@todos_bp.route("/deletetask/<int:task_id>", methods=["DELETE"])
@login_required
def remove_task(task_id):
    task = get_user_task(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    db.session.delete(task)
    db.session.commit()
    return "", 204


@todos_bp.route("/edittask/<int:task_id>", methods=["PUT"])
@login_required
def edit_task(task_id):
    data = request.get_json()

    task = get_user_task(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    task.task_text = data["taskText"]
    task.task_priority = int(data["taskPriority"])
    db.session.commit()

    return jsonify(task.to_dict()), 200
