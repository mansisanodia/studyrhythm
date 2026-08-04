import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Award, 
  CheckSquare, 
  Trash2, 
  Bookmark, 
  ChevronLeft, 
  ChevronRight, 
  X,
  Target
} from 'lucide-react';

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Form State
  const [title, setTitle] = useState('');
  const [type, setType] = useState('FOCUS_HOURS');
  const [target, setTarget] = useState('10');
  const [targetDate, setTargetDate] = useState('');

  // Fetch Goals
  const { data: goals, isLoading: goalsLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const response = await axios.get('/api/goals');
      return response.data;
    }
  });

  // Fetch Achievements
  const { data: achievements } = useQuery({
    queryKey: ['achievements'],
    queryFn: async () => {
      const response = await axios.get('/api/goals/achievements');
      return response.data;
    }
  });

  // Fetch Exams
  const { data: exams } = useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const response = await axios.get('/api/exams');
      return response.data;
    }
  });

  // Create Goal Mutation
  const createGoalMutation = useMutation({
    mutationFn: async (payload: any) => {
      const response = await axios.post('/api/goals', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setGoalModalOpen(false);
      setTitle('');
      setTarget('10');
      setTargetDate('');
    }
  });

  // Delete Goal Mutation
  const deleteGoalMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/goals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    }
  });

  const handleDeleteGoal = (id: string) => {
    if (window.confirm('Remove this study goal?')) {
      deleteGoalMutation.mutate(id);
    }
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !target || !targetDate) return;

    createGoalMutation.mutate({
      title,
      type,
      target: parseFloat(target),
      targetDate
    });
  };

  // Calendar logic helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Map events to calendar days
  const getDayEvents = (dayNum: number) => {
    if (!exams) return [];
    const dateStr = new Date(year, month, dayNum).toISOString().split('T')[0];
    
    return exams.filter((e: any) => {
      const examDateStr = new Date(e.date).toISOString().split('T')[0];
      return examDateStr === dateStr;
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-slate-900 tracking-wide">Planner & Goals</h1>
          <p className="text-slate-500 text-sm mt-1">Coordinate deadlines and track active studying benchmarks.</p>
        </div>
        <button
          onClick={() => setGoalModalOpen(true)}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>New Goal</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Interactive Calendar Grid */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold font-outfit text-slate-850 flex items-center space-x-2">
              <CalendarIcon className="h-5 w-5 text-indigo-600" />
              <span>{monthNames[month]} {year}</span>
            </h3>
            <div className="flex items-center space-x-2.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button onClick={handlePrevMonth} className="p-1 text-slate-500 hover:text-slate-850 hover:bg-slate-200 rounded">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button onClick={handleNextMonth} className="p-1 text-slate-500 hover:text-slate-850 hover:bg-slate-200 rounded">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Calendar Days Header */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-400 uppercase tracking-wider mb-2.5">
            <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
          </div>

          {/* Calendar Cells */}
          <div className="grid grid-cols-7 gap-1">
            {/* Blank cells for pre-first day padding */}
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-20 bg-slate-100/40 border border-slate-200/60 rounded-lg opacity-20" />
            ))}

            {/* Actual day cells */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dayEvents = getDayEvents(dayNum);
              const isToday = new Date().getDate() === dayNum && new Date().getMonth() === month && new Date().getFullYear() === year;

              return (
                <div 
                  key={`day-${dayNum}`} 
                  className={`h-20 p-1.5 border rounded-lg flex flex-col justify-between overflow-hidden transition-all ${
                    isToday 
                      ? 'bg-indigo-50 border-indigo-500' 
                      : 'bg-white border-slate-200 hover:border-slate-350'
                  }`}
                >
                  <span className={`text-xs font-bold ${isToday ? 'text-indigo-600' : 'text-slate-500'}`}>
                    {dayNum}
                  </span>
                  <div className="space-y-1 overflow-hidden">
                    {dayEvents.map((evt: any) => (
                      <div 
                        key={evt.id} 
                        className="text-[9px] font-semibold px-1 py-0.5 rounded truncate text-slate-700 border-l-2"
                        style={{ backgroundColor: `${evt.subject.color}15`, borderLeftColor: evt.subject.color }}
                        title={evt.title}
                      >
                        {evt.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Goals & Achievements Column */}
        <div className="space-y-6">
          {/* Active Goals list */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200">
            <h3 className="text-base font-bold font-outfit text-slate-800 mb-4 flex items-center space-x-2">
              <CheckSquare className="h-4.5 w-4.5 text-indigo-600" />
              <span>Target Benchmarks</span>
            </h3>

            {goalsLoading ? (
              <div className="text-xs text-indigo-655">Syncing goals...</div>
            ) : (
              <div className="space-y-4">
                {goals && goals.length > 0 ? (
                  goals.map((goal: any) => {
                    const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
                    return (
                      <div key={goal.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <div className="flex justify-between items-start">
                          <h4 className="font-semibold text-xs text-slate-800 max-w-[80%] leading-normal">{goal.title}</h4>
                          <button 
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="text-slate-400 hover:text-red-600 transition-colors shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="space-y-1.5">
                          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                goal.completed ? 'bg-emerald-500' : 'bg-indigo-500'
                              }`} 
                              style={{ width: `${pct}%` }} 
                            />
                          </div>
                          <div className="flex justify-between items-center text-[10px] text-slate-400">
                            <span>{goal.current.toFixed(1)} / {goal.target.toFixed(0)} {goal.type === 'FOCUS_HOURS' ? 'hrs' : 'sessions'}</span>
                            <span className={goal.completed ? 'text-emerald-600 font-bold' : ''}>
                              {goal.completed ? 'Completed' : `${pct}%`}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-xs text-slate-500">No active goals configured.</div>
                )}
              </div>
            )}
          </div>

          {/* Badges and Achievements */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200">
            <h3 className="text-base font-bold font-outfit text-slate-800 mb-4 flex items-center space-x-2">
              <Award className="h-4.5 w-4.5 text-indigo-600" />
              <span>Unlocked Achievements</span>
            </h3>

            <div className="grid grid-cols-4 gap-2.5">
              {achievements && achievements.length > 0 ? (
                achievements.map((ach: any) => (
                  <div 
                    key={ach.id} 
                    className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-100 flex flex-col items-center text-center cursor-help"
                    title={`${ach.name} - ${ach.description}`}
                  >
                    <TrophyIcon keyName={ach.key} />
                    <span className="text-[9px] text-indigo-700 font-semibold truncate w-full mt-1.5">{ach.name}</span>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-4 text-xs text-slate-500">Earn achievements by studying!</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Goal creation Modal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel p-6 rounded-2xl border border-slate-200 relative shadow-2xl">
            <button 
              onClick={() => setGoalModalOpen(false)}
              className="absolute right-4 top-4 p-1 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold font-outfit text-slate-900 mb-4 flex items-center space-x-2">
              <Target className="h-5 w-5 text-indigo-600" />
              <span>Configure Study Goal</span>
            </h3>

            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Goal Description</label>
                <input
                  type="text"
                  required
                  placeholder="Complete 15 hours of work"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Metric Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                  >
                    <option value="FOCUS_HOURS">Study Hours</option>
                    <option value="POMODOROS">Pomodoro Count</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Target Value</label>
                  <input
                    type="number"
                    min="1"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Target Date</label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={createGoalMutation.isPending}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-lg text-sm shadow-sm transition-all"
              >
                {createGoalMutation.isPending ? 'Creating...' : 'Create Goal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Icon helper for achievements
function TrophyIcon({ keyName }: { keyName: string }) {
  let colors = 'from-amber-400 to-yellow-600';
  if (keyName === 'FIRST_STUDY') colors = 'from-indigo-400 to-indigo-600';
  if (keyName === 'FOCUS_KING') colors = 'from-purple-400 to-purple-600';
  if (keyName === 'NIGHT_OWL') colors = 'from-pink-400 to-pink-600';

  return (
    <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${colors} flex items-center justify-center text-white shadow-sm`}>
      <Award className="h-4.5 w-4.5" />
    </div>
  );
}
