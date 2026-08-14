"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Sparkles,
  LogOut,
  ArrowRight,
  Delete,
  RotateCcw,
  Receipt,
  User,
  Clock,
  ShieldAlert,
  Loader2,
  Check,
  Lock,
} from "lucide-react";
import { getStudentMe, getStudentFees, validateBill, payWithCashSim } from "@/lib/api";

// Philippine peso bill denominations
const BILL_DENOMINATIONS = [
  { value: 20, color: "from-orange-500 to-amber-600", border: "border-orange-400", bg: "bg-orange-50", text: "text-orange-800" },
  { value: 50, color: "from-rose-500 to-red-600", border: "border-rose-400", bg: "bg-rose-50", text: "text-rose-800" },
  { value: 100, color: "from-purple-500 to-violet-600", border: "border-purple-400", bg: "bg-purple-50", text: "text-purple-800" },
  { value: 200, color: "from-emerald-500 to-green-600", border: "border-emerald-400", bg: "bg-emerald-50", text: "text-emerald-800" },
  { value: 500, color: "from-amber-400 to-yellow-600", border: "border-yellow-400", bg: "bg-amber-50", text: "text-amber-800" },
  { value: 1000, color: "from-sky-500 to-blue-600", border: "border-sky-400", bg: "bg-sky-50", text: "text-sky-800" },
];

function fmt(n) {
  return (n ?? 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Simple Web Audio synthesizer for tactile kiosk audio feedback
function playSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (!ctx) return;

    if (type === "click") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === "enter") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === "bill_accept") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.setValueAtTime(900, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === "bill_reject") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(180, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === "success") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
        gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.08);
        osc.stop(ctx.currentTime + i * 0.08 + 0.25);
      });
    }
  } catch {
    // AudioContext may be restricted by browser policy before user interaction
  }
}

