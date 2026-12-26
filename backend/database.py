
import sqlite3

def get_connection():
    connection = sqlite3.connect("querynest.db")
    connection.row_factory = sqlite3.Row
    return connection


def create_table():
    connection = get_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS faqs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answer TEXT NOT NULL
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS chat_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answered INTEGER NOT NULL
        )
    """)

    connection.commit()
    connection.close()


def add_faq(question, answer):
    connection = get_connection()
    connection.execute(
        "INSERT INTO faqs (question, answer) VALUES (?, ?)",
        (question, answer)
    )
    connection.commit()
    connection.close()


def get_all_faqs():
    connection = get_connection()
    faqs = connection.execute("SELECT * FROM faqs").fetchall()
    connection.close()
    return [dict(faq) for faq in faqs]


def delete_faq(faq_id):
    connection = get_connection()
    connection.execute(
        "DELETE FROM faqs WHERE id = ?",
        (faq_id,)
    )
    connection.commit()
    connection.close()


def update_faq(faq_id, question, answer):
    connection = get_connection()
    cursor = connection.execute(
        "UPDATE faqs SET question = ?, answer = ? WHERE id = ?",
        (question, answer, faq_id)
    )
    connection.commit()
    updated = cursor.rowcount > 0
    connection.close()
    return updated


def save_chat(question, answered):
    connection = get_connection()
    connection.execute(
        "INSERT INTO chat_logs (question, answered) VALUES (?, ?)",
        (question, int(answered))
    )
    connection.commit()
    connection.close()


def get_chat_statistics():
    connection = get_connection()

    total = connection.execute(
        "SELECT COUNT(*) FROM chat_logs"
    ).fetchone()[0]

    answered = connection.execute(
        "SELECT COUNT(*) FROM chat_logs WHERE answered = 1"
    ).fetchone()[0]

    connection.close()

    return {
        "total_questions": total,
        "answered": answered,
        "unanswered": total - answered
    }


create_table()


