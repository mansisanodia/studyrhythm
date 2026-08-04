import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  GraduationCap, 
  Plus, 
  Trash2, 
  Calendar, 
  Trophy, 
  Clock, 
  Brain,
  LineChart as LineChartIcon,
  X 
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';

export default function Exams() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ALL' | 'UPCOMING' | 'PAST'>('ALL');

  // Form State
  const [title, setTitle] = useState('');
  const [type, setType] = useState('EXAM');
  const [date, setDate] = useState('');
  const [maxMarks, setMaxMarks] = useState('100');
  const [obtainedMarks, setObtainedMarks] = useState('');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [confidence, setConfidence] = useState('3');
  const [prepHours, setPrepHours] = useState('0');
  const [subjectId, setSubjectId] = useState('');

  // Fetch Exams
  const { data: exams, isLoading } = useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const response = await axios.get('/api/exams');
      return response.data;
    }
  });

  // Fetch Subjects (for dropdown)
  const { data: subjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => {
      const response = await axios.get('/api/subjects');
      return response.data;
    }
  });

  // Create Exam Mutation
  const createExamMutation = useMutation({
    mutationFn: async (payload: any) => {
      const response = await axios.post('/api/exams', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setModalOpen(false);
      resetForm();
    }
  });

  // Delete Exam Mutation
  const deleteExamMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/exams/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    }
  });

  const resetForm = () => {
    setTitle('');
    setType('EXAM');
    setDate('');
    setMaxMarks('100');
    setObtainedMarks('');
    setDifficulty('MEDIUM');
    setConfidence('3');
    setPrepHours('0');
    setSubjectId(subjects && subjects.length > 0 ? subjects[0].id : '');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this exam record?')) {
      deleteExamMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date || !maxMarks || !subjectId) return;

    createExamMutation.mutate({
      title,
      type,
      date,
      maxMarks,
      obtainedMarks: obtainedMarks || null,
      difficulty,
      confidence,
      prepHours,
      subjectId
    });
  };

  // Filter exams
  const filteredExams = exams ? exams.filter((e: any) => {
    const isUpcoming = new Date(e.date) >= new Date();
    if (activeTab === 'UPCOMING') return isUpcoming;
    if (activeTab === 'PAST') return !isUpcoming || e.obtainedMarks !== null;
    return true;
  }) : [];

  // Generate chart data (past graded exams)
  const chartData = exams 
    ? exams
        .filter((e: any) => e.obtainedMarks !== null)
        .map((e: any) => ({
          name: e.title,
          score: Math.round((e.obtainedMarks / e.maxMarks) * 100),
          date: new Date(e.date).toLocaleDateString()
        }))
        .reverse() // show oldest first
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-slate-900 tracking-wide">Exam Tracker</h1>
          <p className="text-slate-500 text-sm mt-1">Log graded exams, midterms, and project assignments.</p>
        </div>
        <button
          onClick={() => { resetForm(); setModalOpen(true); }}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Log Assessment</span>
        </button>
      </div>

      {/* Grade Line Chart */}
      {chartData.length >= 2 && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-200">
          <h3 className="text-base font-bold font-outfit text-slate-800 mb-4 flex items-center space-x-2">
            <LineChartIcon className="h-4 w-4 text-indigo-600" />
            <span>Academic Performance Curve</span>
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', color: '#1e293b' }} />
                <Line type="monotone" dataKey="score" stroke="#6366F1" strokeWidth={3} dot={{ fill: '#6366F1', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex space-x-2 bg-slate-100 p-1 rounded-xl border border-slate-200 max-w-sm">
        {(['ALL', 'UPCOMING', 'PAST'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
              activeTab === tab ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Exam Grid */}
      {isLoading ? (
        <div className="text-center py-12 text-indigo-600">Loading exams list...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredExams.length > 0 ? (
            filteredExams.map((exam: any) => {
              const isPast = new Date(exam.date) < new Date() || exam.obtainedMarks !== null;
              const scorePct = exam.obtainedMarks !== null 
                ? Math.round((exam.obtainedMarks / exam.maxMarks) * 100) 
                : null;

              return (
                <div 
                  key={exam.id} 
                  className="glass-panel p-6 rounded-2xl border border-slate-200 relative overflow-hidden flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block" style={{ color: exam.subject.color }}>
                          {exam.subject.name} • {exam.type}
                        </span>
                        <h3 className="text-lg font-bold font-outfit text-slate-800 mt-1">{exam.title}</h3>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        exam.difficulty === 'HARD' 
                          ? 'bg-red-50 text-red-600 border border-red-100' 
                          : exam.difficulty === 'MEDIUM' 
                            ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                            : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                      }`}>
                        {exam.difficulty}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-y-3.5 text-xs text-slate-500">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span>{new Date(exam.date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-slate-400" />
                        <span>Prep Time: {exam.prepHours} hrs</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Brain className="h-4 w-4 text-slate-400" />
                        <span>Confidence: {exam.confidence}/5</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Trophy className="h-4 w-4 text-slate-400" />
                        {scorePct !== null ? (
                          <span className="font-bold text-emerald-600">Score: {exam.obtainedMarks}/{exam.maxMarks} ({scorePct}%)</span>
                        ) : (
                          <span className="text-slate-400 italic">Not graded yet</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 mt-4 border-t border-slate-200/60">
                    <button
                      onClick={() => handleDelete(exam.id)}
                      className="text-xs text-red-600 hover:text-red-500 flex items-center space-x-1 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full text-center py-16 text-slate-400 bg-slate-100/50 border border-dashed border-slate-200 rounded-2xl">
              <GraduationCap className="h-8 w-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-medium">No assessment records found.</p>
              <p className="text-xs text-slate-400 mt-1">Add assessments using the 'Log Assessment' button.</p>
            </div>
          )}
        </div>
      )}

      {/* Log Assessment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-panel p-6 rounded-2xl border border-slate-200 relative shadow-2xl">
            <button 
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 p-1 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold font-outfit text-slate-900 mb-4">Log Academic Assessment</h3>

            {(!subjects || subjects.length === 0) ? (
              <div className="text-center py-8">
                <p className="text-slate-500 text-sm">Create a subject in the Subject Manager before logging assessments.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Subject</label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="" disabled>Select Subject</option>
                      {subjects.map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Type</label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="EXAM">Exam</option>
                      <option value="QUIZ">Quiz</option>
                      <option value="MIDTERM">Midterm</option>
                      <option value="FINAL">Final</option>
                      <option value="ASSIGNMENT">Assignment</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Title</label>
                    <input
                      type="text"
                      required
                      placeholder="Calculus Quiz 2"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Date</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Maximum Marks</label>
                    <input
                      type="number"
                      required
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Obtained Marks (Optional)</label>
                    <input
                      type="number"
                      placeholder="e.g. 85"
                      value={obtainedMarks}
                      onChange={(e) => setObtainedMarks(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Difficulty</label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Confidence (1-5)</label>
                    <select
                      value={confidence}
                      onChange={(e) => setConfidence(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="1">1 - Panicking</option>
                      <option value="2">2 - Low</option>
                      <option value="3">3 - Ok</option>
                      <option value="4">4 - Confident</option>
                      <option value="5">5 - Mastered</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Prep Hours</label>
                    <input
                      type="number"
                      value={prepHours}
                      onChange={(e) => setPrepHours(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={createExamMutation.isPending}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-lg text-sm shadow-sm transition-all"
                >
                  {createExamMutation.isPending ? 'Saving...' : 'Save Assessment Log'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
