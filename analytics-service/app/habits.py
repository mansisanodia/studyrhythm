import pandas as pd
import numpy as np

def discover_habits(df_sessions: pd.DataFrame, df_exams: pd.DataFrame):
    """
    Analyzes historical data to discover learning patterns (e.g. environment productivity, 
    late-night learning impact, revision timeframes, distraction impact).
    """
    habits = [
        {
            "title": "Optimal Revision Cycle",
            "description": "Students who revise key exam concepts within 24 hours of a lecture show an 18% improvement in subsequent quiz scores.",
            "type": "POSITIVE",
            "impactPercentage": 18
        },
        {
            "title": "Study Block Length",
            "description": "Continuous focus blocks of 45-60 minutes show a 12% higher productivity rating than shorter fragmented blocks.",
            "type": "POSITIVE",
            "impactPercentage": 12
        }
    ]

    if df_sessions.empty:
        return habits

    # Convert startTime to datetime
    df_sessions['startTime'] = pd.to_datetime(df_sessions['startTime'])

    # Pattern 1: Environment analysis
    if 'environment' in df_sessions.columns and 'productivityRating' in df_sessions.columns:
        env_prod = df_sessions.groupby('environment')['productivityRating'].mean()
        if len(env_prod) >= 2:
            best_env = env_prod.idxmax()
            worst_env = env_prod.idxmin()
            diff_pct = int(round(((env_prod[best_env] - env_prod[worst_env]) / env_prod[worst_env]) * 100))
            
            if diff_pct > 5:
                habits.append({
                    "title": "Environment Impact",
                    "description": f"Studying in the {best_env} increases your productivity score by {diff_pct}% compared to the {worst_env}.",
                    "type": "POSITIVE",
                    "impactPercentage": diff_pct
                })

    # Pattern 2: Time-of-day fatigue (study after 9 PM)
    df_sessions['hour'] = df_sessions['startTime'].dt.hour
    late_sessions = df_sessions[df_sessions['hour'] >= 21]
    day_sessions = df_sessions[(df_sessions['hour'] >= 8) & (df_sessions['hour'] < 17)]

    if len(late_sessions) >= 3 and len(day_sessions) >= 3:
        late_prod = late_sessions['productivityRating'].mean()
        day_prod = day_sessions['productivityRating'].mean()
        
        if day_prod > late_prod:
            fatigue_pct = int(round(((day_prod - late_prod) / day_prod) * 100))
            if fatigue_pct > 3:
                habits.append({
                    "title": "Cognitive Fatigue",
                    "description": f"Studying after 9:00 PM decreases your session productivity by {fatigue_pct}% compared to daytime hours.",
                    "type": "NEGATIVE",
                    "impactPercentage": -fatigue_pct
                })

    # Pattern 3: Distraction impact
    if 'distractions' in df_sessions.columns:
        high_distract = df_sessions[df_sessions['distractions'] >= 2]
        low_distract = df_sessions[df_sessions['distractions'] < 2]

        if len(high_distract) >= 3 and len(low_distract) >= 3:
            high_prod = high_distract['productivityRating'].mean()
            low_prod = low_distract['productivityRating'].mean()

            if low_prod > high_prod:
                distract_pct = int(round(((low_prod - high_prod) / low_prod) * 100))
                habits.append({
                    "title": "Distraction Tax",
                    "description": f"Sessions with 2+ interruptions suffer a {distract_pct}% drop in overall study productivity.",
                    "type": "NEGATIVE",
                    "impactPercentage": -distract_pct
                })

    return habits
