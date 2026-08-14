"use client";

import { useState, useEffect } from "react";
import { CheckCircle, Printer, LogOut, Sparkles } from "lucide-react";

export default function ReceiptScreen({ paymentResult, onFinish }) {
  const [countdown, setCountdown] = useState(15);
  const [printing, setPrinting] = useState(true);

  useEffect(() => {
    // Print animation effect
    const printTimer = setTimeout(() => {
      setPrinting(false);
    }, 1500);

    // Auto log-out countdown timer
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          onFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearTimeout(printTimer);
      clearInterval(countdownInterval);
    };
  }, [onFinish]);

  if (!paymentResult) return null;

  return (
    <div className="flex flex-col items-center justify-between min-h-screen p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white select-none">
      {/* Header */}
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
          <CheckCircle className="w-5 h-5" />
          <span>PAYMENT SUCCESSFUL</span>
        </div>
        <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
          Auto Reset in {countdown}s
        </span>
      </div>

      {/* Main Thermal Receipt Container */}
      <div className="flex flex-col items-center justify-center max-w-sm w-full my-auto">
        {/* Animated Thermal Receipt Paper */}
        <div className="w-full thermal-receipt rounded-t-2xl p-6 text-slate-900 font-mono shadow-2xl relative animate-receipt mb-6">
          <div className="text-center border-b-2 border-dashed border-slate-400 pb-4 mb-4">
            <h3 className="font-extrabold text-xl tracking-tight text-slate-950">ASAPS OFFICIAL RECEIPT</h3>
            <p className="text-xs text-slate-600 font-sans mt-0.5">Automatic School Account Payment System</p>
            <p className="text-xs text-slate-500 font-bold mt-1">OR #: {paymentResult.receipt_number}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {new Date(paymentResult.created_at).toLocaleString("en-PH")}
            </p>
          </div>

          <div className="space-y-2 text-xs mb-4">
            <div className="flex justify-between">
              <span className="text-slate-500 uppercase">Student Name:</span>
              <span className="font-bold text-slate-900 text-right">{paymentResult.student_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 uppercase">Grade & Section:</span>
              <span className="font-bold text-slate-900 text-right">{paymentResult.grade_section}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 uppercase">LRN:</span>
              <span className="font-bold text-slate-900 text-right">{paymentResult.lrn}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 uppercase">Fee Paid:</span>
              <span className="font-bold text-slate-900 text-right">{paymentResult.fee_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 uppercase">Payment Mode:</span>
              <span className="font-bold text-slate-900 text-right">
                {paymentResult.payment_type} (#{paymentResult.installment_number})
              </span>
            </div>
          </div>

          <div className="border-t border-b border-slate-300 py-3 my-3 space-y-1 text-xs">
            <div className="flex justify-between font-extrabold text-sm">
              <span>AMOUNT PAID:</span>
              <span>₱{paymentResult.amount_paid.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
            </div>
            {paymentResult.excess_to_credits > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>EXCESS TO CREDITS:</span>
                <span>₱{paymentResult.excess_to_credits.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>

          <div className="space-y-1 text-xs font-bold pt-1">
            <div className="flex justify-between text-slate-700">
              <span>PREVIOUS BALANCE:</span>
              <span>₱{paymentResult.previous_balance.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-slate-950 font-black text-sm">
              <span>NEW REMAINING BALANCE:</span>
              <span>₱{paymentResult.new_balance.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-emerald-800">
              <span>TOTAL CREDITS BALANCE:</span>
              <span>₱{paymentResult.new_credits.toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="text-center pt-5 mt-4 border-t-2 border-dashed border-slate-400 text-[10px] text-slate-500 uppercase tracking-widest">
            *** THANK YOU FOR USING ASAPS ***
          </div>
        </div>

        {/* Thermal Printer Output Status */}
        <div className="w-full flex items-center justify-center gap-2 text-slate-400 text-xs mb-6 font-semibold">
          <Printer className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span>{printing ? "Printing Official Receipt..." : "Receipt Issued Successfully"}</span>
        </div>

        {/* LOG OUT / FINISH Button */}
        <button
          onClick={onFinish}
          className="w-full py-5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 active:scale-98 text-white font-black text-xl tracking-wide shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-3 transition-all"
        >
          <LogOut className="w-6 h-6" />
          <span>LOG OUT & FINISH</span>
        </button>
      </div>
    </div>
  );
}
