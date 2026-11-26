from datetime import date
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import Date, ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

db = SQLAlchemy()

class Section(db.Model):
    __tablename__ = "section"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    tasks: Mapped[list["Task"]] = db.relationship(
        cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "sectionTitle": self.title,
            "tasks": [
                t.to_dict()
                for t in sorted(self.tasks, key=lambda x: x.task_priority, reverse=True)
            ]
        }



class Task(db.Model):
    __tablename__ = "task"

    id: Mapped[int] = mapped_column(primary_key=True)
    task_text: Mapped[str] = mapped_column(String(255))
    task_priority: Mapped[int]
    section_id: Mapped[int] = mapped_column(ForeignKey("section.id"))

    def to_dict(self):
        return {
            "id": self.id,
            "taskText": self.task_text,
            "taskPriority": self.task_priority,
            "sectionId": self.section_id
        }



class Exam(db.Model):
    __tablename__ = "exam"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    cfu: Mapped[int]
    color: Mapped[str] = mapped_column(String(7), default="#3b82f6")
    sessions: Mapped[list["ExamSession"]] = db.relationship(
        cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "cfu": self.cfu,
            "color": self.color,
            "sessions": [
                s.to_dict()
                for s in sorted(self.sessions, key=lambda x: x.exam_date)
            ]
        }



class ExamSession(db.Model):
    __tablename__ = "exam_session"

    id: Mapped[int] = mapped_column(primary_key=True)
    exam_date: Mapped[date] = mapped_column(Date)
    session_type: Mapped[str] = mapped_column(String(50))
    exam_id: Mapped[int] = mapped_column(ForeignKey("exam.id"))

    def to_dict(self):
        return {
            "id": self.id,
            "examDate": self.exam_date.isoformat(),
            "sessionType": self.session_type,
            "examId": self.exam_id
        }



class Option(db.Model):
    __tablename__ = "option"

    id: Mapped[int] = mapped_column(primary_key=True)
    finish_early: Mapped[float] = mapped_column(default=0.5)
    max_distance: Mapped[float] = mapped_column(default=0.5)
    hard_exams_priority: Mapped[float] = mapped_column(default=0.5)
    sessions: Mapped[list[dict]] = mapped_column(JSON, default=list)

    def to_dict(self):
        return {
            "id": self.id,
            "finishEarly": self.finish_early,
            "maxDistance": self.max_distance,
            "hardExamsPriority": self.hard_exams_priority,
            "sessions": self.sessions,
        }