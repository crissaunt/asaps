"use client";

import { useState } from "react";
import { ArrowLeft, Banknote, AlertTriangle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { validateBill } from "@/lib/api";

const BILL_DENOMINATIONS = [20, 50, 100, 200, 500, 1000];

export default function InsertCashScreen({ student, selectedFee, targetAmount, onPaymentComplete, onCancel }) {
  const [totalInserted, setTotalInserted] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusAlert, setStatusAlert] = useState(null);

  const remainingNeeded = Math.max(0, targetAmount - totalInserted);

  const handleInsertBill = async (amount, isGenuine = true) => {
    setLoading(true);
    setStatusAlert(null);

    try {
      // 1. Call Backend Bill Acceptor Validation
      const result = await validateBill(amount, isGenuine);

      if (!result.accepted) {
        setStatusAlert({
          type: "error",
          message: result.message || "Not Genuine – Please Retry",
        });
        setLoading(false);
        return;
      }

      // 2. Add Accepted Bill to Inserted Total
      const newTotal = totalInserted + amount;
      setTotalInserted(newTotal);

      setStatusAlert({
        type: "success",
        message: `Accepted ₱${amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Genuine Bill!`,
      });

      // 3. If inserted money meets or exceeds target amount, process payment!
      if (newTotal >= targetAmount) {
        setLoading(true);
        await onPaymentComplete(newTotal);
      }
    } catch (err) {
      setStatusAlert({
        type: "error",
        message: err.message || "Bill Acceptor error. Please retry.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-between min-h-screen p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white select-none">
      {/* Header */}
      <div className="w-full flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center gap-2 text-slate-300 hover:text-white px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 active:scale-95 transition-all text-base font-bold"
        >
          <ArrowLeft className="w-5 h-5 text-rose-400" />
          <span>CANCEL PAYMENT</span>
        </button>
        <span className="text-emerald-400 text-sm font-semibold tracking-wider uppercase flex items-center gap-1.5 animate-pulse">
          <Sparkles className="w-4 h-4" />
          Bill Acceptor Active
        </span>
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center text-center max-w-xl w-full my-auto">
        <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-1">
          Insert Money
        </h2>
        <p className="text-slate-300 text-base mb-6">
          Insert Philippine Peso bills into the Bill Acceptor below
        </p>

        {/* Tally Card */}
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-6 mb-6 shadow-2xl shadow-cyan-950/50 backdrop-blur-md">
          <div className="grid grid-cols-3 gap-3 text-center mb-4">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <div className="text-xs text-slate-400 font-bold uppercase mb-1">Amount Due</div>
              <div className="text-2xl font-black text-cyan-400">
                ₱{targetAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <div className="text-xs text-slate-400 font-bold uppercase mb-1">Inserted</div>
              <div className="text-2xl font-black text-emerald-400">
                ₱{totalInserted.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <div className="text-xs text-slate-400 font-bold uppercase mb-1">Remaining</div>
              <div className="text-2xl font-black text-amber-400">
                ₱{remainingNeeded.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Visual Hardware Bill Acceptor Slot Animation */}
          <div className="relative w-full h-24 rounded-2xl bg-slate-950 border-2 border-emerald-500/80 flex items-center justify-center overflow-hidden animate-pulse-glow mb-4">
            <div className="absolute inset-x-8 h-3 bg-emerald-500/30 rounded-full blur-sm" />
            <div className="flex items-center gap-3 text-emerald-400 font-extrabold text-lg">
              <Banknote className="w-8 h-8 animate-bounce" />
              <span>PLEASE INSERT BILLS HERE</span>
            </div>
          </div>

          {/* Status Notification */}
          {statusAlert && (
            <div
              className={`p-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold text-center ${
                statusAlert.type === "error"
                  ? "bg-rose-950/90 text-rose-300 border border-rose-500/60 animate-bounce"
                  : "bg-emerald-950/90 text-emerald-300 border border-emerald-500/60"
              }`}
            >
              {statusAlert.type === "error" ? (
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              )}
              <span>{statusAlert.message}</span>
            </div>
          )}
        </div>

        {/* Cash Denomination Simulation Buttons for Touchscreen Kiosk Testing */}
        <div className="w-full bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3 text-left">
            Bill Acceptor Simulation Controls:
          </div>

          <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-3">
            {BILL_DENOMINATIONS.map((bill) => (
              <button
                key={bill}
                onClick={() => handleInsertBill(bill, true)}
                disabled={loading}
                className="py-3 px-2 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 active:scale-95 text-white font-black text-lg tracking-wider shadow-lg transition-all disabled:opacity-50"
              >
                +₱{bill}
              </button>
            ))}
          </div>

          {/* Counterfeit Rejection Test Button */}
          <button
            onClick={() => handleInsertBill(500, false)}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-bold text-xs active:scale-98 transition-all flex items-center justify-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>Simulate Counterfeit Bill Insertion (Triggers Rejection Alert)</span>
          </button>
        </div>

        {loading && (
          <div className="mt-4 flex items-center gap-2 text-cyan-400 font-bold">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Processing Bill Acceptance & Database Update...</span>
          </div>
        )}
      </div>
    </div>
  );
}
