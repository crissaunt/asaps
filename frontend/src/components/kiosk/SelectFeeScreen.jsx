"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, CheckCircle2, FileText, Loader2, Sparkles } from "lucide-react";
import { getFeeTypes } from "@/lib/api";

export default function SelectFeeScreen({ onSelectFee, onBack }) {
  const [feeTypes, setFeeTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFees() {
      try {
        const data = await getFeeTypes();
        setFeeTypes(data);
      } catch (err) {
        console.error("Failed to load fee types:", err);
      } finally {
        setLoading(false);
      }
    }
    loadFees();
  }, []);

  return (
    <div className="flex flex-col items-center justify-between min-h-screen p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-300 hover:text-white px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 active:scale-95 transition-all text-base font-bold"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>BACK</span>
        </button>
        <span className="text-cyan-400 text-sm font-semibold tracking-wider uppercase flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          Step 3 of 4
        </span>
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center text-center max-w-xl w-full my-auto">
        <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-2">
          Select Fee to Pay
        </h2>
        <p className="text-slate-300 text-base mb-6">
          Tap the school fee category you would like to settle
        </p>

        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3 text-cyan-400">
            <Loader2 className="w-12 h-12 animate-spin" />
            <span className="font-bold text-lg">Loading Fee Types...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-h-[60vh] overflow-y-auto pr-1">
            {/* General Balance Fee Option */}
            <button
              onClick={() => onSelectFee(null)}
              className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 hover:from-cyan-950 hover:to-slate-800 border-2 border-cyan-500/60 hover:border-cyan-400 text-left flex items-center justify-between group transition-all active:scale-98 shadow-lg shadow-cyan-950/30"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xl group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg text-white group-hover:text-cyan-300">
                    General Account Dues
                  </h3>
                  <p className="text-xs text-slate-400">Overall account balance payment</p>
                </div>
              </div>
              <CheckCircle2 className="w-6 h-6 text-cyan-400 opacity-80 group-hover:opacity-100" />
            </button>

            {/* Specific Fee Types */}
            {feeTypes.map((fee) => (
              <button
                key={fee.id}
                onClick={() => onSelectFee(fee)}
                className="p-5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500 text-left flex items-center justify-between group transition-all active:scale-98 shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 text-emerald-400 flex items-center justify-center font-bold text-xl group-hover:scale-110 transition-transform">
                    ₱
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg text-white group-hover:text-cyan-300">
                      {fee.name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {fee.description || `Standard amount: ₱${fee.default_amount}`}
                    </p>
                  </div>
                </div>
                <span className="font-black text-amber-400 text-lg">
                  ₱{fee.default_amount}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
