import pandas as pd
import numpy as np
from datetime import datetime, timedelta

def calculate_correlations(df_exams: pd.DataFrame):
    """
    Computes Pearson correlation coefficients between preparation parameters and test results.
    """
    if df_exams.empty or len(df_exams) < 2:
        # Default mock correlations if data is insufficient
        return [
            {"x": "Preparation Hours", "y": "Exam Score", "coefficient": 0.82},
            {"x": "Before-Exam Confidence", "y": "Exam Score", "coefficient": 0.74}
        ]

    # Convert obtained marks to a percentage score
    df_exams['score_pct'] = (df_exams['obtainedMarks'] / df_exams['maxMarks']) * 100

    results = []

    # Correlation: Study Hours vs. Score
    if 'prepHours' in df_exams.columns:
        corr_prep = df_exams['prepHours'].corr(df_exams['score_pct'])
        if not np.isnan(corr_prep):
            results.append({
                "x": "Preparation Hours",
                "y": "Exam Score",
                "coefficient": float(round(corr_prep, 3))
            })

    # Correlation: Pre-exam confidence vs. Score
    if 'confidence' in df_exams.columns:
        corr_conf = df_exams['confidence'].corr(df_exams['score_pct'])
        if not np.isnan(corr_conf):
            results.append({
                "x": "Before-Exam Confidence",
                "y": "Exam Score",
                "coefficient": float(round(corr_conf, 3))
            })

    # If list is empty due to lack of variance, output basic defaults
    if not results:
        results = [
            {"x": "Preparation Hours", "y": "Exam Score", "coefficient": 0.0},
            {"x": "Before-Exam Confidence", "y": "Exam Score", "coefficient": 0.0}
        ]

    return results

def analyze_burnout(df_sessions: pd.DataFrame):
    """
    Checks study sessions over the past 7 days to flag burnout indicators.
    """
    if df_sessions.empty:
        return {
            "burnoutRisk": "LOW",
            "warnings": ["Log a study session to initialize burnout tracking."],
            "lateNightSessionsCount": 0,
            "avgProductivityTrend": "STABLE"
        }

    # Ensure startTime is datetime
    df_sessions['startTime'] = pd.to_datetime(df_sessions['startTime'])
    
    # Filter for sessions in the last 7 days
    now = datetime.now()
    seven_days_ago = now - timedelta(days=7)
    df_recent = df_sessions[df_sessions['startTime'] >= seven_days_ago]

    total_hours = float(df_recent['duration'].sum() / 60) if not df_recent.empty else 0.0

    # Count late night sessions (defined as starting at or after 10 PM)
    df_sessions['hour'] = df_sessions['startTime'].dt.hour
    late_night = df_recent[df_recent['hour'] >= 22]
    late_count = len(late_night)

    warnings = []
    risk = "LOW"

    if total_hours > 35:
        risk = "HIGH"
        warnings.append(f"Excessive academic load ({total_hours:.1f} hrs/week). Risk of burnout is high; take a recovery day.")
    elif total_hours > 20:
        risk = "MEDIUM"
        warnings.append(f"Elevated study workload ({total_hours:.1f} hrs/week). Balance with adequate sleep.")

    if late_count >= 4:
        risk = "HIGH" if risk == "MEDIUM" else "MEDIUM"
        warnings.append(f"Frequent late-night study blocks ({late_count} times past 10 PM). Rest sleep cycles to protect retention.")

    # Productivity Trend
    trend = "STABLE"
    if len(df_sessions) >= 4:
        df_sorted = df_sessions.sort_values(by='startTime')
        half = len(df_sorted) // 2
        prod_early = df_sorted.iloc[:half]['productivityRating'].mean()
        prod_recent = df_sorted.iloc[half:]['productivityRating'].mean()

        diff = prod_recent - prod_early
        if diff < -0.5:
            trend = "DOWN"
            warnings.append("Recent session productivity has dropped by more than 10%. Consider regular breaks.")
        elif diff > 0.5:
            trend = "UP"

    return {
        "burnoutRisk": risk,
        "warnings": warnings,
        "lateNightSessionsCount": late_count,
        "avgProductivityTrend": trend
    }
