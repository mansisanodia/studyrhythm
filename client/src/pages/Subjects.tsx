import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { BookOpen, Plus, Trash2, Calendar, FileText, User, Tag, ShieldCheck, X } from 'lucide-react';

export default function Subjects() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<any>(null);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [semester, setSemester] = useState('Fall 2026');
  const [credits, setCredits] = useState('3');
  const [teacher, setTeacher] = useState('');
  const [examDate, setExamDate] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [targetGrade, setTargetGrade] = useState('A');
  const [color, setColor] = useState('#6366F1');

  // Fetch Subjects
  const { data: subjects, isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => {
      const response = await axios.get('/api/subjects');
      return response.data;
    }
  });

  // Create/Update Subject Mutation
  const saveSubjectMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (editingSubject) {
        const response = await axios.put(`/api/subjects/${editingSubject.id}`, payload);
        return response.data;
      } else {
        const response = await axios.post('/api/subjects', payload);
        return response.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setModalOpen(false);
      resetForm();
    }
  });

  // Delete Subject Mutation
  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/subjects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    }
  });

  const resetForm = () => {
    setName('');
    setCode('');
    setSemester('Fall 2026');
    setCredits('3');
    setTeacher('');
    setExamDate('');
    setPriority('MEDIUM');
    setTargetGrade('A');
    setColor('#6366F1');
    setEditingSubject(null);
  };

  const handleEdit = (sub: any) => {
    setEditingSubject(sub);
    setName(sub.name);
    setCode(sub.code || '');
    setSemester(sub.semester || 'Fall 2026');
    setCredits(sub.credits.toString());
    setTeacher(sub.teacher || '');
    setExamDate(sub.examDate ? sub.examDate.split('T')[0] : '');
    setPriority(sub.priority);
    setTargetGrade(sub.targetGrade || 'A');
    setColor(sub.color);
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this subject and all its related study session logs?')) {
      deleteSubjectMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    saveSubjectMutation.mutate({
      name,
      code,
      semester,
      credits: parseInt(credits),
      teacher,
      examDate: examDate || null,
      priority,
      targetGrade,
      color
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-slate-900 tracking-wide">Subject Manager</h1>
          <p className="text-slate-500 text-sm mt-1">Configure credit weight, target grades, and review priorities.</p>
        </div>
        <button
          onClick={() => { resetForm(); setModalOpen(true); }}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-indigo-600">Loading subjects...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects && subjects.length > 0 ? (
            subjects.map((sub: any) => (
              <div 
                key={sub.id} 
                className="glass-panel p-6 rounded-2xl border border-slate-200 flex flex-col justify-between relative overflow-hidden"
              >
                {/* Visual Color bar on top card border */}
                <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: sub.color }} />

                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{sub.code || 'NO CODE'}</span>
                      <h3 className="text-xl font-bold font-outfit text-slate-800 mt-0.5">{sub.name}</h3>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      sub.priority === 'HIGH' 
                        ? 'bg-red-50 text-red-600 border border-red-100' 
                        : sub.priority === 'MEDIUM' 
                          ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                    }`}>
                      {sub.priority} Priority
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-y-3.5 gap-x-2 text-xs text-slate-500 mt-2">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-slate-400 shrink-0" />
                      <span className="truncate">{sub.teacher || 'No Professor'}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Tag className="h-4 w-4 text-slate-400 shrink-0" />
                      <span>{sub.credits} Credits ({sub.semester || 'N/A'})</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0" />
                      <span>Target: <span className="font-bold text-indigo-600">{sub.targetGrade || 'A'}</span></span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                      <span>{sub.examDate ? new Date(sub.examDate).toLocaleDateString() : 'No exam date'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end items-center space-x-2.5 mt-6 pt-4 border-t border-slate-200/60">
                  <button
                    onClick={() => handleEdit(sub)}
                    className="text-xs text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(sub.id)}
                    className="text-xs text-red-600 hover:text-red-500 flex items-center space-x-1 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-16 text-slate-500 bg-slate-100/50 border border-dashed border-slate-200 rounded-2xl">
              <BookOpen className="h-8 w-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-medium">No academic subjects configured.</p>
              <p className="text-xs text-slate-400 mt-1">Configure subjects using the 'Add Subject' button.</p>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-panel p-6 rounded-2xl border border-slate-200 relative shadow-2xl">
            <button 
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 p-1 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-xl font-bold font-outfit text-slate-900 mb-4">
              {editingSubject ? 'Edit Subject' : 'Add Subject Configuration'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Quantum Physics"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Subject Code</label>
                  <input
                    type="text"
                    placeholder="PHYS302"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Semester</label>
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Target Grade</label>
                  <select
                    value={targetGrade}
                    onChange={(e) => setTargetGrade(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                  >
                    <option value="A">A</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B">B</option>
                    <option value="B-">B-</option>
                    <option value="C+">C+</option>
                    <option value="C">C</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Professor</label>
                  <input
                    type="text"
                    placeholder="Prof. Marcus Vance"
                    value={teacher}
                    onChange={(e) => setTeacher(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Exam Date</label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-800 focus:outline-none"
                  >
                    <option value="HIGH">High Priority</option>
                    <option value="MEDIUM">Medium Priority</option>
                    <option value="LOW">Low Priority</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Color Tag</label>
                  <div className="flex items-center space-x-2.5 mt-1">
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="h-9 w-12 bg-white border border-slate-200 rounded-lg p-0.5 cursor-pointer"
                    />
                    <span className="text-xs text-slate-500 font-mono uppercase">{color}</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saveSubjectMutation.isPending}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-lg text-sm shadow-sm transition-all"
              >
                {saveSubjectMutation.isPending ? 'Saving...' : 'Save Subject'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
