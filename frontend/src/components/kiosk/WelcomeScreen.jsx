"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, X, Info } from "lucide-react";

const DEMO_STUDENTS = [
  { qr: "STU-2026-0001", name: "Juan Dela Cruz", grade: "Grade 10" },
  { qr: "STU-2026-0002", name: "Maria Clara", grade: "Grade 11" },
  { qr: "STU-2026-0003", name: "Andres Bonifacio", grade: "Grade 9" },
  { qr: "STU-2026-0004", name: "Jose Rizal", grade: "Grade 12" },
];

export default function WelcomeScreen({ onStudentPortalScan }) {
  const router = useRouter();

  const holdIntervalRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [showDemoList, setShowDemoList] = useState(false);
  const [infoModal, setInfoModal] = useState(null);

  // Hardware USB QR scanner — listens to keyboard buffer
  useEffect(() => {
    let buffer = "";
    let timeoutId;
    const handleKey = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "Enter") {
        const code = buffer.trim();
        if (code) triggerPortalScan(code);
        buffer = "";
      } else if (e.key.length === 1) {
        buffer += e.key;
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => { buffer = ""; }, 150);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => { window.removeEventListener("keydown", handleKey); clearTimeout(timeoutId); };
  }, []);

  const triggerPortalScan = async (qrCode) => {
    if (!qrCode || scanning) return;
    setScanning(true);
    setScanError("");
    try {
      await onStudentPortalScan(qrCode);
    } catch (err) {
      setScanError(err.message || "QR Code not found. Please try again.");
    } finally {
      setScanning(false);
    }
  };

  const handleLogoTouchStart = () => {
    holdIntervalRef.current = setTimeout(() => {
      router.push("/admin/login");
    }, 5000);
  };

  const handleLogoTouchEnd = () => {
    if (holdIntervalRef.current) clearTimeout(holdIntervalRef.current);
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ background: "#f2f0eb", fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* ══════════════════════════════════════════════════
          HEADER — full width: logo + nav
      ══════════════════════════════════════════════════ */}
      <header className="w-full flex items-center gap-6 px-8 pt-5 pb-2 shrink-0">
        {/* Logo — hold 5s silently = admin */}
        <div
          className="cursor-pointer shrink-0"
          onMouseDown={handleLogoTouchStart}
          onMouseUp={handleLogoTouchEnd}
          onMouseLeave={handleLogoTouchEnd}
          onTouchStart={handleLogoTouchStart}
          onTouchEnd={handleLogoTouchEnd}
        >
          <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center shadow-md">
            <span className="text-white font-black text-[8.5px] tracking-widest text-center leading-tight px-0.5">
              ASAPS
            </span>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-7">
          {["Home", "About Us", "Facebook"].map((label) => (
            <button
              key={label}
              onClick={() => label !== "Home" && setInfoModal(label === "About Us" ? "about" : "fb")}
              className="text-sm font-semibold text-gray-700 hover:text-black transition-colors"
              style={{ fontFamily: "monospace" }}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Faint institutional seal watermark — top right */}
        <div className="ml-auto opacity-[0.06] pointer-events-none">
          <svg viewBox="0 0 80 80" width="60" height="60">
            <circle cx="40" cy="40" r="38" fill="none" stroke="black" strokeWidth="2" />
            <circle cx="40" cy="40" r="30" fill="none" stroke="black" strokeWidth="1" />
            <text x="40" y="36" textAnchor="middle" fontSize="5" fontWeight="bold" fill="black">DEPED</text>
            <text x="40" y="46" textAnchor="middle" fontSize="4" fill="black">SANTIAGO NHS</text>
          </svg>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════
          MAIN CONTENT — two columns
      ══════════════════════════════════════════════════ */}
      <div className="flex flex-1 px-8 pt-2 pb-1 gap-8 min-h-0">

        {/* ── Left column: branding text ── */}
        <div className="flex flex-col justify-center gap-3 w-[48%] shrink-0">

          {/* School identity */}
          <div>
            <p className="text-[11px] text-gray-500 tracking-wider" style={{ fontFamily: "monospace" }}>
              Department of Education
            </p>
            <p className="text-[11px] font-bold text-gray-700 tracking-wider" style={{ fontFamily: "monospace" }}>
              Santiago National High School
            </p>
          </div>

          {/* Title */}
          <h1
            className="font-black text-gray-900 leading-[1.05]"
            style={{
              fontSize: "clamp(28px, 3.8vw, 48px)",
              fontFamily: "'Georgia', 'Times New Roman', serif",
            }}
          >
            Automated<br />
            Student<br />
            Assessment<br />
            Payment System
          </h1>

          {/* Description */}
          <p
            className="text-gray-500 leading-relaxed max-w-[320px]"
            style={{ fontSize: "11.5px", fontFamily: "monospace" }}
          >
            ASAPS is a self-service kiosk that enables students to pay assessment fees through cash or QR code quickly and securely.
          </p>

          {/* Scan error */}
          {scanError && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-rose-100 border border-rose-300 text-rose-700 text-xs font-semibold rounded-xl w-fit">
              {scanError}
              <button onClick={() => setScanError("")}><X className="w-3 h-3" /></button>
            </div>
          )}

          {/* Demo scanner */}
          <div className="relative w-fit">
            <button
              onClick={() => setShowDemoList(!showDemoList)}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-400 hover:text-gray-600 transition-colors"
            >
              <Info className="w-3.5 h-3.5" />
              {showDemoList ? "Close ▲" : "Demo / Test Scan ▼"}
            </button>
            {showDemoList && (
              <div className="absolute left-0 top-7 w-60 p-3 rounded-2xl bg-white border border-gray-200 shadow-2xl z-50">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Tap a student to scan:</p>
                <div className="flex flex-col gap-1.5">
                  {DEMO_STUDENTS.map((st) => (
                    <button
                      key={st.qr}
                      disabled={scanning}
                      onClick={() => { setShowDemoList(false); triggerPortalScan(st.qr); }}
                      className="flex items-center justify-between p-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-all active:scale-95 text-left"
                    >
                      <div>
                        <div className="text-xs font-bold text-gray-900">{st.name}</div>
                        <div className="text-[9px] text-amber-700">{st.qr} · {st.grade}</div>
                      </div>
                      <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md shrink-0">Scan</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Right column: yellow illustration card ── */}
        <div className="flex-1 min-h-0 flex items-stretch">
          <div
            className="relative w-full rounded-3xl overflow-hidden shadow-xl"
            style={{ background: "#f5d020" }}
          >
            {/* Full-cover illustration */}
            <img
              src="/landing_hero.jpg"
              alt="ASAPS Students Illustration"
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Centered interactive QR code */}
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div
                onClick={() => !scanning && triggerPortalScan(DEMO_STUDENTS[0].qr)}
                className="relative cursor-pointer bg-white rounded-xl overflow-hidden shadow-2xl border-[3px] border-black/80 hover:border-black transition-transform hover:scale-[1.03] active:scale-95"
                style={{ width: "36%", aspectRatio: "1 / 1" }}
                title="Tap or present student ID QR code"
              >
                {/* Scanning laser line */}
                <div className="animate-scan-line absolute inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_10px_#10b981] z-20 pointer-events-none" />

                {scanning ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-white">
                    <Loader2 className="w-9 h-9 text-black animate-spin" />
                    <span className="text-[10px] font-black text-black uppercase tracking-widest">Verifying…</span>
                  </div>
                ) : (
                  <svg viewBox="0 0 100 100" className="w-full h-full p-2" fill="black">
                    {/* Finder patterns */}
                    <rect x="4" y="4" width="26" height="26" rx="2.5" />
                    <rect x="8" y="8" width="18" height="18" rx="1.5" fill="white" />
                    <rect x="12" y="12" width="10" height="10" rx="1" />
                    <rect x="70" y="4" width="26" height="26" rx="2.5" />
                    <rect x="74" y="8" width="18" height="18" rx="1.5" fill="white" />
                    <rect x="78" y="12" width="10" height="10" rx="1" />
                    <rect x="4" y="70" width="26" height="26" rx="2.5" />
                    <rect x="8" y="74" width="18" height="18" rx="1.5" fill="white" />
                    <rect x="12" y="78" width="10" height="10" rx="1" />
                    {/* Timing & data modules */}
                    <rect x="36" y="6" width="5" height="5" /><rect x="44" y="6" width="5" height="5" />
                    <rect x="52" y="6" width="5" height="5" /><rect x="60" y="6" width="5" height="5" />
                    <rect x="6" y="36" width="5" height="5" /><rect x="6" y="44" width="5" height="5" />
                    <rect x="6" y="52" width="5" height="5" /><rect x="6" y="60" width="5" height="5" />
                    <rect x="36" y="36" width="14" height="14" />
                    <rect x="54" y="36" width="8" height="8" />
                    <rect x="66" y="36" width="10" height="6" />
                    <rect x="80" y="38" width="14" height="5" />
                    <rect x="36" y="54" width="6" height="12" />
                    <rect x="46" y="54" width="10" height="6" />
                    <rect x="58" y="52" width="12" height="10" />
                    <rect x="74" y="54" width="8" height="8" />
                    <rect x="86" y="50" width="8" height="14" />
                    <rect x="36" y="70" width="8" height="12" />
                    <rect x="48" y="74" width="12" height="6" />
                    <rect x="64" y="70" width="10" height="8" />
                    <rect x="78" y="72" width="14" height="10" />
                    <rect x="36" y="86" width="14" height="8" />
                    <rect x="54" y="84" width="8" height="10" />
                    <rect x="70" y="84" width="8" height="10" />
                  </svg>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          BOTTOM CTA — full width
      ══════════════════════════════════════════════════ */}
      <div className="w-full text-center py-3 shrink-0">
        <p
          className="text-gray-700 font-semibold"
          style={{
            fontSize: "clamp(15px, 2vw, 22px)",
            fontFamily: "'Georgia', serif",
            fontStyle: "italic",
          }}
        >
          You can Scan your QR-Code Now!
        </p>
      </div>

      {/* ── Info Modals ── */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-black text-base text-gray-900">
                {infoModal === "about" ? "About ASAPS" : "Santiago NHS · Facebook"}
              </h3>
              <button onClick={() => setInfoModal(null)} className="text-gray-400 hover:text-gray-900">
                <X className="w-4 h-4" />
              </button>
            </div>
            {infoModal === "about" ? (
              <p className="text-xs text-gray-500 leading-relaxed">
                <strong className="text-gray-900">Automated Student Assessment Payment System (ASAPS)</strong> is a self-service payment kiosk for Santiago National High School. Students pay school assessment fees using cash via the bill acceptor or pre-loaded credits by scanning their student ID QR code.
              </p>
            ) : (
              <p className="text-xs text-gray-500 leading-relaxed">
                Visit the official page on Facebook:<br />
                <span className="font-bold text-cyan-600 font-mono">facebook.com/SantiagoNHS.Official</span>
              </p>
            )}
            <button
              onClick={() => setInfoModal(null)}
              className="mt-4 w-full py-2 rounded-xl font-bold text-xs text-gray-900 active:scale-95 transition-all"
              style={{ background: "#f5d020" }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
