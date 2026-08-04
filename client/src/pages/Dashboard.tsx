import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Flame, 
  Hourglass, 
  Target, 
  Activity, 
  Plus, 
  LogIn, 
  X, 
  MapPin, 
  BrainCircuit, 
  CheckCircle,
  FileText
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  BarChart, Bar
} from 'recharts';

import { useStore } from '../store/useStore';

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [logModalOpen, setLogModalOpen] = useState(false);
  
  // Quick Log Session Form State
  const [subjectId, setSubjectId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [mood, setMood] = useState('FOCUSED');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [productivityRating, setProductivityRating] = useState('4');
  const [environment, setEnvironment] = useState('HOME');
  const [distractions, setDistractions] = useState('0');
  const [notes, setNotes] = useState('');

  // Fetch Dashboard Stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await axios.get('/api/analytics/dashboard');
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

  // Fetch Recent Sessions
  const { data: recentSessions, isLoading: sessionsLoading } = useQuery({
    queryKey: ['recent-sessions'],
    queryFn: async () => {
      const response = await axios.get('/api/study/sessions');
      return response.data.slice(0, 5); // top 5
    }
  });

  // Log Study Session Mutation
  const logSessionMutation = useMutation({
    mutationFn: async (payload: any) => {
      const response = await axios.post('/api/study/sessions', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['recent-sessions'] });
      setLogModalOpen(false);
      // Reset form
      setSubjectId('');
      setStartTime('');
      setEndTime('');
      setNotes('');
    }
  });

  const handleLogSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !startTime || !endTime) return;
    
    logSessionMutation.mutate({
      subjectId,
      startTime,
      endTime,
      mood,
      difficulty,
      productivityRating: parseInt(productivityRating),
      environment,
      distractions: parseInt(distractions),
      notes
    });
  };

  const handleExport = async () => {
    try {
      const response = await axios.get('/api/analytics/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `studyrhythm_report_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      console.error('Failed to export CSV:', err);
    }
  };

  if (statsLoading || sessionsLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-indigo-400">
        <Activity className="h-8 w-8 animate-spin mr-2" />
        <span>Syncing study metrics...</span>
      </div>
    );
  }

  // Set default subject if subjects load
  if (subjects && subjects.length > 0 && !subjectId) {
    setSubjectId(subjects[0].id);
  }

  return (
    <div className="space-y-8">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-white tracking-wide">Academic Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Check your daily study rhythm and consistency metrics.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleExport}
            className="flex items-center space-x-2 bg-zinc-900 border border-gray-800 hover:border-gray-700 text-gray-300 px-4 py-2.5 rounded-lg text-sm transition-all"
          >
            <FileText className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setLogModalOpen(true)}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-indigo-glow"
          >
            <Plus className="h-4 w-4" />
            <span>Log Session</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <div className="glass-panel p-6 rounded-xl flex items-center space-x-4 border-l-4 border-l-indigo-500">
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Hourglass className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block">Today's Study</span>
            <span className="text-2xl font-bold font-outfit text-white block mt-0.5">{stats?.studyTodayHours || 0} hrs</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-xl flex items-center space-x-4 border-l-4 border-l-purple-500">
          <div className="p-3 bg-purple-500/10 rounded-lg text-purple-400">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block">Weekly Progress</span>
            <span className="text-2xl font-bold font-outfit text-white block mt-0.5">{stats?.studyThisWeekHours || 0} hrs</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-xl flex items-center space-x-4 border-l-4 border-l-amber-500">
          <div className="p-3 bg-amber-500/10 rounded-lg text-amber-500">
            <Flame className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block">Focus Streak</span>
            <span className="text-2xl font-bold font-outfit text-white block mt-0.5">{stats?.currentStreak || 0} days</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-xl flex items-center space-x-4 border-l-4 border-l-emerald-500">
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block">Focus Score</span>
            <span className="text-2xl font-bold font-outfit text-white block mt-0.5">{stats?.averageFocusScore || 0}%</span>
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Heatmap Area Chart */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-2">
          <h3 className="text-lg font-bold font-outfit text-white mb-4">Study Rhythm Heatmap</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.heatmap || []}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="date" 
                  stroke="#4b5563" 
                  tickFormatter={(val) => {
                    const d = new Date(val);
                    return `${d.getMonth() + 1}/${d.getDate()}`;
                  }}
                  fontSize={11}
                />
                <YAxis stroke="#4b5563" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                  itemStyle={{ color: '#1e293b' }}
                  labelStyle={{ color: '#475569' }}
                  labelFormatter={(label) => new Date(label).toDateString()}
                />
                <Area type="monotone" dataKey="hours" stroke="#6366F1" fillOpacity={1} fill="url(#colorHours)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Subject Pie Chart */}
        <div className="glass-panel p-6 rounded-xl flex flex-col justify-between">
          <h3 className="text-lg font-bold font-outfit text-white mb-2">Subject Distribution</h3>
          {stats?.subjectDistribution && stats.subjectDistribution.length > 0 ? (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.subjectDistribution}
                      dataKey="hours"
                      nameKey="subjectName"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={4}
                    >
                      {stats.subjectDistribution.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                      itemStyle={{ color: '#1e293b' }}
                      labelStyle={{ color: '#475569' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center mt-3">
                {stats.subjectDistribution.map((entry: any, idx: number) => (
                  <div key={idx} className="flex items-center space-x-1.5">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-xs text-gray-400">{entry.subjectName} ({entry.hours}h)</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-gray-500 text-sm">Log study sessions to view division.</div>
          )}
        </div>
      </div>

      {/* Row 3: Environment Performance & Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Environment Bar Chart */}
        <div className="glass-panel p-6 rounded-xl">
          <h3 className="text-lg font-bold font-outfit text-white mb-4">Focus by Environment</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.environmentStats || []}>
                <XAxis dataKey="environment" stroke="#4b5563" fontSize={11} />
                <YAxis stroke="#4b5563" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                  itemStyle={{ color: '#1e293b' }}
                  labelStyle={{ color: '#475569' }}
                />
                <Legend fontSize={10} verticalAlign="top" height={36} />
                <Bar name="Productivity (1-5)" dataKey="averageProductivity" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar name="Distractions (Avg)" dataKey="averageDistractions" fill="#EC4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Session Logs */}
        <div className="glass-panel p-6 rounded-xl lg:col-span-2">
          <h3 className="text-lg font-bold font-outfit text-slate-900 mb-4">Recent Study Logs</h3>
          <div className="space-y-3.5">
            {recentSessions && recentSessions.length > 0 ? (
              recentSessions.map((session: any) => (
                <div key={session.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                  <div className="flex items-center space-x-3.5">
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: session.subject.color }} />
                    <div>
                      <h4 className="font-semibold text-sm text-slate-800">{session.subject.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(session.startTime).toDateString()} • {session.environment}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-indigo-600">{session.duration} mins</span>
                    <span className="text-xs text-slate-500 block mt-0.5">Productivity: {session.productivityRating}/5</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-500 text-sm">No study logs yet. Click 'Log Session' to start tracking.</div>
            )}
          </div>
        </div>
      </div>

      {/* Log Session Modal */}
      {logModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-panel p-6 rounded-2xl border border-slate-200 relative shadow-2xl">
            <button 
              onClick={() => setLogModalOpen(false)}
              className="absolute right-4 top-4 p-1 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold font-outfit text-slate-900 mb-4 flex items-center space-x-2">
              <BrainCircuit className="h-5 w-5 text-indigo-600" />
              <span>Log Study Block</span>
            </h3>

            {(!subjects || subjects.length === 0) ? (
              <div className="text-center py-8">
                <p className="text-slate-500 text-sm">You must create at least one subject before logging study sessions.</p>
                <button 
                  onClick={() => { setLogModalOpen(false); }}
                  className="mt-4 bg-indigo-600 px-4 py-2 rounded-lg text-sm text-white font-semibold"
                >
                  Go to Subject Manager
                </button>
              </div>
            ) : (
              <form onSubmit={handleLogSession} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Subject</label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                    >
                      {subjects.map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Environment</label>
                    <select
                      value={environment}
                      onChange={(e) => setEnvironment(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="HOME">Home</option>
                      <option value="LIBRARY">Library</option>
                      <option value="CAFE">Cafe</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Start Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">End Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Mood</label>
                    <select
                      value={mood}
                      onChange={(e) => setMood(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="FOCUSED">Focused</option>
                      <option value="HAPPY">Happy</option>
                      <option value="CALM">Calm</option>
                      <option value="TIRED">Tired</option>
                      <option value="STRESSED">Stressed</option>
                      <option value="BORED">Bored</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Productivity (1-5)</label>
                    <select
                      value={productivityRating}
                      onChange={(e) => setProductivityRating(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    >
                      <option value="1">1 - Poor</option>
                      <option value="2">2 - Low</option>
                      <option value="3">3 - Ok</option>
                      <option value="4">4 - High</option>
                      <option value="5">5 - Excellent</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Interruptions</label>
                    <input
                      type="number"
                      min="0"
                      value={distractions}
                      onChange={(e) => setDistractions(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Notes & Topic</label>
                  <textarea
                    rows={2}
                    placeholder="Reviewed organic chemical bonds chapter 4..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={logSessionMutation.isPending}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-lg text-sm shadow-sm transition-all"
                >
                  {logSessionMutation.isPending ? 'Logging Block...' : 'Save Study Log'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
