"use client";

function fmt(n) {
  return (n ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-PH", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

const STATUS_COLOR = {
  SUCCESS: "#22c55e",
  REJECTED_BILL: "#ef4444",
  CANCELLED: "#9ca3af",
};

const TYPE_LABEL = {
  FULL_PAYMENT: "Full",
  INSTALLMENT: "Partial",
  CREDIT_PAYMENT: "Credits",
};

export default function HistoryView({ history }) {
  if (!history || history.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <div className="px-6 py-4" style={{ background: "#f5d020" }}>
          <h2 className="text-xl font-black text-gray-900">History</h2>
        </div>
        <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
          No transactions yet.
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4" style={{ background: "#f5d020" }}>
        <h2 className="text-xl font-black text-gray-900">History</h2>
      </div>

      <div className="flex-1 px-6 py-4 overflow-y-auto">
        <div className="rounded-xl overflow-hidden border" style={{ borderColor: "#e0d8c0" }}>
          {/* Header */}
          <div
            className="grid px-4 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider"
            style={{ background: "#f0ead8", gridTemplateColumns: "1.5fr 1fr 1fr 0.8fr 0.8fr" }}
          >
            <span>Date</span>
            <span>Receipt</span>
            <span>Fee</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Status</span>
          </div>

          {history.map((tx, i) => (
            <div key={tx.id}>
              <div
                className="grid px-4 py-3 text-sm items-center"
                style={{ gridTemplateColumns: "1.5fr 1fr 1fr 0.8fr 0.8fr" }}
              >
                <span className="text-gray-500 text-xs">{fmtDate(tx.created_at)}</span>
                <span className="font-mono text-xs text-gray-600">{tx.receipt_number}</span>
                <span className="text-gray-800 font-medium truncate pr-2">{tx.fee_name}</span>
                <span className="text-right font-mono font-bold text-gray-900">
                  ₱{fmt(tx.amount_paid)}
                </span>
                <span
                  className="text-right text-xs font-bold"
                  style={{ color: STATUS_COLOR[tx.payment_status] ?? "#666" }}
                >
                  {tx.payment_status === "SUCCESS" ? (TYPE_LABEL[tx.payment_type] ?? "Paid") : tx.payment_status}
                </span>
              </div>
              {i < history.length - 1 && (
                <div className="mx-4" style={{ borderTop: "1px solid #e8e0cc" }} />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
