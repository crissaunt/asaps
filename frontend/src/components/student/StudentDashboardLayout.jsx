"use client";

import { useState, useEffect, useRef } from "react";
import {
  HelpCircle,
  X,
  CreditCard,
  Banknote,
  Receipt,
  History,
  CheckCircle2,
  Sparkles,
  LogOut,
  AlertCircle,
  Clock,
} from "lucide-react";
import TransactionView from "./TransactionView";
import HistoryView from "./HistoryView";
import ProfileView from "./ProfileView";

const NAV = ["Transaction", "History", "Profile"];
const INACTIVITY_TIMEOUT_SECONDS = 30;

export default function StudentDashboardLayout({ student, fees, history, onLogout, onPaymentDone }) {
  const [active, setActive] = useState("Transaction");
  const [showTutorial, setShowTutorial] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(INACTIVITY_TIMEOUT_SECONDS);

  const timerRef = useRef(null);
  const secondsRef = useRef(INACTIVITY_TIMEOUT_SECONDS);

  // Check if first-time login
  useEffect(() => {
    const isFirstTime = sessionStorage.getItem("show_tutorial");
    if (isFirstTime === "true") {
      setShowTutorial(true);
      sessionStorage.removeItem("show_tutorial");
    }
  }, []);

  // Inactivity 30-second auto-logout timer
  useEffect(() => {
    const resetInactivityTimer = () => {
      secondsRef.current = INACTIVITY_TIMEOUT_SECONDS;
      setSecondsRemaining(INACTIVITY_TIMEOUT_SECONDS);
    };

    // Listen to user touch, clicks, and keys
    const events = ["mousedown", "mousemove", "touchstart", "touchend", "keydown", "click", "scroll"];
    events.forEach((event) => {
      window.addEventListener(event, resetInactivityTimer, { passive: true });
    });

    // 1-second countdown interval
    timerRef.current = setInterval(() => {
      secondsRef.current -= 1;
      setSecondsRemaining(secondsRef.current);

      if (secondsRef.current <= 0) {
        clearInterval(timerRef.current);
        onLogout();
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      events.forEach((event) => {
        window.removeEventListener(event, resetInactivityTimer);
      });
    };
  }, [onLogout]);

  return (
    <div
      className="h-screen max-h-screen overflow-hidden flex flex-col select-none relative"
      style={{ background: "#e8e0d0", fontFamily: "'Inter', 'Segoe UI', sans-serif" }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-2.5 bg-transparent shrink-0">
        {/* Avatar circle top-left */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/60 shadow shrink-0">
            {student?.photo_url ? (
              <img src={student.photo_url} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-yellow-200 flex items-center justify-center text-gray-700 font-bold text-xs">
                {student?.first_name?.[0]}{student?.last_name?.[0]}
              </div>
            )}
          </div>
          <div>
            <p className="text-xs font-black text-gray-800 leading-tight">{student?.full_name}</p>
            <p className="text-[10px] text-gray-500 font-medium">
              {student?.grade} - {student?.section}
            </p>
          </div>
        </div>

        {/* Center / Right status badges */}
        <div className="flex items-center gap-2">
          {/* Auto-logout countdown indicator when <= 15 seconds */}
          {secondsRemaining <= 15 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 border border-amber-300 text-amber-900 animate-pulse shadow-sm">
              <Clock className="w-3.5 h-3.5 text-amber-700" />
              <span>Auto-logout in {secondsRemaining}s</span>
            </div>
          )}

          {/* Guide button */}
          <button
            onClick={() => setShowTutorial(true)}
            className="flex items-center gap-1 px-3 py-1 rounded-lg font-bold text-xs bg-amber-200 hover:bg-amber-300 text-amber-900 border border-amber-400/80 shadow-sm transition-all active:scale-95"
            title="Open Kiosk Guide"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>How to Use</span>
          </button>

          {/* Credits badge */}
          <div
            className="px-3.5 py-1 rounded-lg font-bold text-xs md:text-sm text-gray-900 shadow-sm"
            style={{ background: "#fff", border: "1.5px solid #bbb" }}
          >
            <span className="text-gray-500 font-medium">Credits:&nbsp;&nbsp;</span>
            <span className="font-black text-emerald-600">
              ₱{(student?.credits ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Main body */}
      <div className="flex flex-1 gap-3 px-3 pb-3 overflow-hidden">
        {/* Sidebar */}
        <aside
          className="w-44 shrink-0 rounded-2xl p-3 flex flex-col justify-between shadow-md h-full"
          style={{ background: "#faf6ed", border: "1px solid #e0d8c0" }}
        >
          <div className="flex flex-col gap-2">
            {/* Profile photo */}
            <div
              className="w-20 h-20 mx-auto rounded-xl overflow-hidden border-2 mb-0.5 shadow shrink-0"
              style={{ borderColor: "#d8d0b8" }}
            >
              {student?.photo_url ? (
                <img src={student.photo_url} alt={student.full_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-yellow-100 flex items-center justify-center text-gray-500 font-black text-xl">
                  {student?.first_name?.[0]}
                </div>
              )}
            </div>

            {/* Nav */}
            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest px-1">Menu</p>
            {NAV.map((item) => (
              <button
                key={item}
                onClick={() => setActive(item)}
                className="w-full text-left px-3.5 py-2 rounded-xl font-bold text-xs transition-all active:scale-95"
                style={
                  active === item
                    ? { background: "#f5d020", color: "#1a1a1a", fontWeight: 800 }
                    : { background: "#f0ead8", color: "#555", border: "1px solid #e0d8c0" }
                }
              >
                {item}
              </button>
            ))}
          </div>

          {/* Logout Button (Triggers Confirmation Modal) */}
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="w-full py-2.5 rounded-xl font-bold text-xs text-white transition-all active:scale-95 mt-2 shadow-sm flex items-center justify-center gap-1.5"
            style={{ background: "#f06070" }}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </aside>

        {/* Main content */}
        <main className="flex-1 rounded-2xl overflow-hidden shadow-md" style={{ background: "#faf6ed", border: "1px solid #e0d8c0" }}>
          {active === "Transaction" && (
            <TransactionView student={student} fees={fees} onPaymentDone={onPaymentDone} />
          )}
          {active === "History" && <HistoryView history={history} />}
          {active === "Profile" && <ProfileView student={student} />}
        </main>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          LOGOUT CONFIRMATION MODAL
      ════════════════════════════════════════════════════════════════ */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-in fade-in">
          <div className="bg-[#faf6ed] rounded-3xl p-6 max-w-sm w-full shadow-2xl border-2 border-[#d0c090] text-gray-900 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3 shadow-inner border border-rose-200">
              <LogOut className="w-6 h-6" />
            </div>

            <h3 className="font-black text-lg text-gray-900 mb-1">Log Out Account?</h3>
            <p className="text-xs text-gray-600 leading-relaxed mb-6">
              Are you sure you want to log out, <strong className="text-gray-800">{student?.full_name}</strong>?
            </p>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 rounded-xl font-bold text-xs bg-[#e8e0d0] hover:bg-[#ded4c0] text-gray-800 transition-all active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={onLogout}
                className="flex-1 py-2.5 rounded-xl font-bold text-xs bg-rose-500 hover:bg-rose-600 text-white shadow-md transition-all active:scale-95"
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          FIRST TIME LOGIN & HOW TO USE MODAL
      ════════════════════════════════════════════════════════════════ */}
      {showTutorial && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-in fade-in">
          <div
            className="bg-[#faf6ed] rounded-3xl p-6 max-w-xl w-full shadow-2xl border-2 border-[#d0c090] text-gray-900 flex flex-col justify-between max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-[#e0d8c0]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-400 flex items-center justify-center text-gray-900 shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-lg text-gray-900 leading-tight">
                    Welcome to ASAPS Kiosk!
                  </h3>
                  <p className="text-xs text-gray-600 font-medium">
                    Quick guide on how to pay your school assessment fees
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowTutorial(false)}
                className="p-1.5 rounded-full hover:bg-gray-200 text-gray-500 hover:text-gray-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 Step Guide Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-4 text-xs">
              {/* Step 1 */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#e0d8c0] shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-amber-700 font-black text-xs uppercase tracking-wide">
                  <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-[10px] font-black">
                    1
                  </div>
                  <span>Select Fee Type</span>
                </div>
                <p className="text-gray-600 leading-relaxed text-[11px]">
                  Under the <strong>Transaction</strong> tab, choose which fee to pay (e.g. PTA Dues, Laboratory, Student Publication).
                </p>
              </div>

              {/* Step 2 */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#e0d8c0] shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-emerald-700 font-black text-xs uppercase tracking-wide">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-[10px] font-black">
                    2
                  </div>
                  <span>Pay by Cash or Credits</span>
                </div>
                <p className="text-gray-600 leading-relaxed text-[11px]">
                  <strong>Cash:</strong> Insert Peso bills (₱20–₱1000) into the bill acceptor.<br />
                  <strong>Credits:</strong> Use your saved balance to pay with 1-tap!
                </p>
              </div>

              {/* Step 3 */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#e0d8c0] shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-cyan-700 font-black text-xs uppercase tracking-wide">
                  <div className="w-5 h-5 rounded-full bg-cyan-100 flex items-center justify-center text-[10px] font-black">
                    3
                  </div>
                  <span>Official Receipt</span>
                </div>
                <p className="text-gray-600 leading-relaxed text-[11px]">
                  Instantly receive your official receipt (OR#), remaining balance summary, and excess amount credited to your account.
                </p>
              </div>

              {/* Step 4 */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#e0d8c0] shadow-sm flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-purple-700 font-black text-xs uppercase tracking-wide">
                  <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-[10px] font-black">
                    4
                  </div>
                  <span>Payment History</span>
                </div>
                <p className="text-gray-600 leading-relaxed text-[11px]">
                  Review and audit all your past transactions anytime under the <strong>History</strong> tab.
                </p>
              </div>
            </div>

            {/* Footer Action */}
            <div className="pt-3 border-t border-[#e0d8c0] flex items-center justify-between">
              <span className="text-[11px] text-gray-500 italic">
                You can reopen this guide anytime via the "How to Use" button.
              </span>
              <button
                onClick={() => setShowTutorial(false)}
                className="px-6 py-2.5 rounded-xl font-black text-xs text-gray-900 shadow-md active:scale-95 transition-all flex items-center gap-1.5"
                style={{ background: "#f5d020", border: "1.5px solid #d4b010" }}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                <span>Got It! Let's Start</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
