"use client";

import { UserCheck, ArrowRight, X, Wallet, Coins, Sparkles } from "lucide-react";

export default function StudentInfoScreen({ student, onProceed, onCancel }) {
  if (!student) return null;

  return (
    <div className="flex flex-col items-center justify-between min-h-screen p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center gap-2 text-slate-300 hover:text-white px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 active:scale-95 transition-all text-base font-bold"
        >
          <X className="w-5 h-5 text-rose-400" />
          <span>CANCEL</span>
        </button>
        <span className="text-cyan-400 text-sm font-semibold tracking-wider uppercase flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          Step 2 of 4
        </span>
      </div>

      {/* Main Student Card */}
      <div className="flex flex-col items-center justify-center text-center max-w-lg w-full my-auto">
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl shadow-cyan-950/50 backdrop-blur-md">
          {/* Welcome Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-6">
            <UserCheck className="w-4 h-4 text-cyan-400" />
            <span>Identity Verified</span>
          </div>

          {/* Student Avatar & Basic Info */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative mb-4">
              <img
                src={student.photo_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop"}
                alt={student.full_name}
                className="w-28 h-28 rounded-full object-cover border-4 border-cyan-500/60 shadow-xl shadow-cyan-500/20"
              />
              <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-white">
                ✓
              </div>
            </div>

            <h2 className="text-3xl font-black text-white tracking-tight mb-1">
              {student.full_name}
            </h2>
            <p className="text-cyan-400 font-bold text-lg mb-1">
              {student.grade} — {student.section}
            </p>
            <p className="text-slate-400 text-xs font-mono tracking-widest uppercase">
              LRN: {student.lrn}
            </p>
          </div>

          {/* Balance & Credits Breakdown */}
          <div className="w-full bg-slate-950/80 rounded-2xl p-5 border border-slate-800 space-y-4 mb-8 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-slate-300 font-semibold text-base">
                <Wallet className="w-5 h-5 text-amber-400" />
                <span>Account Balance</span>
              </div>
              <span className="text-2xl font-black text-amber-400">
                ₱{student.account_balance.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="h-px bg-slate-800" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-slate-300 font-semibold text-base">
                <Coins className="w-5 h-5 text-emerald-400" />
                <span>Available Credits</span>
              </div>
              <span className="text-xl font-bold text-emerald-400">
                ₱{student.credits.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <button
            onClick={onProceed}
            className="w-full py-5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 active:scale-98 text-white font-black text-xl tracking-wide shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-3 transition-all"
          >
            <span>PROCEED TO PAY</span>
            <ArrowRight className="w-7 h-7" />
          </button>
        </div>
      </div>
    </div>
  );
}
