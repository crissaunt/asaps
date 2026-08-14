"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { payWithCredits, payWithCashSim } from "@/lib/api";

function fmt(n) {
  return (n ?? 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const BILLS = [20, 50, 100, 200, 500, 1000];

export default function TransactionView({ student, fees, onPaymentDone }) {
  const router = useRouter();
  const [selectedFeeId, setSelectedFeeId] = useState(
    fees?.fees?.[0]?.fee_type_id ? String(fees.fees[0].fee_type_id) : ""
  );
  const [payMethod, setPayMethod] = useState(null); // null | "cash" | "credits"
  const [cashInserted, setCashInserted] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (
      (!selectedFeeId || !fees?.fees?.some((r) => String(r.fee_type_id) === String(selectedFeeId))) &&
      fees?.fees?.length > 0
    ) {
      setSelectedFeeId(String(fees.fees[0].fee_type_id));
    }
  }, [fees, selectedFeeId]);

  if (!fees) return <div className="p-8 text-gray-400">Loading fees…</div>;

  const { fees: rows, partial_payment, credits } = fees;

  const selectedFee = rows.find((r) => String(r.fee_type_id) === String(selectedFeeId)) ?? null;

  // What the table shows for the fee row
  const feeStatus = selectedFee ? selectedFee.status : "—";
  const feeAmount = selectedFee ? selectedFee.total_amount : 0;
  const partialPaid = selectedFee ? selectedFee.amount_paid : partial_payment;
  const totalDue = selectedFee ? selectedFee.remaining : fees.total_remaining;

  const resetPayment = () => {
    setPayMethod(null);
    setCashInserted(0);
    setError("");
  };

  const handleFeeChange = (e) => {
    setSelectedFeeId(e.target.value);
    resetPayment();
    setResult(null);
  };

  const handlePay = async () => {
    if (!selectedFee) { setError("Please select a fee first."); return; }
    const token = sessionStorage.getItem("student_token");
    const amount = payMethod === "cash" ? cashInserted : selectedFee.remaining;
    if (!amount || amount <= 0) { setError("Please insert at least one bill."); return; }
    setLoading(true);
    setError("");
    try {
      let res;
      if (payMethod === "credits") {
        res = await payWithCredits(token, selectedFee.fee_type_id, amount);
      } else {
        res = await payWithCashSim(token, selectedFee.fee_type_id, amount);
      }
      setResult(res);
      await onPaymentDone();
    } catch (err) {
      setError(err.message || "Payment failed.");
    } finally {
      setLoading(false);
    }
  };

  // ── Success receipt overlay ─────────────────────────────────────────────────
  if (result) {
    return (
      <div className="h-full flex flex-col">
        <div className="px-6 py-4 rounded-t-2xl" style={{ background: "#f5d020" }}>
          <h2 className="text-xl font-black text-gray-900">Transaction</h2>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 py-8">
          <div className="text-5xl">✅</div>
          <h3 className="text-xl font-black text-gray-900">Payment Successful!</h3>
          <p className="text-gray-500 text-sm">Receipt: {result.receipt_number}</p>
          <div
            className="w-full max-w-sm rounded-2xl p-5 text-sm space-y-3 border"
            style={{ background: "#faf6ed", borderColor: "#e0d8c0" }}
          >
            <div className="flex justify-between">
              <span className="text-gray-500">Fee</span>
              <span className="font-bold">{result.fee_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Amount Paid</span>
              <span className="font-bold text-green-600">₱ {fmt(result.amount_paid)}</span>
            </div>
            {result.excess_to_credits > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Added to Credits</span>
                <span className="font-bold text-blue-500">₱ {fmt(result.excess_to_credits)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t" style={{ borderColor: "#e0d8c0" }}>
              <span className="text-gray-500">New Balance</span>
              <span className="font-bold">₱ {fmt(result.new_balance)}</span>
            </div>
          </div>
          <button
            onClick={() => {
              setResult(null);
              setSelectedFeeId(fees?.fees?.[0]?.fee_type_id ? String(fees.fees[0].fee_type_id) : "");
              resetPayment();
            }}
            className="mt-2 px-8 py-3 rounded-xl font-black text-gray-900"
            style={{ background: "#f5d020", border: "2px solid #d4b010" }}
          >
            Pay Another Fee
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Yellow header */}
      <div className="px-5 py-3 shrink-0" style={{ background: "#f5d020" }}>
        <h2 className="text-lg font-black text-gray-900">Transaction</h2>
      </div>

      {/* White card body */}
      <div className="flex-1 flex flex-col mx-2.5 my-2.5 rounded-xl overflow-hidden border" style={{ background: "#fff", borderColor: "#e0d8c0" }}>

        {/* Subtitle */}
        <p className="px-3.5 pt-2 pb-1.5 text-xs text-gray-400">
          {student?.grade} – {student?.section} &nbsp;|&nbsp; {student?.lrn}
        </p>

        {/* Table header */}
        <div
          className="grid px-3.5 py-1.5 text-xs text-gray-400 border-b"
          style={{ gridTemplateColumns: "1fr 1fr 1fr", borderColor: "#e8e0cc" }}
        >
          <span>Name</span>
          <span>Status</span>
          <span className="text-right">Payment Fee</span>
        </div>

        {/* Fee row with inline dropdown */}
        <div
          className="grid px-3.5 py-2 items-center border-b"
          style={{ gridTemplateColumns: "1fr 1fr 1fr", borderColor: "#e8e0cc" }}
        >
          {/* Dropdown styled like the image */}
          <div className="relative inline-flex">
            <select
              value={selectedFeeId}
              onChange={handleFeeChange}
              className="appearance-none rounded border px-3 py-1 pr-8 text-xs sm:text-sm font-medium text-gray-800 outline-none cursor-pointer"
              style={{
                background: "#fff",
                borderColor: "#aaa",
                minWidth: "140px",
              }}
            >
              <option value="">Select fee…</option>
              {rows.map((r) => (
                <option
                  key={r.fee_type_id}
                  value={r.fee_type_id}
                >
                  {r.name}{r.remaining <= 0 ? " (Paid)" : r.amount_paid > 0 ? " (Partial)" : ""}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs">
              ▾
            </span>
          </div>

          <span className="text-xs sm:text-sm text-gray-600">{feeStatus}</span>
          <span className="text-right text-xs sm:text-sm font-mono text-gray-700">
            {selectedFee ? `₱ ${fmt(feeAmount)}` : "—"}
          </span>
        </div>

        {/* Partial payment row */}
        <div
          className="grid px-3.5 py-2 items-center border-b"
          style={{ gridTemplateColumns: "1fr 1fr 1fr", borderColor: "#e8e0cc" }}
        >
          <span className="text-xs sm:text-sm text-gray-600">Partial Payment</span>
          <span />
          <span className="text-right text-xs sm:text-sm font-mono text-gray-700">
            {selectedFee ? `₱ ${fmt(partialPaid)}` : "—"}
          </span>
        </div>

        {/* Total row */}
        <div
          className="grid px-3.5 py-2 items-center border-b"
          style={{ gridTemplateColumns: "1fr 1fr 1fr", borderColor: "#e8e0cc" }}
        >
          <span className="text-xs sm:text-sm font-black text-gray-900">Total Payment</span>
          <span />
          <span className="text-right text-xs sm:text-sm font-black font-mono text-gray-900">
            {selectedFee ? `₱ ${fmt(totalDue)}` : "—"}
          </span>
        </div>

        {/* Error message */}
        {error && (
          <p className="px-3.5 pt-1.5 text-red-500 text-xs font-semibold">{error}</p>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Pay button — bottom right */}
        <div className="px-3.5 pb-3 flex justify-end">
          <button
            onClick={() => {
              if (!selectedFee) { setError("Please select a fee first."); return; }
              if (selectedFee.remaining <= 0) { setError("This fee is already fully paid."); return; }
              setPayMethod("choose");
            }}
            disabled={!selectedFee || selectedFee?.remaining <= 0}
            className="px-6 py-2.5 rounded-xl font-black text-gray-900 text-sm active:scale-95 transition-all disabled:opacity-40"
            style={{ background: "#f5d020", border: "2px solid #d4b010" }}
          >
            {selectedFee && selectedFee.remaining <= 0
              ? "Fully Paid"
              : `Pay ${selectedFee ? `P${fmt(totalDue)}` : "—"}`}
          </button>
        </div>
      </div>

      {/* ── Payment method modal ── */}
      {payMethod && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div
            className="w-[380px] rounded-3xl shadow-2xl overflow-hidden"
            style={{ background: "#faf6ed", border: "2px solid #e0d8c0" }}
          >
            {payMethod === "choose" && (
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between pb-2 border-b border-[#e0d8c0] mb-3">
                  <div>
                    <h3 className="text-base font-black text-gray-900 leading-tight">
                      {selectedFee?.name}
                    </h3>
                    <p className="text-xs text-gray-500 font-medium">
                      Remaining Balance: <strong className="text-amber-800 font-mono">₱{fmt(selectedFee?.remaining)}</strong>
                    </p>
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                    Payment Mode
                  </span>
                </div>

                <p className="text-xs font-black text-gray-700 uppercase tracking-wider mb-2.5">
                  How would you like to pay?
                </p>

                <div className="flex flex-col gap-2.5">
                  {/* Mode 1: EXACT PAYMENT */}
                  <button
                    onClick={() => {
                      if (selectedFee) {
                        sessionStorage.setItem("transaction_fee", JSON.stringify({
                          ...selectedFee,
                          payment_mode: "EXACT",
                        }));
                      }
                      router.push("/transaction");
                    }}
                    className="p-3.5 rounded-2xl bg-white hover:bg-amber-50 border-2 border-[#d0c090] hover:border-amber-400 text-left shadow-xs active:scale-98 transition-all flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 font-black text-base flex items-center justify-center shrink-0 mt-0.5">
                      🔒
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-xs sm:text-sm text-gray-900 uppercase tracking-wide">
                          EXACT PAYMENT
                        </span>
                        <span className="text-[9px] font-bold bg-amber-200 text-amber-900 px-1.5 py-0.2 rounded">
                          Strict
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-gray-700 mt-0.5">
                        Insert ₱{fmt(selectedFee?.remaining)} or less
                      </p>
                      <p className="text-[10px] text-gray-500 italic leading-tight">
                        Excess bills will be rejected by the machine.
                      </p>
                    </div>
                  </button>

                  {/* Mode 2: CREDIT EXCESS */}
                  <button
                    onClick={() => {
                      if (selectedFee) {
                        sessionStorage.setItem("transaction_fee", JSON.stringify({
                          ...selectedFee,
                          payment_mode: "CREDIT_EXCESS",
                        }));
                      }
                      router.push("/transaction");
                    }}
                    className="p-3.5 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-300 hover:border-emerald-500 text-left shadow-xs active:scale-98 transition-all flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 font-black text-base flex items-center justify-center shrink-0 mt-0.5">
                      ✨
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-xs sm:text-sm text-gray-900 uppercase tracking-wide">
                          CREDIT EXCESS
                        </span>
                        <span className="text-[9px] font-bold bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded">
                          Recommended
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-gray-700 mt-0.5">
                        Insert ₱{fmt(selectedFee?.remaining)} or more
                      </p>
                      <p className="text-[10px] text-gray-500 italic leading-tight">
                        Excess money will become your student credit balance.
                      </p>
                    </div>
                  </button>

                  {/* Option 3: Use existing Student Credits (if available) */}
                  {credits > 0 && (
                    <button
                      onClick={() => setPayMethod("credits")}
                      className="p-2.5 rounded-xl bg-[#d0f0ff] hover:bg-[#bde8ff] border border-[#90d0f0] text-left text-xs font-bold text-sky-950 active:scale-98 transition-all flex items-center justify-between"
                    >
                      <span className="flex items-center gap-1.5">
                        <span>🪙</span>
                        <span>Pay Using Available Credits</span>
                      </span>
                      <span className="font-mono font-black text-sky-800">
                        ₱{fmt(credits)} avail.
                      </span>
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setPayMethod(null)}
                  className="w-full mt-3 py-2 rounded-xl text-gray-500 text-xs font-bold hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}

            {payMethod === "cash" && (
              <div className="p-7">
                <h3 className="text-lg font-black text-gray-900 mb-1">💵 Cash Payment</h3>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Amount due</span>
                  <span className="font-bold">P {fmt(selectedFee?.remaining)}</span>
                </div>
                <div className="flex justify-between text-sm mb-3">
                  <span className="text-gray-500">Inserted</span>
                  <span
                    className="text-xl font-black"
                    style={{ color: cashInserted >= (selectedFee?.remaining ?? 0) ? "#16a34a" : "#111" }}
                  >
                    P {fmt(cashInserted)}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full overflow-hidden mb-4" style={{ background: "#e8e0cc" }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (cashInserted / (selectedFee?.remaining || 1)) * 100)}%`,
                      background: cashInserted >= (selectedFee?.remaining ?? 0) ? "#22c55e" : "#f5d020",
                    }}
                  />
                </div>

                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Insert Bills</p>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {BILLS.map((b) => (
                    <button
                      key={b}
                      onClick={() => setCashInserted((p) => p + b)}
                      className="py-3 rounded-xl font-black text-gray-900 text-sm active:scale-95 transition-all"
                      style={{ background: "#f5d020", border: "2px solid #d4b010" }}
                    >
                      ₱{b}
                    </button>
                  ))}
                </div>
                <button onClick={() => setCashInserted(0)} className="text-xs text-gray-400 hover:text-red-400 mb-3 block">
                  ✕ Clear
                </button>

                {error && <p className="text-red-500 text-xs font-semibold mb-2">{error}</p>}

                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setPayMethod("choose")} className="py-3 rounded-xl font-bold text-gray-600 bg-gray-100">← Back</button>
                  <button
                    onClick={handlePay}
                    disabled={loading || cashInserted <= 0}
                    className="py-3 rounded-xl font-black text-gray-900 disabled:opacity-40"
                    style={{ background: "#f5d020", border: "2px solid #d4b010" }}
                  >
                    {loading ? "Processing…" : `Pay P${fmt(cashInserted)}`}
                  </button>
                </div>
              </div>
            )}

            {payMethod === "credits" && (
              <div className="p-7">
                <h3 className="text-lg font-black text-gray-900 mb-4">🪙 Pay with Credits</h3>
                <div className="rounded-xl p-4 space-y-3 text-sm border mb-4" style={{ borderColor: "#e0d8c0", background: "#fff" }}>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Amount due</span>
                    <span className="font-bold">P {fmt(selectedFee?.remaining)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Credits available</span>
                    <span className="font-bold text-blue-500">P {fmt(credits)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t" style={{ borderColor: "#e0d8c0" }}>
                    <span className="text-gray-500">Credits after</span>
                    <span className="font-bold">P {fmt(credits - (selectedFee?.remaining ?? 0))}</span>
                  </div>
                </div>

                {error && <p className="text-red-500 text-xs font-semibold mb-2">{error}</p>}

                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setPayMethod("choose")} className="py-3 rounded-xl font-bold text-gray-600 bg-gray-100">← Back</button>
                  <button
                    onClick={handlePay}
                    disabled={loading}
                    className="py-3 rounded-xl font-black text-gray-900 disabled:opacity-40"
                    style={{ background: "#d0f0ff", border: "2px solid #90d0f0" }}
                  >
                    {loading ? "Processing…" : "Confirm"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
