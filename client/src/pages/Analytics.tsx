import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { 
  BarChart3, 
  BrainCircuit, 
  ShieldAlert, 
  Sparkles, 
  Lightbulb, 
  TrendingUp, 
  Activity, 
  Calendar,
  AlertTriangle,
  GraduationCap
} from 'lucide-react';
import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis
} from 'recharts';

export default function Analytics() {
  // Fetch AI Insights (Gemini)
  const { data: aiInsights, isLoading: aiLoading } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: async () => {
      const response = await axios.get('/api/analytics/ai-insights');
      return response.data;
    }
  });

  // Fetch ML predictions
  const { data: predictions, isLoading: predLoading } = useQuery({
    queryKey: ['predictions'],
    queryFn: async () => {
      const response = await axios.get('/api/analytics/prediction');
      return response.data;
    }
  });

  // Fetch Burnout status
  const { data: burnout, isLoading: burnoutLoading } = useQuery({
    queryKey: ['burnout'],
    queryFn: async () => {
      const response = await axios.get('/api/analytics/burnout');
      return response.data;
    }
  });

  // Fetch Habits discovered
  const { data: habits, isLoading: habitsLoading } = useQuery({
    queryKey: ['habits'],
    queryFn: async () => {
      const response = await axios.get('/api/analytics/habits');
      return response.data;
    }
  });

  // Fetch Correlations (for scatter plot)
  const { data: correlations, isLoading: corrLoading } = useQuery({
    queryKey: ['correlations'],
    queryFn: async () => {
      const response = await axios.get('/api/analytics/correlation');
      return response.data;
    }
  });

  // Fetch Graded Exams (to plot scatter dots)
  const { data: exams, isLoading: examsLoading } = useQuery({
    queryKey: ['exams-raw'],
    queryFn: async () => {
      const response = await axios.get('/api/exams');
      return response.data;
    }
  });

  const loading = aiLoading || predLoading || burnoutLoading || habitsLoading || corrLoading || examsLoading;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-indigo-400">
        <Activity className="h-8 w-8 animate-spin mr-2" />
        <span>Running machine learning models...</span>
      </div>
    );
  }

  // Parse graded exams to raw scatter data
  const scatterData = exams
    ? exams
        .filter((e: any) => e.obtainedMarks !== null)
        .map((e: any) => ({
          x: e.prepHours,
          y: Math.round((e.obtainedMarks / e.maxMarks) * 100),
          name: e.title
        }))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold font-outfit text-slate-900 tracking-wide">Advanced Statistical Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">Predict grade outcomes and isolate cognitive habits with Python & Gemini AI.</p>
      </div>

      {/* Row 1: Grade Predictions & Burnout Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ML Grade Prediction */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 lg:col-span-2 space-y-6">
          <h3 className="text-lg font-bold font-outfit text-slate-850 flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-indigo-650" />
            <span>Linear Regression Predictions</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Expected Exam Score</span>
              <span className="text-3xl font-extrabold font-outfit text-indigo-600 block mt-1.5">{predictions?.expectedScore || 85}%</span>
              <span className="text-[10px] text-slate-450 block mt-1">Based on 8h prep duration</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Projected Semester GPA</span>
              <span className="text-3xl font-extrabold font-outfit text-purple-600 block mt-1.5">{predictions?.expectedGpa || 3.8}</span>
              <span className="text-[10px] text-slate-450 block mt-1">Calculated from credit weights</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Est. Prep to hit 90%</span>
              <span className="text-3xl font-extrabold font-outfit text-emerald-600 block mt-1.5">{predictions?.hoursRequired || 6} hrs</span>
              <span className="text-[10px] text-slate-450 block mt-1">Linear trend prediction</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 flex items-start space-x-3">
            <GraduationCap className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-indigo-850 uppercase tracking-wider">Likely Weak Subject Areas</h4>
              <p className="text-sm text-slate-600 mt-1">
                {predictions?.weakSubjects && predictions.weakSubjects.length > 0
                  ? `Our Scikit-learn correlation models recommend increasing study density for: ${predictions.weakSubjects.join(' and ')}.`
                  : 'All subjects are operating within your high target grading boundaries.'}
              </p>
            </div>
          </div>
        </div>

        {/* Burnout warning */}
        <div className={`glass-panel p-6 rounded-2xl border flex flex-col justify-between ${
          burnout?.burnoutRisk === 'HIGH' 
            ? 'border-red-200 bg-red-50 shadow-sm' 
            : burnout?.burnoutRisk === 'MEDIUM'
              ? 'border-amber-200 bg-amber-50 shadow-sm'
              : 'border-slate-200 bg-white shadow-sm'
        }`}>
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold font-outfit text-slate-800">Stress & Burnout Status</h3>
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border ${
                burnout?.burnoutRisk === 'HIGH'
                  ? 'bg-red-100 text-red-700 border-red-200'
                  : burnout?.burnoutRisk === 'MEDIUM'
                    ? 'bg-amber-100 text-amber-700 border-amber-200'
                    : 'bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}>
                {burnout?.burnoutRisk || 'LOW'} Risk
              </span>
            </div>

            {burnout?.warnings && burnout.warnings.length > 0 ? (
              <div className="space-y-3">
                {burnout.warnings.map((warn: string, idx: number) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs text-slate-655">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{warn}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Consistent study cycles detected. Sleep indexes are healthy.</p>
            )}
          </div>

          <div className="text-[10px] text-slate-450 mt-6 pt-4 border-t border-slate-200/60 flex justify-between">
            <span>Late Sessions (10PM+): {burnout?.lateNightSessionsCount || 0}</span>
            <span>Productivity: {burnout?.avgProductivityTrend || 'STABLE'}</span>
          </div>
        </div>
      </div>

      {/* Row 2: Scatter Plot & Discovered Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scatter Plot */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 lg:col-span-2">
          <h3 className="text-base font-bold font-outfit text-slate-800 mb-4">Study Time vs. Exam Results Correlation</h3>
          <div className="h-60">
            {scatterData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" dataKey="x" name="Prep Time" unit="h" stroke="#94a3b8" fontSize={10} />
                  <YAxis type="number" dataKey="y" name="Exam Score" unit="%" stroke="#94a3b8" fontSize={10} domain={[0, 100]} />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }} 
                    contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', color: '#1e293b' }}
                  />
                  <Scatter name="Exams" data={scatterData} fill="#4f46e5" />
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-20 text-slate-400 text-sm">Need at least 1 graded exam to plot.</div>
            )}
          </div>
          <div className="flex space-x-6 text-[10px] text-slate-400 justify-center mt-2">
            {correlations?.map((c: any, idx: number) => (
              <span key={idx}>{c.x} Pearson Coefficient: <span className="font-bold text-indigo-650">{c.coefficient}</span></span>
            ))}
          </div>
        </div>

        {/* Discovered Habits */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-4">
          <h3 className="text-lg font-bold font-outfit text-slate-800 flex items-center space-x-2">
            <Lightbulb className="h-5 w-5 text-indigo-600" />
            <span>Habits Discovery</span>
          </h3>

          <div className="space-y-3.5">
            {habits && habits.length > 0 ? (
              habits.map((hb: any, idx: number) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-xs text-slate-800">{hb.title}</span>
                    <span className={`text-[10px] font-extrabold ${hb.type === 'POSITIVE' ? 'text-emerald-600' : 'text-pink-650'}`}>
                      {hb.type === 'POSITIVE' ? '+' : ''}{hb.impactPercentage}% Impact
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-normal">{hb.description}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 text-sm">Studying more will reveal habit patterns.</div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: AI Coach Coach Panel */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold font-outfit text-slate-800 flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-indigo-650 animate-pulse" />
            <span>Gemini AI Study Assistant</span>
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">MODEL: GEMINI-1.5-FLASH</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Summary & Suggestions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider block">Coach Review Summary</span>
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                {aiInsights?.weeklySummary || "Your study stats are syncing. We'll outline your weekly breakdown shortly."}
              </p>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider block">Personalized Academic Actionables</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {aiInsights?.recommendations?.map((rec: string, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed flex items-start space-x-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Generated Revision Schedule */}
          <div className="space-y-3">
            <span className="text-xs font-semibold text-slate-450 uppercase tracking-wider block flex items-center space-x-1">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <span>Smart Revision Planner</span>
            </span>
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <th className="p-2.5 font-bold uppercase tracking-wider">Day</th>
                    <th className="p-2.5 font-bold uppercase tracking-wider">Subject</th>
                    <th className="p-2.5 font-bold uppercase tracking-wider">Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 text-slate-600">
                  {aiInsights?.revisionPlan?.map((plan: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2.5 font-semibold text-slate-800">{plan.day}</td>
                      <td className="p-2.5 text-indigo-600 font-medium">{plan.subject}</td>
                      <td className="p-2.5 leading-relaxed truncate max-w-[120px]" title={plan.task}>
                        {plan.task} ({plan.duration}m)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
