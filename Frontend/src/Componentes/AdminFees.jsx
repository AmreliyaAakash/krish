import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  IndianRupee, 
  Calendar, 
  Send, 
  CheckCircle, 
  Clock, 
  Eye, 
  Trash2, 
  X, 
  Users, 
  TrendingUp, 
  AlertCircle, 
  Plus,
  Loader2,
  ChevronRight,
  Filter,
  Search
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const AdminFees = () => {
  const navigate = useNavigate();
  
  // Helper for authentication
  const getAuthHeaders = () => {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const [fees, setFees] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingStatus, setFetchingStatus] = useState(false);
  const [formData, setFormData] = useState({ title: '', amount: '', dueDate: '', description: '', feeType: 'tuition' });
  const [selectedFeeForStatus, setSelectedFeeForStatus] = useState(null);
  const [studentStatusList, setStudentStatusList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Setup axios interceptor for token
  // Global interceptor is now in main.jsx

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      console.log("DEBUG: fetchAllData called. Token found:", token ? `${token.substring(0, 20)}...` : "NONE");
      if (!token) {
        console.warn("DEBUG: No token found in storage!");
      }
      const [feesRes, statsRes] = await Promise.all([
        axios.get("/api/fees/admin/all-fees", { headers: getAuthHeaders() }),
        axios.get("/api/fees/admin/stats", { headers: getAuthHeaders() })
      ]);
      setFees(feesRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
      toast.error("FAILED TO FETCH DATA");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    if (!token) {
      toast.error("PLEASE LOGIN AS ADMIN TO ACCESS THIS PAGE");
      navigate('/login');
    }
    fetchAllData();
  }, []);

  const handleCreateFee = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.amount || !formData.dueDate) {
        toast.error("PLEASE FILL ALL REQUIRED FIELDS");
        return;
    }
    try {
      setLoading(true);
      console.log("DEBUG: Sending request to /api/fees/create with headers:", getAuthHeaders());
      const res = await axios.post("/api/fees/create", formData, { headers: getAuthHeaders() });
      console.log("DEBUG: Response received:", res.data);
      toast.success("FEE STRUCTURE PUBLISHED SUCCESSFULLY");
      setFormData({ title: '', amount: '', dueDate: '', description: '', feeType: 'tuition' });
      fetchAllData();
    } catch (err) {
      console.error("DEPLOY ERROR:", err);
      toast.error(err.response?.data?.msg || err.message || "FAILED TO CREATE FEE");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFee = async (id) => {
    if (!window.confirm("ARE YOU SURE YOU WANT TO DELETE THIS FEE STRUCTURE?")) return;
    try {
      await axios.delete(`/api/fees/admin/delete/${id}`);
      toast.success("FEE STRUCTURE REMOVED");
      fetchAllData();
    } catch (err) {
      toast.error("FAILED TO DELETE FEE");
    }
  };

  const fetchStudentStatus = async (fee) => {
    try {
      setFetchingStatus(true);
      setSelectedFeeForStatus(fee);
      const res = await axios.get(`/api/fees/admin/fee-status/${fee._id}`, { headers: getAuthHeaders() });
      setStudentStatusList(res.data);
    } catch (err) {
      toast.error("FAILED TO FETCH STUDENT STATUS");
      setSelectedFeeForStatus(null);
    } finally {
      setFetchingStatus(false);
    }
  };

  const filteredStudents = studentStatusList.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.universityId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20 px-4">
      {/* Header & Stats */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter flex items-center gap-4">
            <span className="p-3 bg-blue-500 rounded-2xl shadow-xl shadow-blue-500/20">
                <IndianRupee size={32} />
            </span>
            Financial Administration
          </h2>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mt-3 ml-1">
            Global Revenue Tracking & Fee Orchestration
          </p>
        </div>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full lg:w-auto">
            <div className="bg-[#0f172a] border border-white/5 p-4 rounded-2xl">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Collected</p>
                <p className="text-xl font-bold text-emerald-400 mt-1">₹{stats.totalAmountCollected.toLocaleString()}</p>
            </div>
            <div className="bg-[#0f172a] border border-white/5 p-4 rounded-2xl">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Paid Records</p>
                <p className="text-xl font-bold text-blue-400 mt-1">{stats.paidPayments}</p>
            </div>
            <div className="bg-[#0f172a] border border-white/5 p-4 rounded-2xl">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Fees</p>
                <p className="text-xl font-bold text-white mt-1">{stats.totalFees}</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Create Fee Form */}
        <div className="lg:col-span-1">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-[#0f172a]/80 p-8 rounded-[2.5rem] border border-white/5 shadow-2xl sticky top-10"
          >
            <h3 className="text-lg font-black text-white mb-8 flex items-center gap-3">
              <Plus size={20} className="text-blue-500" /> PUBLISH NEW FEE
            </h3>
            
            <form onSubmit={handleCreateFee} className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Structure Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Semester 4 Tuition Fee" 
                  className="w-full bg-slate-900 border border-white/5 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500 transition-all placeholder:text-slate-700"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Amount (INR)</label>
                  <input 
                    type="number" 
                    placeholder="5000" 
                    className="w-full bg-slate-900 border border-white/5 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500 transition-all"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Category</label>
                  <select 
                    className="w-full bg-slate-900 border border-white/5 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500 transition-all appearance-none cursor-pointer"
                    value={formData.feeType}
                    onChange={(e) => setFormData({...formData, feeType: e.target.value})}
                  >
                    <option value="tuition">Tuition</option>
                    <option value="exam">Exam</option>
                    <option value="hostel">Hostel</option>
                    <option value="library">Library</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Due Date</label>
                <input 
                  type="date" 
                  className="w-full bg-slate-900 border border-white/5 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500 transition-all"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 mb-2 block">Description</label>
                <textarea 
                  placeholder="Additional details for students..." 
                  className="w-full bg-slate-900 border border-white/5 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-blue-500 transition-all h-32 resize-none"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <button 
                disabled={loading}
                className="w-full py-5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black text-xs uppercase tracking-[0.3em] rounded-2xl transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                {loading ? "PROCESSING..." : "DEPLOY STRUCTURE"}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Fees List */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-sm font-black text-slate-500 uppercase tracking-[0.4em] ml-2 flex items-center gap-3">
            <TrendingUp size={16} /> Active Fee Registries
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {fees.map((fee) => (
              <motion.div 
                key={fee._id}
                layout
                className="bg-[#0f172a] p-8 rounded-[2rem] border border-white/5 hover:border-blue-500/30 transition-all shadow-xl group"
              >
                <div className="flex justify-between items-start mb-6">
                  <span className="px-3 py-1 bg-blue-500/10 text-blue-500 text-[9px] font-black uppercase tracking-widest rounded-lg border border-blue-500/20">
                    {fee.feeType}
                  </span>
                  <button 
                    onClick={() => handleDeleteFee(fee._id)}
                    className="p-2 text-slate-700 hover:text-rose-500 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                <h4 className="text-xl font-bold text-white mb-2">{fee.title}</h4>
                <p className="text-slate-500 text-xs line-clamp-2 mb-6 h-8">{fee.description || 'No description provided.'}</p>

                <div className="flex items-center justify-between py-6 border-y border-white/5 mb-6">
                  <div>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Amount</p>
                    <p className="text-2xl font-black text-white">₹{fee.amount}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Deadline</p>
                    <p className="text-xs font-bold text-rose-500 flex items-center gap-2">
                        <Calendar size={14} /> {new Date(fee.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <button 
                  onClick={() => fetchStudentStatus(fee)}
                  className="w-full py-4 bg-slate-900 border border-white/5 hover:bg-blue-500/10 hover:border-blue-500/20 text-slate-400 hover:text-blue-400 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 group"
                >
                  <Users size={16} /> VIEW PAYMENT STATUS <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            ))}

            {fees.length === 0 && !loading && (
              <div className="col-span-full py-20 bg-slate-900/50 rounded-[2.5rem] border border-dashed border-white/10 flex flex-col items-center justify-center text-slate-500 gap-4">
                <AlertCircle size={48} className="opacity-20" />
                <p className="font-black text-xs uppercase tracking-widest opacity-40 italic">No published fee structures found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Student Status Modal */}
      <AnimatePresence>
        {selectedFeeForStatus && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-[#0f172a] border border-white/10 w-full max-w-5xl h-[85vh] rounded-[3rem] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-10 border-b border-white/5 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                    <Users className="text-blue-500" /> {selectedFeeForStatus.title} Status
                  </h3>
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-2">
                    Monitoring {studentStatusList.length} total students
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedFeeForStatus(null)}
                  className="p-4 bg-slate-900 rounded-full text-slate-500 hover:text-white transition-all shadow-xl"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-hidden flex flex-col p-10 pt-6">
                <div className="flex gap-4 mb-8">
                  <div className="flex-1 relative group">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-blue-500 transition-colors" size={18} />
                    <input 
                      type="text" 
                      placeholder="Search students by name or university ID..." 
                      className="w-full bg-slate-900/50 border border-white/5 rounded-2xl py-5 pl-14 pr-6 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-700"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button className="px-8 bg-slate-900 border border-white/5 rounded-2xl text-slate-500 flex items-center gap-3 hover:text-white transition-all">
                    <Filter size={18} /> <span className="text-[10px] font-black uppercase tracking-widest">Filter</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
                  {fetchingStatus ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-4 animate-pulse">
                        <Loader2 size={40} className="animate-spin text-blue-500" />
                        <p className="font-black text-xs uppercase tracking-widest">Retrieving Student Ledger...</p>
                    </div>
                  ) : (
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-white/5">
                          <th className="pb-6 px-4">Student Information</th>
                          <th className="pb-6 px-4">University ID</th>
                          <th className="pb-6 px-4 text-center">Status</th>
                          <th className="pb-6 px-4 text-right">Payment Date</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {filteredStudents.map((student) => (
                          <tr key={student.studentId} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-all">
                            <td className="py-6 px-4">
                              <div className="flex flex-col">
                                <span className="text-white font-bold">{student.name}</span>
                                <span className="text-[11px] text-slate-500 font-medium">{student.email}</span>
                              </div>
                            </td>
                            <td className="py-6 px-4 font-mono text-xs text-blue-400 font-bold">
                              {student.universityId}
                            </td>
                            <td className="py-6 px-4">
                              <div className="flex justify-center">
                                {student.status === 'paid' ? (
                                  <span className="px-4 py-1.5 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                                    <CheckCircle size={12} /> PAID
                                  </span>
                                ) : (
                                  <span className="px-4 py-1.5 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                                    <Clock size={12} /> UNPAID
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-6 px-4 text-right text-slate-500 font-bold text-xs">
                              {student.paidAt ? new Date(student.paidAt).toLocaleString() : '—'}
                            </td>
                          </tr>
                        ))}

                        {filteredStudents.length === 0 && (
                            <tr>
                                <td colSpan="4" className="py-20 text-center text-slate-700 font-black text-[10px] uppercase tracking-[0.5em] italic">
                                    No students match your current filter criteria
                                </td>
                            </tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminFees;
