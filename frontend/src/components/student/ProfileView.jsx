"use client";

function fmt(n) {
  return (n ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between py-3 border-b" style={{ borderColor: "#e8e0cc" }}>
      <span className="text-gray-500 text-sm">{label}</span>
      <span className="font-bold text-gray-900 text-sm text-right max-w-[60%]">{value}</span>
    </div>
  );
}

export default function ProfileView({ student }) {
  if (!student) return null;

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4" style={{ background: "#f5d020" }}>
        <h2 className="text-xl font-black text-gray-900">Profile</h2>
      </div>

      <div className="flex-1 px-6 py-6 overflow-y-auto">
        {/* Avatar */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-28 h-28 rounded-full overflow-hidden border-4 shadow-lg mb-3" style={{ borderColor: "#f5d020" }}>
            {student.photo_url ? (
              <img src={student.photo_url} alt={student.full_name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-yellow-100 flex items-center justify-center text-5xl font-black text-gray-500">
                {student.first_name?.[0]}
              </div>
            )}
          </div>
          <h3 className="text-2xl font-black text-gray-900">{student.full_name}</h3>
          <p className="text-gray-500 text-sm">{student.grade} — {student.section}</p>
        </div>

        {/* Info table */}
        <div className="rounded-xl overflow-hidden border p-4 bg-white shadow-sm" style={{ borderColor: "#e0d8c0" }}>
          <InfoRow label="LRN" value={student.lrn} />
          <InfoRow label="Grade & Section" value={`${student.grade} — ${student.section}`} />
          <InfoRow label="Account Balance" value={`₱ ${fmt(student.account_balance)}`} />
          <InfoRow label="Credits" value={`₱ ${fmt(student.credits)}`} />
        </div>

        {/* Balance cards */}
        <div className="grid grid-cols-2 gap-4 mt-5">
          <div className="rounded-xl p-4 text-center shadow" style={{ background: "#fff8e0", border: "2px solid #f5d020" }}>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Balance Due</p>
            <p className="text-2xl font-black text-gray-900">₱{fmt(student.account_balance)}</p>
          </div>
          <div className="rounded-xl p-4 text-center shadow" style={{ background: "#e0f8ff", border: "2px solid #90d0f0" }}>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Credits</p>
            <p className="text-2xl font-black text-blue-600">₱{fmt(student.credits)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
