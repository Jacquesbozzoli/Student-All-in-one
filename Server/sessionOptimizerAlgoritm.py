from collections import Counter
from datetime import date

FIRST_EXAM_DAYS = 14
MAX_SOLUTIONS = 50000
MAX_STEPS = 200000


def get_group(session):
    return (session["examId"], session["sessionType"])


def get_gaps(solution):
    return [(b["date"] - a["date"]).days for a, b in zip(solution, solution[1:])]


def can_add(session, solution, groups):
    taken = {get_group(s) for s in solution}

    # Stesso esame con lo stesso tipo di appello già presente nella soluzione
    if get_group(session) in taken:
        return False

    # Mai due appelli nello stesso giorno (gli appelli sono ordinati per data)
    if solution and solution[-1]["date"] == session["date"]:
        return False

    # L'orale deve venire dopo lo scritto dello stesso esame
    written = (session["examId"], "Scritto")
    if session["sessionType"] == "Orale" and written in groups and written not in taken:
        return False

    return True


def get_raw_scores(solution, today, max_cfu, parts_per_exam):
    gaps = get_gaps(solution)

    finish = -(solution[-1]["date"] - today).days
    distance = sum(-1 / d for d in gaps if d > 0)

    safe_max_cfu = max_cfu if max_cfu > 0 else 1
    prep_days = [FIRST_EXAM_DAYS] + gaps
    hard = sum(
        days * (s["cfu"] / max(parts_per_exam[s["examId"]], 1)) / safe_max_cfu
        for days, s in zip(prep_days, solution)
    )

    return finish, distance, hard


def normalize(values):
    low, high = min(values), max(values)
    if high == low:
        return [1.0] * len(values)
    return [(v - low) / (high - low) for v in values]


def to_output(session):
    output = {key: value for key, value in session.items() if key != "date"}
    output["examDate"] = session["date"].isoformat()
    return output


def optimize_sessions_rec(candidates, start, solution, groups, solutions, state):
    if len(solutions) >= MAX_SOLUTIONS or state["steps"] >= MAX_STEPS:
        return

    if len(solution) == len(groups):
        solutions.append(list(solution))
        return

    needed = len(groups) - len(solution)
    if len(candidates) - start < needed:
        return

    for i in range(start, len(candidates)):
        if len(solutions) >= MAX_SOLUTIONS or state["steps"] >= MAX_STEPS:
            break
        state["steps"] += 1
        if can_add(candidates[i], solution, groups):
            solution.append(candidates[i])
            optimize_sessions_rec(candidates, i + 1, solution, groups, solutions, state)
            solution.pop()


def optimize_sessions(exams, finish_early, max_distance, hard_exams_priority):
    today = date.today()

    # Conversione delle date una sola volta, escludendo gli appelli passati
    candidates = []
    for exam in exams:
        for session in exam["sessions"]:
            session_date = date.fromisoformat(session["examDate"])
            if session_date >= today:
                candidates.append({
                    "id": session["id"],
                    "examId": exam["id"],
                    "examName": exam["name"],
                    "cfu": exam["cfu"],
                    "color": exam["color"],
                    "sessionType": session["sessionType"],
                    "date": session_date,
                })
    candidates.sort(key=lambda s: s["date"])

    if not candidates:
        return []

    groups = {get_group(s) for s in candidates}
    solutions = []
    optimize_sessions_rec(candidates, 0, [], groups, solutions, {"steps": 0})

    if not solutions:
        return []

    # Punteggi grezzi normalizzati in [0, 1] e poi pesati
    parts_per_exam = Counter(exam_id for exam_id, _ in groups)
    max_cfu = max(s["cfu"] for s in candidates)
    raw_scores = [
        get_raw_scores(sol, today, max_cfu, parts_per_exam)
        for sol in solutions
    ]
    finish, distance, hard = (normalize(list(column)) for column in zip(*raw_scores))

    total_weight = (finish_early + max_distance + hard_exams_priority) or 1
    scores = [
        (finish_early * f + max_distance * d + hard_exams_priority * h) / total_weight
        for f, d, h in zip(finish, distance, hard)
    ]

    ranking = sorted(zip(scores, solutions), key=lambda pair: pair[0], reverse=True)

    options = []
    for number, (score, solution) in enumerate(ranking[:3], start=1):
        gaps = get_gaps(solution)
        options.append({
            "optionNumber": number,
            "score": round(score * 100),
            "endDate": solution[-1]["date"].isoformat(),
            "avgDistance": round(sum(gaps) / max(len(gaps), 1), 1),
            "examCount": len({s["examId"] for s in solution}),
            "sessions": [to_output(s) for s in solution],
        })

    return options
