"use client";

import { useState } from "react";
import { studentLogin, studentSetupPassword } from "@/lib/api";

// Matches the yellow numpad layout in the design image
const PAD_KEYS = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
  ["CLOSE", "0", "DEL"],
];

export default function PinPadModal({ studentData, onSuccess, onClose }) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [phase, setPhase] = useState(studentData.needs_setup ? "setup_new" : "login");
  // phase: "login" | "setup_new" | "setup_confirm"
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const currentPin = phase === "setup_confirm" ? confirmPin : pin;
  const setCurrentPin = phase === "setup_confirm" ? setConfirmPin : setPin;

  const handleKey = (key) => {
    setError("");
    if (key === "CLOSE") { onClose(); return; }
    if (key === "DEL") {
      setCurrentPin((p) => p.slice(0, -1));
      return;
    }
    if (currentPin.length >= 6) return;
    setCurrentPin((p) => p + key);
  };

  const handleSubmit = async () => {
    if (currentPin.length < 4) {
      setError("PIN must be at least 4 digits");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (phase === "login") {
        const res = await studentLogin(studentData.student_id, pin);
        onSuccess(res.access_token, false);
      } else if (phase === "setup_new") {
        // Move to confirm step
        setPhase("setup_confirm");
        setLoading(false);
        return;
      } else if (phase === "setup_confirm") {
        if (confirmPin !== pin) {
          setError("PINs do not match. Please try again.");
          setConfirmPin("");
          setLoading(false);
          return;
        }
        const res = await studentSetupPassword(studentData.student_id, pin);
        onSuccess(res.access_token, true);
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
      setPin("");
      setConfirmPin("");
      if (phase === "setup_confirm") setPhase("setup_new");
    } finally {
      setLoading(false);
    }
  };

  const title =
    phase === "login"
      ? "Type Your Password"
      : phase === "setup_new"
      ? "Create Your PIN"
      : "Confirm Your PIN";

  const subtitle =
    phase === "login"
      ? `Welcome back, ${studentData.full_name}`
      : phase === "setup_new"
      ? "First time? Set a 4–6 digit PIN"
      : "Re-enter your PIN to confirm";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3">
      <div
        className="relative w-[320px] max-h-[95vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col justify-between"
        style={{ background: "#f5f0e0", border: "2px solid #ddd0a0" }}
      >
        {/* Header */}
        <div className="pt-5 pb-1 px-5 text-center shrink-0">
          <h2 className="text-xl font-black text-gray-900 tracking-tight">{title}</h2>
          <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>
        </div>

        {/* PIN Display */}
        <div className="px-5 pt-2 pb-1.5 shrink-0">
          <div
            className="w-full h-12 rounded-xl flex items-center px-4 gap-2.5"
            style={{ background: "#fff", border: "2px solid #d0c090" }}
          >
            {currentPin.length === 0 ? (
              <span className="text-gray-300 text-xs select-none">Enter PIN…</span>
            ) : (
              Array.from({ length: currentPin.length }).map((_, i) => (
                <span
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-gray-800 inline-block"
                />
              ))
            )}
          </div>
          {error && (
            <p className="text-red-500 text-[11px] font-semibold mt-1 text-center animate-bounce">
              {error}
            </p>
          )}
        </div>

        {/* Numpad */}
        <div className="px-4 pb-1.5 grid gap-1.5">
          {PAD_KEYS.map((row, ri) => (
            <div key={ri} className="grid grid-cols-3 gap-1.5">
              {row.map((key) => {
                const isClose = key === "CLOSE";
                const isDel = key === "DEL";
                return (
                  <button
                    key={key}
                    onClick={() => handleKey(key)}
                    disabled={loading}
                    className={[
                      "h-[48px] rounded-xl font-bold text-xl active:scale-95 transition-all select-none",
                      isClose
                        ? "text-white text-base"
                        : isDel
                        ? "bg-white border-2 border-gray-200 text-gray-700 hover:bg-gray-50 text-base"
                        : "text-gray-900 hover:brightness-95 active:brightness-90",
                    ].join(" ")}
                    style={
                      isClose
                        ? { background: "#f06070" }
                        : isDel
                        ? {}
                        : { background: "#f5d020", border: "2px solid #d4b010" }
                    }
                  >
                    {isDel ? "←" : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Submit */}
        <div className="px-4 pb-5 pt-1 shrink-0">
          <button
            onClick={handleSubmit}
            disabled={loading || currentPin.length < 4}
            className="w-full h-12 rounded-xl font-black text-base text-gray-900 active:scale-95 transition-all disabled:opacity-40"
            style={{ background: "#f5d020", border: "2px solid #d4b010" }}
          >
            {loading ? "Verifying…" : phase === "setup_new" ? "Next →" : phase === "setup_confirm" ? "Set PIN" : "Enter"}
          </button>
        </div>
      </div>
    </div>
  );
}
