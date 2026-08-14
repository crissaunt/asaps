"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle, Calculator, Delete, ArrowRight, Sparkles } from "lucide-react";

export default function PaymentTypeScreen({ student, selectedFee, onConfirmPaymentType, onBack }) {
  const defaultFeeAmount = selectedFee ? selectedFee.default_amount : student.account_balance;
  const targetMaxAmount = Math.min(defaultFeeAmount, student.account_balance) || student.account_balance;

  const [mode, setMode] = useState("FULL"); // FULL or INSTALLMENT
  const [customAmount, setCustomAmount] = useState(targetMaxAmount.toString());

  const handleKeypadPress = (val) => {
    if (val === "CLEAR") {
      setCustomAmount("");
    } else if (val === "BACKSPACE") {
      setCustomAmount((prev) => prev.slice(0, -1));
    } else {
      if (val === "." && customAmount.includes(".")) return;
      setCustomAmount((prev) => prev + val);
    }
  };

  const handleProceed = () => {
    const finalAmt = mode === "FULL" ? targetMaxAmount : parseFloat(customAmount || "0");
    if (isNaN(finalAmt) || finalAmt <= 0) return;
    onConfirmPaymentType(finalAmt, mode);
  };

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
          Step 4 of 4
        </span>
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center text-center max-w-xl w-full my-auto">
        <h2 className="text-3xl font-black text-white mb-1">Select Payment Type</h2>
        <p className="text-cyan-400 font-semibold text-base mb-6">
          Paying for: <span className="underline">{selectedFee ? selectedFee.name : "Account Dues"}</span>
        </p>

        {/* Mode Selector Buttons */}
        <div className="grid grid-cols-2 gap-4 w-full mb-6">
          <button
            onClick={() => {
              setMode("FULL");
              setCustomAmount(targetMaxAmount.toString());
            }}
            className={`p-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${
              mode === "FULL"
                ? "bg-cyan-950/80 border-cyan-400 text-white shadow-xl shadow-cyan-500/20"
                : "bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700"
            }`}
          >
            <CheckCircle className={`w-8 h-8 ${mode === "FULL" ? "text-cyan-400" : "text-slate-600"}`} />
            <span className="font-extrabold text-xl">FULL PAYMENT</span>
            <span className="text-xs text-slate-300">
              Pay ₱{targetMaxAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
            </span>
          </button>

          <button
            onClick={() => setMode("INSTALLMENT")}
            className={`p-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${
              mode === "INSTALLMENT"
                ? "bg-amber-950/80 border-amber-400 text-white shadow-xl shadow-amber-500/20"
                : "bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700"
            }`}
          >
            <Calculator className={`w-8 h-8 ${mode === "INSTALLMENT" ? "text-amber-400" : "text-slate-600"}`} />
            <span className="font-extrabold text-xl">INSTALLMENT</span>
            <span className="text-xs text-slate-300">Partial payment amount</span>
          </button>
        </div>

        {/* Custom Amount Keypad for Installment Mode */}
        {mode === "INSTALLMENT" && (
          <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-5 mb-6">
            <div className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2 text-left">
              Type Amount to Pay:
            </div>
            <div className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-right text-3xl font-black text-amber-400 mb-4 font-mono">
              ₱{customAmount || "0"}
            </div>

            {/* On-Screen Touch Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeypadPress(num)}
                  className="p-4 bg-slate-800 hover:bg-slate-700 active:scale-95 rounded-xl font-black text-2xl text-white transition-all"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleKeypadPress("BACKSPACE")}
                className="p-4 bg-amber-950/80 hover:bg-amber-900 active:scale-95 rounded-xl font-bold text-lg text-amber-300 flex items-center justify-center transition-all"
              >
                <Delete className="w-6 h-6" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleKeypadPress("CLEAR")}
              className="w-full mt-2 py-2.5 bg-rose-950/80 hover:bg-rose-900 active:scale-95 rounded-xl font-bold text-xs text-rose-300 transition-all uppercase tracking-wider"
            >
              Clear Amount
            </button>
          </div>
        )}

        {/* Proceed to Insert Cash */}
        <button
          onClick={handleProceed}
          disabled={mode === "INSTALLMENT" && (!customAmount || parseFloat(customAmount) <= 0)}
          className="w-full py-5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 active:scale-98 text-white font-black text-xl tracking-wide shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-3 transition-all disabled:opacity-50"
        >
          <span>CONTINUE TO INSERT MONEY</span>
          <ArrowRight className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
}
