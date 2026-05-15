import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IndianRupee, Calendar, CheckCircle2, Clock, X, AlertCircle, CreditCard, Loader2, Download, Receipt } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const Fees = () => {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);

  // Helper for authentication
  const getAuthHeaders = () => {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchFees = async () => {
    try {
      setLoading(true);
      const response = await axios.get("/api/fees/my-fees", { headers: getAuthHeaders() });
      setFees(response.data);
    } catch (err) {
      console.error(err);
      toast.error("FAILED TO LOAD FEE DATA");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handlePayment = async (fee) => {
    try {
      console.log("FRONTEND DEBUG: handlePayment called for fee:", fee._id);
      alert("CONTACTING SERVER... PLEASE WAIT");
      setProcessing(true);
      
      // Step 1: Create Razorpay order from backend (Using absolute URL for debugging)
      const orderRes = await axios.post("http://localhost:3000/api/fees/razorpay/create-order", {
        feeId: fee._id
      }, { headers: getAuthHeaders() });

      const { orderId, amount, currency, key } = orderRes.data;

      // Step 2: Open Razorpay checkout
      const options = {
        key: key,
        amount: amount,
        currency: currency,
        order_id: orderId,
        name: "Smart Campus",
        description: fee.title,
        prefill: {
          email: sessionStorage.getItem('userInfo') 
            ? JSON.parse(sessionStorage.getItem('userInfo')).email 
            : ''
        },
        handler: async (response) => {
          try {
            // Step 3: Verify payment on backend
            const verifyRes = await axios.post("/api/fees/razorpay/verify-payment", {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              feeId: fee._id
            }, { headers: getAuthHeaders() });

            toast.success("PAYMENT SUCCESSFUL! THANK YOU", {
              duration: 5000,
              style: { background: '#0f172a', color: '#22d3ee', border: '1px solid #22d3ee' }
            });

            setSelectedFee(null);
            fetchFees(); // Refresh fees list
          } catch (err) {
            toast.error("PAYMENT VERIFICATION FAILED");
            console.error(err);
          }
        },
        modal: {
          ondismiss: () => {
            toast.error("PAYMENT CANCELLED");
          }
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.msg || "PAYMENT INITIATION FAILED");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadReceipt = (fee) => {
    // Basic receipt generation using a new window and print
    const receiptWindow = window.open('', '_blank');
    const userInfo = JSON.parse(sessionStorage.getItem('userInfo') || '{}');
    
    receiptWindow.document.write(`
      <html>
        <head>
          <title>Fee Receipt - ${fee.title}</title>
          <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
          <style>
            @media print { .no-print { display: none; } }
            body { background: #f8fafc; font-family: 'Inter', sans-serif; }
          </style>
        </head>
        <body class="p-10 flex flex-col items-center">
          <div class="max-w-2xl w-full bg-white shadow-2xl rounded-3xl overflow-hidden border border-slate-100">
            <div class="bg-blue-600 p-10 text-white flex justify-between items-center">
              <div>
                <h1 class="text-3xl font-black tracking-tight">SMART CAMPUS</h1>
                <p class="text-blue-100 text-xs font-bold uppercase tracking-widest mt-1">Fee Payment Receipt</p>
              </div>
              <div class="text-right">
                <p class="text-xs font-black uppercase opacity-60">Receipt Date</p>
                <p class="font-bold">${new Date().toLocaleDateString()}</p>
              </div>
            </div>
            
            <div class="p-10 space-y-10">
              <div class="flex justify-between">
                <div>
                  <h2 class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Student Details</h2>
                  <p class="text-lg font-bold text-slate-900">${userInfo.name || 'N/A'}</p>
                  <p class="text-sm font-medium text-slate-500">${userInfo.universityId || 'N/A'}</p>
                  <p class="text-sm font-medium text-slate-500">${userInfo.email || 'N/A'}</p>
                </div>
                <div class="text-right">
                  <h2 class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Transaction ID</h2>
                  <p class="text-sm font-mono font-bold text-blue-600">${fee.paymentId || 'PAY_' + Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
                </div>
              </div>

              <div class="border-y border-slate-100 py-8">
                <table class="w-full">
                  <thead>
                    <tr class="text-[10px] font-black text-slate-400 uppercase tracking-widest text-left">
                      <th class="pb-4">Description</th>
                      <th class="pb-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="text-slate-900 font-bold">${fee.title}</td>
                      <td class="text-slate-900 font-black text-right text-xl">₹${fee.amount}</td>
                    </tr>
                    <tr>
                      <td class="text-slate-500 text-xs py-2">${fee.feeType?.toUpperCase() || 'GENERAL FEE'}</td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="flex justify-between items-center bg-slate-50 p-6 rounded-2xl">
                <div>
                  <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Status</p>
                  <p class="text-emerald-500 font-black text-sm uppercase tracking-widest mt-1">✔ SUCCESSFUL</p>
                </div>
                <div class="text-right">
                  <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Paid</p>
                  <p class="text-2xl font-black text-slate-900">₹${fee.amount}</p>
                </div>
              </div>

              <div class="text-center space-y-4">
                <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest">This is a computer generated receipt. No signature required.</p>
                <div class="flex justify-center gap-4 no-print">
                  <button onclick="window.print()" class="bg-blue-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-500 transition-all">Print Receipt</button>
                  <button onclick="window.close()" class="bg-slate-100 text-slate-500 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all">Close</button>
                </div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `);
    receiptWindow.document.close();
  };

  if (loading) {
    return (
      <div className="p-20 text-center font-black text-slate-500 animate-pulse tracking-widest">
        SYNCHRONIZING FINANCIAL DATA...
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            💳 Fee Management Portal
          </h2>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest mt-1">
            Track and pay your academic dues using Razorpay
          </p>
        </div>
      </div>

      {/* Fees Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {fees.map((fee) => {
          const isPaid = fee.paymentStatus === 'paid';
          const isPending = fee.paymentStatus === 'pending';

          return (
            <motion.div 
              key={fee._id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-[#0f172a]/60 p-8 rounded-[2.5rem] border ${
                isPaid ? 'border-emerald-500/20' : 'border-white/5'
              } shadow-2xl relative overflow-hidden group`}
            >
              {/* Paid Badge */}
              {isPaid && (
                <div className="absolute top-0 right-0 p-4">
                  <CheckCircle2 size={28} className="text-emerald-500 animate-pulse" />
                </div>
              )}

              {/* Fee Details */}
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] font-black text-cyan-500 uppercase tracking-[0.2em]">
                    {fee.feeType?.toUpperCase() || 'FEE'}
                  </span>
                  <h3 className="text-xl font-bold text-white mt-2 leading-tight">
                    {fee.title}
                  </h3>
                </div>

                {fee.description && (
                  <p className="text-xs text-slate-400">
                    {fee.description}
                  </p>
                )}

                {/* Amount */}
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-white">₹{fee.amount}</span>
                  <span className="text-[10px] text-slate-500 font-bold">AMOUNT DUE</span>
                </div>

                {/* Due Date */}
                <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold">
                  <Calendar size={14} className="text-rose-500" />
                  DUE: {new Date(fee.dueDate).toLocaleDateString()}
                </div>

                {/* Status Button */}
                {isPaid ? (
                  <div className="flex gap-2">
                    <div className="flex-1 py-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center gap-2 text-emerald-500 font-black text-[10px] uppercase tracking-widest">
                        <CheckCircle2 size={16} /> PAID
                    </div>
                    <button 
                      onClick={() => handleDownloadReceipt(fee)}
                      className="p-4 bg-white/5 border border-white/10 text-white rounded-2xl hover:bg-white/10 transition-all"
                      title="Download Receipt"
                    >
                      <Download size={16} />
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => handlePayment(fee)}
                    disabled={processing}
                    className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {processing ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
                    {processing ? "PROCESSING..." : "PAY NOW VIA RAZORPAY"}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}

        {/* Empty State */}
        {fees.length === 0 && (
          <div className="col-span-full bg-slate-900/50 p-20 rounded-[2.5rem] border border-dashed border-white/10 text-center">
            <AlertCircle size={40} className="mx-auto text-slate-700 mb-4" />
            <p className="text-slate-500 font-black text-xs uppercase tracking-widest italic opacity-40">
              No pending fee requirements found
            </p>
          </div>
        )}
      </div>

      {/* Razorpay Payment Modal Info */}
      <AnimatePresence>
        {selectedFee && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0f172a] border border-white/10 w-full max-w-lg rounded-[2.5rem] p-10 shadow-2xl relative"
            >
              <button 
                onClick={() => setSelectedFee(null)}
                className="absolute top-10 right-10 text-slate-500 hover:text-white transition-all"
              >
                <X size={24} />
              </button>

              <div className="space-y-8">
                <div>
                  <h3 className="text-2xl font-black text-white leading-tight">
                    Pay {selectedFee.title}
                  </h3>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-3 flex items-center gap-2">
                    <IndianRupee size={14} className="text-cyan-500" />
                    Amount: ₹{selectedFee.amount}
                  </p>
                </div>

                <div className="bg-cyan-500/5 border border-cyan-500/20 p-5 rounded-2xl flex items-start gap-4">
                  <AlertCircle className="text-cyan-500 shrink-0" size={20} />
                  <p className="text-[11px] text-slate-300 font-medium leading-relaxed">
                    Click below to proceed to Razorpay payment gateway. You can pay using UPI, cards, wallets, and net banking.
                  </p>
                </div>

                <button 
                  onClick={() => handlePayment(selectedFee)}
                  disabled={processing}
                  className="w-full py-5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-black text-xs uppercase tracking-[0.3em] rounded-2xl transition-all shadow-xl shadow-cyan-500/40 disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {processing ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      PROCESSING...
                    </>
                  ) : (
                    <>
                      <CreditCard size={18} />
                      PAY WITH RAZORPAY
                    </>
                  )}
                </button>

                <p className="text-[10px] text-slate-500 text-center font-bold uppercase tracking-widest">
                  🔒 Secure Payment Powered by Razorpay
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Load Razorpay Script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js" />
    </div>
  );
};

export default Fees;

