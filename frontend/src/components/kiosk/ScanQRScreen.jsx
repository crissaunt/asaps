"use client";

import { useState, useEffect } from "react";
import { QrCode, ArrowLeft, Loader2, AlertCircle, Sparkles } from "lucide-react";

const DEMO_STUDENTS = [
  { qr: "STU-2026-0001", name: "Juan Dela Cruz (Grade 10)" },
  { qr: "STU-2026-0002", name: "Maria Clara (Grade 11)" },
  { qr: "STU-2026-0003", name: "Andres Bonifacio (Grade 9)" },
  { qr: "STU-2026-0004", name: "Jose Rizal (Grade 12)" },
];

export default function ScanQRScreen({ onScanSuccess, onCancel }) {
  const [manualInput, setManualInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Listen for USB hardware QR Scanner keystrokes
  useEffect(() => {
    let barcodeBuffer = "";
    let timeoutId;

    const handleKeyDown = (e) => {
      if (e.key === "Enter") {
        if (barcodeBuffer.trim()) {
          handleProcessScan(barcodeBuffer.trim());
          barcodeBuffer = "";
        }
      } else if (e.key.length === 1) {
        barcodeBuffer += e.key;
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          barcodeBuffer = "";
        }, 100);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(timeoutId);
    };
  }, []);

  const handleProcessScan = async (code) => {
    if (!code) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await onScanSuccess(code);
    } catch (err) {
      setErrorMsg(err.message || "Student QR Code not found. Please try scanning again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitManual = (e) => {
    e.preventDefault();
    if (manualInput.trim()) {
      handleProcessScan(manualInput.trim());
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
          <ArrowLeft className="w-5 h-5" />
          <span>CANCEL</span>
        </button>
        <span className="text-cyan-400 text-sm font-semibold tracking-wider uppercase flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          Step 1 of 4
        </span>
      </div>

      {/* Main Content */}
      <div className="flex flex-col items-center justify-center text-center max-w-lg w-full my-auto">
        <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-2">
          Scan Your Student ID
        </h2>
        <p className="text-slate-300 text-base mb-6">
          Hold your ID card QR code in front of the scanner below
        </p>

        {/* Visual Scanner Frame */}
        <div className="relative w-64 h-64 md:w-72 md:h-72 rounded-3xl bg-slate-950/80 border-2 border-cyan-500/50 flex flex-col items-center justify-center overflow-hidden shadow-2xl shadow-cyan-500/20 mb-6">
          {/* Animated Laser Scanning Line */}
          <div className="animate-scan-line shadow-[0_0_15px_#10b981]" />

          {loading ? (
            <div className="flex flex-col items-center gap-3 text-cyan-400">
              <Loader2 className="w-14 h-14 animate-spin" />
              <span className="font-bold text-lg">Verifying ID...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <QrCode className="w-24 h-24 text-cyan-400/80 animate-pulse" />
              <span className="text-xs tracking-wider uppercase font-semibold text-slate-300">
                Ready to Scan
              </span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="w-full p-4 mb-4 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 flex items-center gap-3 text-sm font-semibold text-left animate-bounce">
            <AlertCircle className="w-6 h-6 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Manual Test Scanner Buttons for Touchscreen Testing */}
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3 text-left">
            Touch Simulation / Quick Scan Test:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_STUDENTS.map((st) => (
              <button
                key={st.qr}
                onClick={() => handleProcessScan(st.qr)}
                disabled={loading}
                className="p-3 rounded-xl bg-slate-800 hover:bg-cyan-950 border border-slate-700 hover:border-cyan-500 text-left text-xs font-bold text-slate-200 hover:text-white transition-all active:scale-95"
              >
                <div className="text-cyan-400 text-[10px] font-mono">{st.qr}</div>
                <div className="truncate">{st.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Manual QR Input Fallback */}
        <form onSubmit={handleSubmitManual} className="w-full mt-4 flex gap-2">
          <input
            type="text"
            placeholder="Or type QR Code / LRN..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 font-mono text-sm focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || !manualInput.trim()}
            className="px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm active:scale-95 disabled:opacity-50"
          >
            SCAN
          </button>
        </form>
      </div>
    </div>
  );
}
