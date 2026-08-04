import os
import sqlite3
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from typing import List

from app.stats import calculate_correlations, analyze_burnout
from app.prediction import train_and_predict
from app.habits import discover_habits

app = FastAPI(title="StudyRhythm Statistical Analytics Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Relative path to SQLite DB from 'analytics-service/' directory
SQLITE_DB_PATH = os.getenv("SQLITE_DB_PATH", "../server/prisma/dev.db")
DATABASE_URL = os.getenv("DATABASE_URL", "")

def get_db_connection():
    """
    Returns a database connection.
    Supports PostgreSQL if DATABASE_URL is set, otherwise defaults to SQLite.
    """
    if DATABASE_URL.startswith("postgresql://") or DATABASE_URL.startswith("postgres://"):
        try:
            import psycopg2
            # Clean postgresql:// prefix if needed for psycopg2
            url = DATABASE_URL.replace("postgresql://", "postgres://")
            return psycopg2.connect(url)
        except ImportError:
            raise RuntimeError("psycopg2 is required for PostgreSQL connections.")
    else:
        if not os.path.exists(SQLITE_DB_PATH):
            raise FileNotFoundError(f"SQLite DB not found at: {os.path.abspath(SQLITE_DB_PATH)}")
        return sqlite3.connect(SQLITE_DB_PATH)

@app.get("/health")
def health():
    return {"status": "healthy", "service": "StudyRhythm Analytics Engine"}

@app.get("/analytics/correlation/{user_id}")
def get_correlations(user_id: str):
    try:
        conn = get_db_connection()
        # Query exam marks and prep hours
        query = """
            SELECT prepHours, confidence, obtainedMarks, maxMarks 
            FROM Exam 
            WHERE userId = ? AND obtainedMarks IS NOT NULL
        """
        if DATABASE_URL.startswith("postgres"):
            query = query.replace("?", "%s")
            
        df_exams = pd.read_sql_query(query, conn, params=[user_id])
        conn.close()

        correlations = calculate_correlations(df_exams)
        return correlations
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analytics/prediction/{user_id}")
def get_predictions(user_id: str):
    try:
        conn = get_db_connection()
        
        # Load exams
        q_exams = "SELECT prepHours, confidence, obtainedMarks, maxMarks, subjectId FROM Exam WHERE userId = ? AND obtainedMarks IS NOT NULL"
        # Load subjects
        q_subjects = "SELECT id, name, credits, targetGrade FROM Subject WHERE userId = ?"
        # Load study sessions
        q_sessions = "SELECT subjectId, duration FROM StudySession WHERE userId = ?"

        if DATABASE_URL.startswith("postgres"):
            q_exams = q_exams.replace("?", "%s")
            q_subjects = q_subjects.replace("?", "%s")
            q_sessions = q_sessions.replace("?", "%s")

        df_exams = pd.read_sql_query(q_exams, conn, params=[user_id])
        df_subjects = pd.read_sql_query(q_subjects, conn, params=[user_id])
        df_sessions = pd.read_sql_query(q_sessions, conn, params=[user_id])
        conn.close()

        predictions = train_and_predict(df_exams, df_subjects, df_sessions)
        return predictions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analytics/habits/{user_id}")
def get_habits(user_id: str):
    try:
        conn = get_db_connection()
        
        # Load sessions
        q_sessions = "SELECT startTime, duration, environment, productivityRating, distractions FROM StudySession WHERE userId = ?"
        # Load exams
        q_exams = "SELECT subjectId, prepHours, obtainedMarks, maxMarks FROM Exam WHERE userId = ? AND obtainedMarks IS NOT NULL"

        if DATABASE_URL.startswith("postgres"):
            q_sessions = q_sessions.replace("?", "%s")
            q_exams = q_exams.replace("?", "%s")

        df_sessions = pd.read_sql_query(q_sessions, conn, params=[user_id])
        df_exams = pd.read_sql_query(q_exams, conn, params=[user_id])
        conn.close()

        habits = discover_habits(df_sessions, df_exams)
        return habits
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/analytics/burnout/{user_id}")
def get_burnout(user_id: str):
    try:
        conn = get_db_connection()
        q_sessions = "SELECT startTime, duration, productivityRating FROM StudySession WHERE userId = ?"
        if DATABASE_URL.startswith("postgres"):
            q_sessions = q_sessions.replace("?", "%s")
            
        df_sessions = pd.read_sql_query(q_sessions, conn, params=[user_id])
        conn.close()

        burnout_report = analyze_burnout(df_sessions)
        return burnout_report
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
