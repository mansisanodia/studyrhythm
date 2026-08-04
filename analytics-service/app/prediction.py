import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression

def train_and_predict(df_exams: pd.DataFrame, df_subjects: pd.DataFrame, df_sessions: pd.DataFrame):
    """
    Fits a linear regression model on preparation hours vs exam scores to forecast expected marks,
    evaluates GPA prospects, and highlights weak subjects.
    """
    # 1. Calculate GPA prospects
    grade_points = {
        'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7, 
        'C+': 2.3, 'C': 2.0, 'D': 1.0, 'F': 0.0
    }
    
    total_points = 0.0
    total_credits = 0
    
    if not df_subjects.empty:
        for _, row in df_subjects.iterrows():
            target = row.get('targetGrade', 'A')
            credits = row.get('credits', 3)
            points = grade_points.get(target, 4.0)
            total_points += points * credits
            total_credits += credits

    expected_gpa = round(total_points / total_credits, 2) if total_credits > 0 else 3.5

    # 2. Identify weak subjects (average exam scores below 75%)
    weak_subjects = []
    if not df_exams.empty and not df_subjects.empty:
        df_exams['score_pct'] = (df_exams['obtainedMarks'] / df_exams['maxMarks']) * 100
        # Group exams by subjectId
        grouped = df_exams.groupby('subjectId')['score_pct'].mean()
        
        for sub_id, avg_score in grouped.items():
            if avg_score < 75:
                # Find subject name
                matches = df_subjects[df_subjects['id'] == sub_id]
                if not matches.empty:
                    weak_subjects.append(str(matches.iloc[0]['name']))

    # If no exams logged or graded yet, list subject with the lowest study hours
    if not weak_subjects and not df_subjects.empty and not df_sessions.empty:
        session_hours = df_sessions.groupby('subjectId')['duration'].sum()
        # Merge with subjects to find names
        merged = df_subjects.merge(session_hours, left_on='id', right_on='subjectId', how='left').fillna(0)
        neglected = merged.sort_values(by='duration')
        if not neglected.empty:
            weak_subjects.append(str(neglected.iloc[0]['name']))

    # Default fallback weak subject
    if not weak_subjects and not df_subjects.empty:
        weak_subjects.append(str(df_subjects.iloc[0]['name']))

    # 3. Train predictive model (PrepHours -> Score Pct)
    expected_score = 80.0
    hours_required = 8.0

    if not df_exams.empty and len(df_exams) >= 2:
        try:
            df_exams['score_pct'] = (df_exams['obtainedMarks'] / df_exams['maxMarks']) * 100
            
            X = df_exams[['prepHours']].values
            y = df_exams['score_pct'].values

            model = LinearRegression()
            model.fit(X, y)

            # Predict based on average prep of 8 hours
            predicted = model.predict(np.array([[8.0]]))[0]
            expected_score = float(max(50.0, min(100.0, round(predicted, 1))))

            # Solve for 90% score: 90 = coeff * hours + intercept => hours = (90 - intercept) / coeff
            intercept = model.intercept_
            coef = model.coef_[0]

            if coef > 0.1:
                hours_required = float(max(1.0, round((90.0 - intercept) / coef, 1)))
            else:
                hours_required = 10.0
        except Exception as e:
            print("ML model training failed:", e)

    return {
        "expectedScore": expected_score,
        "expectedGpa": expected_gpa,
        "hoursRequired": hours_required,
        "weakSubjects": weak_subjects[:2]
    }