export default function TransactionPage() {
  const router = useRouter();

  // Student & Fee data
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState(null);
  const [selectedFee, setSelectedFee] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  // Payment Mode: "EXACT" (rejects bills > remaining) | "CREDIT_EXCESS" (excess becomes student credit)
  const [paymentMode, setPaymentMode] = useState("CREDIT_EXCESS");

  // Flow step: "TYPE_AMOUNT" (Box 5) -> "INSERT_MONEY" (Box 6) -> "PRINTING_RECEIPT" (Box 7) -> "PAYMENT_SUCCESS" (Box 8) -> "THANK_YOU" (Box 9)
  const [currentStep, setCurrentStep] = useState("TYPE_AMOUNT");

  // Box 5 State: Type Amount
  const [typedAmount, setTypedAmount] = useState("");
  const [amountError, setAmountError] = useState("");

  // Box 6 State: Insert Money
  const [targetAmount, setTargetAmount] = useState(0);
  const [totalInserted, setTotalInserted] = useState(0);
  const [billStatus, setBillStatus] = useState(null); // { type: "success" | "error", message: string }
  const [isInserting, setIsInserting] = useState(false);

  // Box 7, 8, 9 State: Printing & Result
  const [paymentResult, setPaymentResult] = useState(null);
  const [printProgress, setPrintProgress] = useState(0);
  const [autoLogoutTimer, setAutoLogoutTimer] = useState(15);

  const printingTimeoutRef = useRef(null);
  const autoLogoutIntervalRef = useRef(null);

  // 1. Initial Load: Fetch Student Account & Selected Fee
  useEffect(() => {
    const token = sessionStorage.getItem("student_token");
    if (!token) {
      router.replace("/");
      return;
    }

    async function loadData() {
      try {
        const [me, feesData] = await Promise.all([
          getStudentMe(token),
          getStudentFees(token),
        ]);
        setStudent(me);
        setFees(feesData);

        // Check if a specific fee was cached in sessionStorage
        const savedFeeRaw = sessionStorage.getItem("transaction_fee");
        let activeFee = null;
        let savedMode = "CREDIT_EXCESS";

        if (savedFeeRaw) {
          try {
            const parsed = JSON.parse(savedFeeRaw);
            activeFee = parsed;
            if (parsed.payment_mode) {
              savedMode = parsed.payment_mode;
            }
          } catch {}
        }

        if (!activeFee && feesData?.fees?.length > 0) {
          activeFee = feesData.fees.find((f) => f.remaining > 0) || feesData.fees[0];
        }

        setSelectedFee(activeFee);
        setPaymentMode(savedMode);

        // Default typed amount to the fee's remaining balance
        if (activeFee && activeFee.remaining > 0) {
          setTypedAmount(activeFee.remaining.toString());
        }
      } catch {
        sessionStorage.removeItem("student_token");
        router.replace("/");
      } finally {
        setPageLoading(false);
      }
    }

    loadData();
  }, [router]);

  // ─── Box 5: Keypad Handlers ────────────────────────────────────────────────
  const handleKeypadPress = (val) => {
    playSound("click");
    setAmountError("");

    if (val === "CLEAR") {
      setTypedAmount("");
      return;
    }

    if (val === "BACKSPACE") {
      setTypedAmount((prev) => prev.slice(0, -1));
      return;
    }

    if (val === ".") {
      if (typedAmount.includes(".")) return;
      setTypedAmount((prev) => (prev ? `${prev}.` : "0."));
      return;
    }

    if (val === "00") {
      if (!typedAmount || typedAmount === "0") return;
      if (typedAmount.includes(".") && typedAmount.split(".")[1].length >= 2) return;
      setTypedAmount((prev) => prev + "00");
      return;
    }

    // Numbers 0-9
    if (typedAmount === "0") {
      setTypedAmount(val);
    } else {
      if (typedAmount.includes(".") && typedAmount.split(".")[1].length >= 2) return;
      if (typedAmount.length >= 7) return; // Prevent excessive digits
      setTypedAmount((prev) => prev + val);
    }
  };

  const handleSetPreset = (amt) => {
    playSound("click");
    setAmountError("");
    setTypedAmount(amt.toString());
  };

  const handleEnterAmount = () => {
    const num = parseFloat(typedAmount || "0");
    if (isNaN(num) || num <= 0) {
      playSound("bill_reject");
      setAmountError("Please enter a valid amount greater than ₱0.00.");
      return;
    }

    // In EXACT mode, warn if entered amount exceeds fee remaining
    const feeRemaining = selectedFee?.remaining ?? num;
    if (paymentMode === "EXACT" && num > feeRemaining) {
      playSound("bill_reject");
      setAmountError(
        `In Exact Payment mode, amount cannot exceed ₱${fmt(feeRemaining)}. Switch to Credit Excess to allow overpayment.`
      );
      return;
    }

    playSound("enter");
    setTargetAmount(num);
    setTotalInserted(0);
    setBillStatus(null);
    setCurrentStep("INSERT_MONEY");
  };

  // ─── Box 6: Bill Acceptor Insertion Handlers ────────────────────────────────
  const handleInsertBill = async (amount, isGenuine = true) => {
    if (isInserting) return;
    setIsInserting(true);
    setBillStatus(null);

    const feeRemaining = selectedFee?.remaining ?? targetAmount;

    try {
      // 1. Hardware validation check
      const validation = await validateBill(amount, isGenuine);

      if (!validation.accepted || !isGenuine) {
        playSound("bill_reject");
        setBillStatus({
          type: "error",
          message: validation.message || "Not Genuine – Please Retry",
        });
        setIsInserting(false);
        return;
      }

      // 2. Exact Payment check:
      // If student chose EXACT PAYMENT, any bill that would exceed the remaining amount is rejected!
      if (paymentMode === "EXACT") {
        const remainingToInsert = Math.max(0, targetAmount - totalInserted);
        if (amount > remainingToInsert) {
          playSound("bill_reject");
          setBillStatus({
            type: "error",
            message: `❌ ₱${amount} is greater than remaining balance. Please insert ₱${fmt(remainingToInsert)} or less.`,
          });
          setIsInserting(false);
          return;
        }
      }

      // 3. Genuine bill accepted
      playSound("bill_accept");
      const newTotal = totalInserted + amount;
      setTotalInserted(newTotal);

      setBillStatus({
        type: "success",
        message: `PHP ${amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} Genuine Bill Accepted`,
      });

      // In EXACT mode, if target amount is reached -> auto-proceed to receipt
      if (paymentMode === "EXACT" && newTotal >= targetAmount) {
        setTimeout(async () => {
          await triggerPaymentProcess(newTotal);
        }, 700);
      }
      // In CREDIT EXCESS mode, if target amount is reached -> auto-proceed to receipt
      else if (paymentMode === "CREDIT_EXCESS" && newTotal >= targetAmount) {
        setTimeout(async () => {
          await triggerPaymentProcess(newTotal);
        }, 700);
      }
    } catch {
      playSound("bill_reject");
      setBillStatus({
        type: "error",
        message: "Bill Acceptor communication error. Please try again.",
      });
    } finally {
      setIsInserting(false);
    }
  };

  // Process payment and transition to Box 7 (Printing Receipt)
  const triggerPaymentProcess = async (finalAmount) => {
    setCurrentStep("PRINTING_RECEIPT");
    setPrintProgress(15);

    const token = sessionStorage.getItem("student_token");
    const feeId = selectedFee?.fee_type_id || (fees?.fees?.[0]?.fee_type_id ?? null);

    try {
      // 1. Call Backend to save transaction to database & update student balance
      const res = await payWithCashSim(token, feeId, finalAmount);
      setPaymentResult(res);
      setPrintProgress(50);
      playSound("enter");

      // 2. Animate thermal printer paper feed sequence
      let p = 50;
      const interval = setInterval(() => {
        p += 15;
        setPrintProgress(Math.min(p, 100));
        if (p >= 100) {
          clearInterval(interval);
          playSound("success");
          setTimeout(() => {
            setCurrentStep("PAYMENT_SUCCESS");
          }, 600);
        }
      }, 300);
    } catch (err) {
      playSound("bill_reject");
      setBillStatus({
        type: "error",
        message: err.message || "Failed to record transaction. Please contact staff.",
      });
      setCurrentStep("INSERT_MONEY");
    }
  };

  // ─── Box 8 -> Box 9 Transition ─────────────────────────────────────────────
  const handleProceedToThankYou = () => {
    playSound("enter");
    setCurrentStep("THANK_YOU");
    setAutoLogoutTimer(15);
  };

  // ─── Box 9 Auto-logout Countdown ───────────────────────────────────────────
  useEffect(() => {
    if (currentStep === "THANK_YOU") {
      autoLogoutIntervalRef.current = setInterval(() => {
        setAutoLogoutTimer((prev) => {
          if (prev <= 1) {
            clearInterval(autoLogoutIntervalRef.current);
            handleFinalLogout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (autoLogoutIntervalRef.current) clearInterval(autoLogoutIntervalRef.current);
      if (printingTimeoutRef.current) clearTimeout(printingTimeoutRef.current);
    };
  }, [currentStep]);

  // ─── Box 9: Final Logout & Return to Welcome Screen ─────────────────────────
  const handleFinalLogout = () => {
    playSound("click");
    sessionStorage.removeItem("student_token");
    sessionStorage.removeItem("transaction_fee");
    sessionStorage.removeItem("show_tutorial");
    router.replace("/");
  };

  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#e8e0d0]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-amber-500 border-t-transparent animate-spin" />
          <p className="text-gray-800 font-bold text-xs sm:text-sm">Initializing Kiosk Cash Terminal…</p>
        </div>
      </div>
    );
  }

  // Real-time calculation for live breakdown (in Box 6)
  const feeBalance = selectedFee?.remaining ?? targetAmount;
  const appliedLive = Math.min(totalInserted, feeBalance);
  const creditLive = Math.max(totalInserted - feeBalance, 0);
  const remainingLive = Math.max(feeBalance - totalInserted, 0);

  return (
    <div
      className="w-screen h-screen max-h-screen overflow-hidden flex flex-col select-none text-gray-900"
      style={{ background: "#e8e0d0", fontFamily: "'Inter', 'Segoe UI', sans-serif" }}
    >
      {/* ═══════════════════════════════════════════════════════════════
          TOP KIOSK STATUS BAR (Compact for 1024x600 screen)
      ════════════════════════════════════════════════════════════════ */}
      <header className="px-3 sm:px-4 py-1.5 flex items-center justify-between bg-[#dfd6c4] border-b border-[#d0c5af] shrink-0 shadow-xs h-10 sm:h-11">
        {/* Left: Back / Cancel Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          {(currentStep === "TYPE_AMOUNT" || currentStep === "INSERT_MONEY") && (
            <button
              onClick={() => {
                playSound("click");
                if (currentStep === "INSERT_MONEY" && totalInserted > 0) {
                  if (!confirm("Cancel transaction? Any inserted cash simulation will be reset.")) return;
                }
                if (currentStep === "INSERT_MONEY") {
                  setCurrentStep("TYPE_AMOUNT");
                } else {
                  router.push("/student");
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#faf6ed] hover:bg-white text-gray-700 border border-[#c8bfa8] shadow-xs active:scale-95 transition-all"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>{currentStep === "INSERT_MONEY" ? "Change Amount" : "Return"}</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-amber-400 text-gray-900 font-black text-[10px] flex items-center justify-center shadow-xs">
              {student?.first_name?.[0]}
            </div>
            <div>
              <p className="text-xs font-black text-gray-900 leading-none">{student?.full_name}</p>
              <p className="text-[9px] text-gray-600 font-semibold">
                LRN: {student?.lrn} &nbsp;|&nbsp; {student?.grade} - {student?.section}
              </p>
            </div>
          </div>
        </div>

        {/* Center: Mode Indicator & Switcher */}
        <div className="flex items-center gap-1.5 bg-[#d8ceb8] p-0.5 rounded-lg border border-[#c0b59f]">
          <button
            onClick={() => {
              if (currentStep === "TYPE_AMOUNT" || (currentStep === "INSERT_MONEY" && totalInserted === 0)) {
                playSound("click");
                setPaymentMode("EXACT");
              }
            }}
            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase transition-all flex items-center gap-1 ${
              paymentMode === "EXACT"
                ? "bg-amber-400 text-gray-950 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Lock className="w-2.5 h-2.5" />
            <span>Exact</span>
          </button>
          <button
            onClick={() => {
              if (currentStep === "TYPE_AMOUNT" || (currentStep === "INSERT_MONEY" && totalInserted === 0)) {
                playSound("click");
                setPaymentMode("CREDIT_EXCESS");
              }
            }}
            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase transition-all flex items-center gap-1 ${
              paymentMode === "CREDIT_EXCESS"
                ? "bg-emerald-400 text-gray-950 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>Credit Excess</span>
          </button>
        </div>

        {/* Right: Balance */}
        <div className="flex items-center gap-1.5">
          <div className="px-2.5 py-0.5 rounded-lg bg-[#faf6ed] border border-[#c8bfa8] text-[11px] font-bold text-gray-800 shadow-xs">
            <span className="text-gray-500 font-medium">Acct:&nbsp;</span>
            <span className="font-black text-rose-600">₱{fmt(student?.account_balance)}</span>
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════
          MAIN KIOSK WORKSPACE (Fit perfectly for 1024 x 600)
      ════════════════════════════════════════════════════════════════ */}
      <main className="flex-1 p-2 sm:p-2.5 md:p-3 overflow-hidden flex flex-col">
        {/* ─────────────────────────────────────────────────────────────
            BOX 5 – TYPE AMOUNT
            • Screen Display
            • Type Amount
            • Numeric Keypad
            • Enter Button
            • Clear Button
        ───────────────────────────────────────────────────────────── */}
        {currentStep === "TYPE_AMOUNT" && (
          <div className="flex-1 bg-[#faf6ed] rounded-2xl border-2 border-[#d0c090] shadow-lg p-2.5 sm:p-3 md:p-4 flex flex-col justify-between overflow-hidden">
            {/* Header / Selected Fee Banner */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#e0d8c0]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-400 text-gray-900 flex items-center justify-center font-black text-sm shadow-xs">
                  ₱
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded">
                      Box 5
                    </span>
                    <span className="text-[10px] font-bold text-gray-500">Screen Display</span>
                  </div>
                  <h1 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                    Type Amount
                  </h1>
                </div>
              </div>

              {/* Fee badge & Mode tag */}
              <div className="flex items-center gap-2">
                <div className={`px-2.5 py-1 rounded-xl text-xs font-bold border ${
                  paymentMode === "EXACT"
                    ? "bg-amber-100 border-amber-300 text-amber-900"
                    : "bg-emerald-100 border-emerald-300 text-emerald-900"
                }`}>
                  <span className="text-[9px] uppercase font-black block leading-none text-gray-500">Payment Mode</span>
                  <span>{paymentMode === "EXACT" ? "🔒 Exact Payment" : "✨ Credit Excess"}</span>
                </div>

                <div className="px-3 py-1 rounded-xl bg-white border border-[#d8d0b8] shadow-xs flex items-center gap-2.5">
                  <div>
                    <p className="text-[9px] font-bold text-gray-400 uppercase leading-none">Assessment Fee</p>
                    <p className="text-xs font-black text-gray-800">{selectedFee?.name || "School Assessment"}</p>
                  </div>
                  <div className="h-5 w-px bg-gray-200" />
                  <div>
                    <p className="text-[9px] font-bold text-gray-400 uppercase leading-none">Fee Balance</p>
                    <p className="text-xs sm:text-sm font-black text-amber-700">₱{fmt(selectedFee?.remaining)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle: Amount Display & Numeric Keypad */}
            <div className="flex-1 grid grid-cols-12 gap-3 items-center my-1 max-w-4xl mx-auto w-full">
              {/* Left Column: LCD Amount Display + Mode Guidance + Quick Presets */}
              <div className="col-span-5 flex flex-col gap-2 justify-center">
                <div className="bg-white rounded-2xl p-3 border-2 border-[#d0c090] shadow-xs flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    <span>Target Amount</span>
                    <span className="text-emerald-700 font-extrabold flex items-center gap-0.5">
                      <Sparkles className="w-3 h-3" /> PHP
                    </span>
                  </div>

                  {/* High Visibility Display Box */}
                  <div className="w-full bg-[#1e293b] text-amber-400 rounded-xl p-2.5 text-right shadow-inner border-2 border-slate-700 flex flex-col justify-center min-h-[58px]">
                    <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight flex items-baseline justify-end gap-1">
                      <span className="text-base text-amber-500/80 font-sans">₱</span>
                      <span>{typedAmount || "0"}</span>
                      <span className="w-2 h-5 bg-amber-400 animate-pulse ml-0.5 inline-block align-middle" />
                    </div>
                  </div>

                  {amountError ? (
                    <div className="p-1.5 rounded-lg bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-bold flex items-center gap-1.5 animate-bounce">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                      <span>{amountError}</span>
                    </div>
                  ) : (
                    <p className="text-[10px] text-gray-500 text-center font-medium leading-tight">
                      {paymentMode === "EXACT"
                        ? `Exact Mode: Insert ₱${fmt(selectedFee?.remaining)} or less (excess rejected)`
                        : `Credit Excess: Overpayment will be credited to student account`}
                    </p>
                  )}
                </div>

                {/* Quick Presets */}
                <div className="bg-[#faf6ed] p-2 rounded-xl border border-[#e0d8c0]">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-wider mb-1">
                    Quick Preset Amounts:
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {selectedFee && selectedFee.remaining > 0 && (
                      <button
                        onClick={() => handleSetPreset(selectedFee.remaining)}
                        className="py-1 px-2 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-black text-[11px] transition-all active:scale-95 text-left flex items-center justify-between"
                      >
                        <span>Exact Balance</span>
                        <span className="font-mono">₱{fmt(selectedFee.remaining)}</span>
                      </button>
                    )}
                    {[100, 200, 500, 1000].map((val) => (
                      <button
                        key={val}
                        onClick={() => handleSetPreset(val)}
                        className="py-1 px-2 rounded-lg bg-white hover:bg-gray-100 border border-gray-300 text-gray-800 font-black text-[11px] transition-all active:scale-95 text-left flex items-center justify-between"
                      >
                        <span>₱{val} Bill</span>
                        <span className="font-mono text-gray-500">₱{val}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Numeric Keypad (Box 5 specifications) */}
              <div className="col-span-7 bg-white rounded-2xl p-2.5 sm:p-3 border-2 border-[#d0c090] shadow-xs flex flex-col justify-between">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mb-2">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "00"].map((keyVal) => (
                    <button
                      key={keyVal}
                      type="button"
                      onClick={() => handleKeypadPress(keyVal)}
                      className="py-2 sm:py-2.5 rounded-xl bg-[#faf6ed] hover:bg-amber-100 border-2 border-[#e0d8c0] hover:border-amber-400 font-black text-lg sm:text-xl text-gray-900 shadow-xs active:scale-95 transition-all flex items-center justify-center"
                    >
                      {keyVal}
                    </button>
                  ))}
                </div>

                {/* Keypad Action Controls: Clear Button, Backspace, Enter Button */}
                <div className="grid grid-cols-12 gap-1.5 pt-0.5">
                  {/* Clear Button */}
                  <button
                    type="button"
                    onClick={() => handleKeypadPress("CLEAR")}
                    className="col-span-4 py-2 sm:py-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 border-2 border-rose-300 text-rose-900 font-black text-xs uppercase tracking-wider shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-rose-700" />
                    <span>Clear</span>
                  </button>

                  {/* Backspace */}
                  <button
                    type="button"
                    onClick={() => handleKeypadPress("BACKSPACE")}
                    className="col-span-3 py-2 sm:py-2.5 rounded-xl bg-[#f0ead8] hover:bg-[#e8e0cc] border-2 border-[#d8d0b8] text-gray-700 font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center justify-center"
                    title="Backspace"
                  >
                    <Delete className="w-4 h-4 text-gray-600" />
                  </button>

                  {/* Enter Button */}
                  <button
                    type="button"
                    onClick={handleEnterAmount}
                    disabled={!typedAmount || parseFloat(typedAmount) <= 0}
                    className="col-span-5 py-2 sm:py-2.5 rounded-xl font-black text-xs sm:text-sm text-gray-950 uppercase tracking-wide shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-40"
                    style={{ background: "#f5d020", border: "2px solid #d4b010" }}
                  >
                    <span>Enter</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Explanation Note */}
            <div className="pt-1 border-t border-[#e0d8c0] flex items-center justify-between text-[10px] text-gray-500">
              <span className="italic">
                After entering the desired amount, press <strong>Enter</strong> to proceed to cash payment.
              </span>
              <span className="font-bold text-gray-700">ASAPS Touch Terminal v2.0</span>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            BOX 6 – INSERT MONEY
            • Screen Display
            • Insert Money
            • Please Insert Bills
            • Exact Payment (rejects excess) vs Credit Excess (converts excess to credit)
        ───────────────────────────────────────────────────────────── */}
        {currentStep === "INSERT_MONEY" && (
          <div className="flex-1 bg-[#faf6ed] rounded-2xl border-2 border-[#d0c090] shadow-lg p-2.5 sm:p-3 md:p-4 flex flex-col justify-between overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#e0d8c0]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded">
                      Box 6 – Cash Terminal
                    </span>
                    <span className="text-[10px] font-bold text-gray-500">
                      Mode: <strong className={paymentMode === "EXACT" ? "text-amber-800" : "text-emerald-800"}>
                        {paymentMode === "EXACT" ? "Exact Payment" : "Credit Excess"}
                      </strong>
                    </span>
                  </div>
                  <h1 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                    Insert Money
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-lg animate-pulse flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Bill Acceptor Active
                </span>
              </div>
            </div>

            {/* Middle Grid */}
            <div className="flex-1 grid grid-cols-12 gap-3 items-center my-1 max-w-4xl mx-auto w-full">
              {/* Left Column: Live Breakdown Cards + Hardware Bill Acceptor Slot Animation */}
              <div className="col-span-5 flex flex-col gap-2">
                {/* 4 Live Tally Metric Badges */}
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="p-1.5 sm:p-2 bg-white rounded-xl border border-[#d0c090] text-center shadow-xs">
                    <p className="text-[9px] font-bold text-gray-400 uppercase leading-none">Inserted</p>
                    <p className="text-xs sm:text-sm font-black text-emerald-700 font-mono mt-0.5">₱{fmt(totalInserted)}</p>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-emerald-50 rounded-xl border border-emerald-300 text-center shadow-xs">
                    <p className="text-[9px] font-bold text-emerald-800 uppercase leading-none">Applied to Fee</p>
                    <p className="text-xs sm:text-sm font-black text-emerald-800 font-mono mt-0.5">₱{fmt(appliedLive)}</p>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-amber-50 rounded-xl border border-amber-300 text-center shadow-xs">
                    <p className="text-[9px] font-bold text-amber-800 uppercase leading-none">Remaining Fee</p>
                    <p className="text-xs sm:text-sm font-black text-amber-900 font-mono mt-0.5">₱{fmt(remainingLive)}</p>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-sky-50 rounded-xl border border-sky-300 text-center shadow-xs">
                    <p className="text-[9px] font-bold text-sky-800 uppercase leading-none">Credit Added</p>
                    <p className="text-xs sm:text-sm font-black text-sky-700 font-mono mt-0.5">+₱{fmt(creditLive)}</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-emerald-500 transition-all duration-500 rounded-full"
                    style={{ width: `${Math.min(100, (totalInserted / (targetAmount || 1)) * 100)}%` }}
                  />
                </div>

                {/* Hardware Bill Acceptor Slot Display */}
                <div className="bg-slate-950 text-emerald-400 rounded-2xl p-2.5 sm:p-3 border-2 border-emerald-500 shadow-lg flex flex-col items-center justify-center text-center relative overflow-hidden">
                  {/* Glowing bill acceptor slot animation */}
                  <div className="w-full h-7 sm:h-8 rounded-lg bg-slate-900 border-2 border-emerald-400/80 flex items-center justify-center relative mb-1 animate-pulse shadow-[0_0_15px_rgba(16,185,129,0.35)]">
                    <div className="w-3/4 h-1.5 bg-emerald-400 rounded-full blur-[1px]" />
                  </div>
                  <p className="text-xs sm:text-sm font-black tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 animate-bounce text-emerald-400" />
                    <span>Please Insert Bills</span>
                  </p>
                  <p className="text-[9px] text-emerald-500/80">
                    {paymentMode === "EXACT"
                      ? `TB74 Active: Bills > ₱${fmt(Math.max(0, targetAmount - totalInserted))} will be rejected`
                      : "TB74 Active: Any bill accepted • Excess credited to account"}
                  </p>
                </div>

                {/* Bill Acceptor Status Notifications */}
                {billStatus && (
                  <div
                    className={`p-2 rounded-xl border-2 text-[11px] font-extrabold flex items-center justify-center gap-1.5 shadow-xs ${
                      billStatus.type === "error"
                        ? "bg-rose-100 border-rose-400 text-rose-900 animate-bounce"
                        : "bg-emerald-100 border-emerald-400 text-emerald-900"
                    }`}
                  >
                    {billStatus.type === "error" ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span className="text-center">{billStatus.message}</span>
                  </div>
                )}
              </div>

              {/* Right Column: Philippine Peso Banknote Simulator Controls */}
              <div className="col-span-7 bg-white rounded-2xl p-2.5 sm:p-3 border-2 border-[#d0c090] shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[11px] font-black text-gray-800 uppercase tracking-wide">
                      Select Philippine Peso Bills:
                    </p>
                    <span className="text-[10px] text-gray-500 font-medium">Touch to insert</span>
                  </div>

                  {/* 6 Banknote Buttons */}
                  <div className="grid grid-cols-3 gap-2 mb-2">
                    {BILL_DENOMINATIONS.map((bill) => (
                      <button
                        key={bill.value}
                        type="button"
                        onClick={() => handleInsertBill(bill.value, true)}
                        disabled={isInserting}
                        className={`p-2 rounded-xl border-2 ${bill.border} ${bill.bg} hover:shadow-xs active:scale-95 transition-all text-left flex flex-col justify-between h-14 sm:h-16 disabled:opacity-50`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-black uppercase text-gray-500">PHP</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        </div>
                        <div className={`text-base sm:text-lg font-black font-mono leading-none ${bill.text}`}>
                          ₱{bill.value}
                        </div>
                        <div className="text-[8px] text-gray-500 font-bold">
                          Insert ₱{bill.value}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Counterfeit & Non-Genuine Simulation Button */}
                  <div className="pt-1.5 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => handleInsertBill(500, false)}
                      disabled={isInserting}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-dashed border-rose-300 text-rose-800 font-bold text-[11px] active:scale-98 transition-all flex items-center justify-center gap-1.5"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                      <span>Simulate Non-Genuine Bill (Triggers "Not Genuine – Please Retry")</span>
                    </button>
                  </div>
                </div>

                {/* Finish Early / Installment Action Button if cash inserted */}
                {totalInserted > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] text-gray-600 font-semibold">
                      Inserted: <strong className="text-emerald-700 font-mono">₱{fmt(totalInserted)}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => triggerPaymentProcess(totalInserted)}
                      className="py-1.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-md active:scale-95 transition-all flex items-center gap-1"
                    >
                      <span>Apply ₱{fmt(totalInserted)} & Finish</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Processing State */}
                {isInserting && (
                  <div className="mt-1.5 py-1.5 px-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-bold flex items-center justify-center gap-1.5 animate-pulse">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
                    <span>Validating Banknote Authenticity & TB74 Optical Sensors…</span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Notes */}
            <div className="pt-1 border-t border-[#e0d8c0] flex items-center justify-between text-[10px] text-gray-500">
              <span className="italic">
                {paymentMode === "EXACT"
                  ? "Exact Payment: TB74 Bill Acceptor automatically rejects any bill exceeding the balance."
                  : "Credit Excess: Overpayment is credited to your student account."}
              </span>
              <button
                onClick={() => handleInsertBill(feeBalance - totalInserted > 0 ? feeBalance - totalInserted : 20, true)}
                className="text-emerald-700 font-bold hover:underline"
              >
                + Quick Insert Exact (₱{fmt(Math.max(0, feeBalance - totalInserted))})
              </button>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            BOX 7 – PRINTING RECEIPT
            • Screen Display
            • Printing Receipt
            • Please Wait
        ───────────────────────────────────────────────────────────── */}
        {currentStep === "PRINTING_RECEIPT" && (
          <div className="flex-1 bg-[#faf6ed] rounded-2xl border-2 border-[#d0c090] shadow-lg p-4 flex flex-col items-center justify-center text-center overflow-hidden">
            <div className="max-w-md w-full flex flex-col items-center justify-center gap-3">
              {/* Animated Printer Icon */}
              <div className="w-16 h-16 rounded-2xl bg-amber-400 text-gray-900 flex items-center justify-center shadow-md border-3 border-amber-300 relative">
                <Printer className="w-8 h-8 animate-pulse text-gray-950" />
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black shadow">
                  <Check className="w-3 h-3" />
                </div>
              </div>

              {/* Title & Prompt */}
              <div>
                <span className="text-[9px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full mb-1 inline-block">
                  Box 7 – Official Receipt
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-0.5">
                  Printing Receipt
                </h1>
                <p className="text-sm font-bold text-amber-800 animate-pulse">
                  Please Wait
                </p>
              </div>

              {/* Animated Mechanical Printer Feed Paper Effect */}
              <div className="w-full max-w-xs bg-white rounded-t-xl border-2 border-b-3 border-dashed border-gray-300 p-3 shadow-md text-left text-[11px] font-mono space-y-1 animate-receipt">
                <div className="text-center font-black border-b pb-1 text-gray-800 text-xs">
                  ASAPS OFFICIAL RECEIPT
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>SAVING TRANSACTION:</span>
                  <span className="text-emerald-600 font-bold">SAVED ✓</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>UPDATING BALANCE:</span>
                  <span className="text-emerald-600 font-bold">UPDATED ✓</span>
                </div>
                {paymentResult?.excess_to_credits > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>CREDITING EXCESS:</span>
                    <span className="text-sky-600 font-bold">+₱{fmt(paymentResult.excess_to_credits)} ✓</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-500">
                  <span>THERMAL PRINT:</span>
                  <span className="text-amber-600 font-bold animate-pulse">PRINTING…</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-xs bg-gray-200 h-2.5 rounded-full overflow-hidden shadow-inner">
                <div
                  className="h-full bg-amber-500 transition-all duration-300 rounded-full"
                  style={{ width: `${printProgress}%` }}
                />
              </div>

              <p className="text-[10px] text-gray-500 italic max-w-sm">
                After payment is accepted, the system saves the transaction, updates balance, and prints receipt.
              </p>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            BOX 8 – PAYMENT SUCCESSFULLY
            • Screen Display
            • Payment Successfully
            • Amount Paid
            • Applied to Fee
            • Student Credit
            • New Balance
            • Next
        ───────────────────────────────────────────────────────────── */}
        {currentStep === "PAYMENT_SUCCESS" && (
          <div className="flex-1 bg-[#faf6ed] rounded-2xl border-2 border-[#d0c090] shadow-lg p-2.5 sm:p-3 md:p-4 flex flex-col justify-between overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#e0d8c0]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded">
                      Box 8
                    </span>
                    <span className="text-[10px] font-bold text-gray-500">Screen Display</span>
                  </div>
                  <h1 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                    Payment Successfully
                  </h1>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[9px] font-bold text-gray-500 uppercase">OR Number:</span>
                <p className="text-xs sm:text-sm font-black font-mono text-gray-900">{paymentResult?.receipt_number}</p>
              </div>
            </div>

            {/* Middle: Released Thermal Receipt & Itemized Breakdown */}
            <div className="flex-1 grid grid-cols-12 gap-3 items-center my-1 max-w-4xl mx-auto w-full">
              {/* Left Column: 4 Summary Breakdown Cards */}
              <div className="col-span-5 grid grid-cols-2 gap-2">
                <div className="bg-emerald-50 rounded-xl p-2.5 border-2 border-emerald-300 shadow-xs">
                  <p className="text-[9px] font-extrabold text-emerald-800 uppercase tracking-wide leading-none">
                    Amount Paid
                  </p>
                  <p className="text-lg sm:text-xl font-black text-emerald-700 font-mono mt-1 leading-none">
                    ₱{fmt(paymentResult?.amount_paid || totalInserted)}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-2.5 border-2 border-[#d0c090] shadow-xs">
                  <p className="text-[9px] font-extrabold text-gray-600 uppercase tracking-wide leading-none">
                    Applied to Fee
                  </p>
                  <p className="text-lg sm:text-xl font-black text-gray-900 font-mono mt-1 leading-none">
                    ₱{fmt(paymentResult?.amount_applied ?? paymentResult?.amount_paid)}
                  </p>
                </div>

                <div className="bg-sky-50 rounded-xl p-2.5 border-2 border-sky-300 shadow-xs">
                  <p className="text-[9px] font-extrabold text-sky-800 uppercase tracking-wide leading-none">
                    Student Credit Added
                  </p>
                  <p className="text-lg sm:text-xl font-black text-sky-700 font-mono mt-1 leading-none">
                    ₱{fmt(paymentResult?.excess_to_credits ?? 0)}
                  </p>
                </div>

                <div className="bg-amber-50 rounded-xl p-2.5 border-2 border-amber-300 shadow-xs">
                  <p className="text-[9px] font-extrabold text-amber-800 uppercase tracking-wide leading-none">
                    New Fee Balance
                  </p>
                  <p className="text-lg sm:text-xl font-black text-amber-900 font-mono mt-1 leading-none">
                    ₱{fmt(paymentResult?.new_balance ?? 0)}
                  </p>
                </div>

                {/* Total Credit Balance Footer inside left column */}
                <div className="col-span-2 bg-[#faf6ed] rounded-xl p-2 border border-[#d0c090] flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-600">Total Student Credits:</span>
                  <span className="font-mono font-black text-sky-800">₱{fmt(paymentResult?.new_credits ?? student?.credits)}</span>
                </div>
              </div>

              {/* Right Column: Physical Thermal Receipt Dispensed Preview */}
              <div className="col-span-7 flex flex-col items-center">
                <div className="w-full max-w-sm bg-white rounded-xl p-3 sm:p-3.5 border-2 border-gray-300 shadow-md font-mono text-[11px] space-y-1 text-gray-800 relative">
                  {/* Jagged / dotted receipt header */}
                  <div className="text-center border-b border-dashed border-gray-300 pb-1.5">
                    <p className="font-black text-xs tracking-tight text-gray-950">ASAPS OFFICIAL RECEIPT</p>
                    <p className="text-[9px] text-gray-500 font-sans">Automatic School Account Payment System</p>
                    <p className="text-[10px] font-bold text-amber-700 mt-0.5">OR #: {paymentResult?.receipt_number}</p>
                    <p className="text-[8px] text-gray-400 font-sans">
                      {paymentResult?.created_at ? new Date(paymentResult.created_at).toLocaleString("en-PH") : new Date().toLocaleString("en-PH")}
                    </p>
                  </div>

                  <div className="space-y-0.5 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Student:</span>
                      <span className="font-bold text-gray-900">{paymentResult?.student_name || student?.full_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Grade & Sec:</span>
                      <span className="font-bold text-gray-900">{paymentResult?.grade_section || `${student?.grade} - ${student?.section}`}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Fee:</span>
                      <span className="font-bold text-gray-900">{paymentResult?.fee_name || selectedFee?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Payment Mode:</span>
                      <span className="font-bold text-gray-800">{paymentMode === "EXACT" ? "EXACT PAYMENT" : "CREDIT EXCESS"}</span>
                    </div>
                  </div>

                  <div className="border-t border-b border-dashed border-gray-300 py-1.5 my-1 space-y-0.5 text-[10px]">
                    <div className="flex justify-between font-black text-[11px]">
                      <span>AMOUNT PAID:</span>
                      <span className="text-emerald-700">₱{fmt(paymentResult?.amount_paid || totalInserted)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[10px]">
                      <span>APPLIED TO FEE:</span>
                      <span>₱{fmt(paymentResult?.amount_applied ?? paymentResult?.amount_paid)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[10px] text-sky-700">
                      <span>STUDENT CREDIT:</span>
                      <span>₱{fmt(paymentResult?.excess_to_credits ?? 0)}</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>NEW BALANCE:</span>
                      <span>₱{fmt(paymentResult?.new_balance ?? 0)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sky-800">
                      <span>TOTAL CREDITS:</span>
                      <span>₱{fmt(paymentResult?.new_credits ?? 0)}</span>
                    </div>
                  </div>

                  <p className="text-center text-[8px] text-gray-400 uppercase tracking-widest">
                    *** RECEIPT RELEASED ***
                  </p>
                </div>
              </div>
            </div>

            {/* Footer / Next Button */}
            <div className="pt-1.5 border-t border-[#e0d8c0] flex items-center justify-between">
              <span className="text-[10px] text-gray-500 italic">
                Official receipt released. Press Next to continue.
              </span>
              <button
                type="button"
                onClick={handleProceedToThankYou}
                className="py-2 px-6 rounded-xl font-black text-xs sm:text-sm text-gray-950 shadow-md active:scale-95 transition-all flex items-center gap-1.5"
                style={{ background: "#f5d020", border: "2px solid #d4b010" }}
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            BOX 9 – THANK YOU
            • Screen Display
            • Thank You
            • Thank You for Using ASAPS
            • Log Out
        ───────────────────────────────────────────────────────────── */}
        {currentStep === "THANK_YOU" && (
          <div className="flex-1 bg-[#faf6ed] rounded-2xl border-2 border-[#d0c090] shadow-lg p-4 sm:p-6 flex flex-col items-center justify-between text-center overflow-hidden">
            <div className="w-full flex items-center justify-between text-[10px] text-gray-500">
              <span className="font-bold bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider text-[9px]">
                Box 9 – Final Screen
              </span>
              <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#d0c090] font-bold text-gray-700 text-[10px]">
                <Clock className="w-3 h-3 text-amber-600" />
                <span>Auto-reset in {autoLogoutTimer}s</span>
              </div>
            </div>

            {/* Celebration Center Card */}
            <div className="max-w-md w-full flex flex-col items-center gap-2.5 my-auto">
              <div className="w-16 h-16 rounded-2xl bg-amber-400 text-gray-950 flex items-center justify-center text-3xl shadow-lg border-3 border-amber-300 animate-bounce">
                🎉
              </div>

              <div>
                <h1 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight mb-1">
                  Thank You
                </h1>
                <h2 className="text-base sm:text-lg font-extrabold text-amber-800">
                  Thank You for Using ASAPS
                </h2>
              </div>

              <div className="bg-white rounded-xl p-3 border border-[#d0c090] shadow-xs text-xs text-gray-600 leading-relaxed max-w-sm">
                Your payment transaction is finalized. Please take your printed official receipt.
              </div>

              {/* Log Out Button */}
              <button
                type="button"
                onClick={handleFinalLogout}
                className="w-full py-3 px-6 rounded-xl font-black text-sm sm:text-base text-white shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 bg-rose-500 hover:bg-rose-600"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>

            {/* Footer Explanation Note */}
            <div className="text-[10px] text-gray-500 italic">
              System clears session and returns to the Welcome Screen.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
