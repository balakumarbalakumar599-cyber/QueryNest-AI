
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from difflib import SequenceMatcher
import re

from database import (
    add_faq,
    get_all_faqs,
    delete_faq,
    update_faq,
    save_chat,
    get_chat_statistics
)

app = FastAPI(title="QueryNest AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def clean_text(text):
    text = text.lower().strip()
    text = re.sub(r"[^\w\s]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text


@app.get("/")
def home():
    return {"message": "QueryNest AI Backend is running!"}


@app.get("/api/faqs")
def read_faqs():
    return get_all_faqs()


@app.post("/api/faqs")
def create_faq(data: dict):
    question = data.get("question", "").strip()
    answer = data.get("answer", "").strip()

    if not question or not answer:
        return {
            "status": "error",
            "message": "Question and answer are required"
        }

    add_faq(question, answer)

    return {
        "status": "success",
        "message": "FAQ added successfully!"
    }


@app.delete("/api/faqs/{faq_id}")
def remove_faq(faq_id: int):
    delete_faq(faq_id)

    return {
        "status": "success",
        "message": "FAQ deleted successfully!"
    }


@app.put("/api/faqs/{faq_id}")
def edit_faq(faq_id: int, data: dict):
    question = data.get("question", "").strip()
    answer = data.get("answer", "").strip()

    if not question or not answer:
        return {
            "status": "error",
            "message": "Question and answer are required"
        }

    updated = update_faq(faq_id, question, answer)

    if not updated:
        return {
            "status": "error",
            "message": "FAQ not found"
        }

    return {
        "status": "success",
        "message": "FAQ updated successfully!"
    }


@app.post("/api/chat")
def chat(data: dict):
    question = data.get("question", "").strip()

    if not question:
        return {"answer": "Please enter a question."}

    faqs = get_all_faqs()

    user_question = clean_text(question)

    best_faq = None
    best_score = 0

    for faq in faqs:
        faq_question = clean_text(faq["question"])

        score = SequenceMatcher(
            None,
            user_question,
            faq_question
        ).ratio()

        if score > best_score:
            best_score = score
            best_faq = faq

    if best_faq and best_score >= 0.65:
        save_chat(question, True)

        return {
            "question": question,
            "answer": best_faq["answer"],
            "status": "success"
        }

    save_chat(question, False)

    return {
        "question": question,
        "answer": (
            "Sorry! I couldn't find a relevant answer "
            "in the knowledge base. Please try another question."
        ),
        "status": "not_found"
    }


@app.get("/api/analytics")
def analytics():
    stats = get_chat_statistics()
    stats["total_faqs"] = len(get_all_faqs())

    return stats
