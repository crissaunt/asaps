"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  Users,
  FileSpreadsheet,
  Layers,
  LogOut,
  Search,
  Printer,
  DollarSign,
  TrendingUp,
  CreditCard,
  Loader2,
  Calendar,
  Filter,
  Plus,
  Edit2,
  Trash2,
  KeyRound,
  Eye,
  Ban,
  CheckCircle2,
  AlertTriangle,
  X,
  RefreshCw,
} from "lucide-react";

import {
  getDashboardSummary,
  getTransactions,
  getDailyReport,
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  resetStudentPin,
  getAdminFeeTypes,
  createFeeType,
  updateFeeType,
  deleteFeeType,
  createManualTransaction,
  voidTransaction,
  deleteTransaction,
} from "@/lib/api";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard, transactions, report, students, fee_types
  const [token, setToken] = useState("");
  const [adminName, setAdminName] = useState("Teacher Admin");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null); // { type: 'success' | 'error', message: '' }

  // Data states
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [students, setStudents] = useState([]);
  const [feeTypes, setFeeTypesList] = useState([]);
  const [dailyReport, setDailyReportData] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [paymentTypeFilter, setPaymentTypeFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [reportDateFilter, setReportDateFilter] = useState(new Date().toISOString().split("T")[0]);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentGradeFilter, setStudentGradeFilter] = useState("");
  const [feeSearch, setFeeSearch] = useState("");
  const [feeStatusFilter, setFeeStatusFilter] = useState("");

  // Modal states
  const [modalType, setModalType] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  // Form states
  const [studentForm, setStudentForm] = useState({
    first_name: "",
    last_name: "",
    lrn: "",
    qr_code: "",
    grade: "Grade 10",
    section: "",
    account_balance: 0,
    credits: 0,
    photo_url: "",
    initial_pin: "",
  });

  const [feeForm, setFeeForm] = useState({
    name: "",
    description: "",
    default_amount: 0,
    is_active: true,
  });

  const [txForm, setTxForm] = useState({
    student_id: "",
    fee_type_id: "",
    fee_name: "General Assessment",
    amount_paid: "",
    payment_type: "FULL_PAYMENT",
    notes: "",
  });

  const [pinForm, setPinForm] = useState({
    new_pin: "",
    clear_pin: false,
  });

  // Auth Guard
  useEffect(() => {
    const savedToken = localStorage.getItem("asaps_admin_token");
    const savedName = localStorage.getItem("asaps_admin_name");

    if (!savedToken) {
      router.push("/admin/login");
      return;
    }

    setToken(savedToken);
    if (savedName) setAdminName(savedName);
    loadDashboardData(savedToken);
  }, [router]);

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadDashboardData = async (authToken) => {
    setLoading(true);
    try {
      const [sumData, txData, stData, feeData, repData] = await Promise.all([
        getDashboardSummary(authToken),
        getTransactions(authToken, searchTerm, paymentTypeFilter, paymentStatusFilter),
        getStudents(authToken, studentSearch, studentGradeFilter),
        getAdminFeeTypes(authToken),
        getDailyReport(authToken, reportDateFilter),
      ]);

      setSummary(sumData);
      setTransactions(txData);
      setStudents(stData);
      setFeeTypesList(feeData);
      setDailyReportData(repData);
    } catch (err) {
      console.error("Dashboard error:", err);
      notify(err.message || "Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("asaps_admin_token");
    localStorage.removeItem("asaps_admin_name");
    router.push("/");
  };

  // ─── Filter Handlers ──────────────────────────────────────────────────────────

  const handleFilterTransactions = async () => {
    setLoading(true);
    try {
      const txData = await getTransactions(token, searchTerm, paymentTypeFilter, paymentStatusFilter);
      setTransactions(txData);
    } catch (err) {
      notify(err.message || "Error filtering transactions", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterStudents = async () => {
    try {
      const stData = await getStudents(token, studentSearch, studentGradeFilter);
      setStudents(stData);
    } catch (err) {
      notify(err.message || "Error searching students", "error");
    }
  };

  const handleFetchReport = async (dateStr) => {
    setReportDateFilter(dateStr);
    try {
      const repData = await getDailyReport(token, dateStr);
      setDailyReportData(repData);
    } catch (err) {
      notify(err.message || "Error fetching report", "error");
    }
  };

  // ─── Student CRUD Actions ───────────────────────────────────────────────────

  const openCreateStudentModal = () => {
    setStudentForm({
      first_name: "",
      last_name: "",
      lrn: "",
      qr_code: `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      grade: "Grade 10",
      section: "",
      account_balance: 0,
      credits: 0,
      photo_url: "",
      initial_pin: "123456",
    });
    setModalType("create_student");
  };

  const openEditStudentModal = (student) => {
    setSelectedItem(student);
    setStudentForm({
      first_name: student.first_name,
      last_name: student.last_name,
      lrn: student.lrn,
      qr_code: student.qr_code,
      grade: student.grade,
      section: student.section,
      account_balance: student.account_balance,
      credits: student.credits,
      photo_url: student.photo_url || "",
      initial_pin: "",
    });
    setModalType("edit_student");
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (modalType === "create_student") {
        await createStudent(token, studentForm);
        notify(`Student ${studentForm.first_name} ${studentForm.last_name} created successfully.`);
      } else if (modalType === "edit_student" && selectedItem) {
        await updateStudent(token, selectedItem.id, studentForm);
        notify(`Student updated successfully.`);
      }
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Operation failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!selectedItem) return;
    setActionLoading(true);
    try {
      await deleteStudent(token, selectedItem.id);
      notify(`Student record deleted.`);
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Failed to delete student", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPin = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setActionLoading(true);
    try {
      const pinToSet = pinForm.clear_pin ? null : pinForm.new_pin;
      const res = await resetStudentPin(token, selectedItem.id, pinToSet);
      notify(res.message || "PIN updated successfully.");
      setModalType(null);
    } catch (err) {
      notify(err.message || "Failed to reset PIN", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Fee Type CRUD Actions ──────────────────────────────────────────────────

  const openCreateFeeModal = () => {
    setFeeForm({
      name: "",
      description: "",
      default_amount: 0,
      is_active: true,
    });
    setModalType("create_fee");
  };

  const openEditFeeModal = (fee) => {
    setSelectedItem(fee);
    setFeeForm({
      name: fee.name,
      description: fee.description || "",
      default_amount: fee.default_amount,
      is_active: fee.is_active,
    });
    setModalType("edit_fee");
  };

  const handleSaveFeeType = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (modalType === "create_fee") {
        await createFeeType(token, feeForm);
        notify(`Fee category "${feeForm.name}" created.`);
      } else if (modalType === "edit_fee" && selectedItem) {
        await updateFeeType(token, selectedItem.id, feeForm);
        notify(`Fee category updated.`);
      }
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Operation failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteFeeType = async () => {
    if (!selectedItem) return;
    setActionLoading(true);
    try {
      await deleteFeeType(token, selectedItem.id);
      notify(`Fee category deleted.`);
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Failed to delete category", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered fee types list
  const filteredFeeTypes = feeTypes.filter((fee) => {
    const matchesSearch =
      !feeSearch ||
      fee.name.toLowerCase().includes(feeSearch.toLowerCase()) ||
      (fee.description && fee.description.toLowerCase().includes(feeSearch.toLowerCase()));
    const matchesStatus =
      !feeStatusFilter ||
      (feeStatusFilter === "active" && fee.is_active) ||
      (feeStatusFilter === "inactive" && !fee.is_active);
    return matchesSearch && matchesStatus;
  });

  // ─── Transaction CRUD Actions ───────────────────────────────────────────────

  const openCreateTxModal = () => {
    setTxForm({
      student_id: students.length > 0 ? String(students[0].id) : "",
      fee_type_id: feeTypes.length > 0 ? String(feeTypes[0].id) : "",
      fee_name: feeTypes.length > 0 ? feeTypes[0].name : "General Assessment",
      amount_paid: "",
      payment_type: "FULL_PAYMENT",
      notes: "",
    });
    setModalType("create_tx");
  };

  const handleCreateTx = async (e) => {
    e.preventDefault();
    if (!txForm.student_id || !txForm.amount_paid) {
      notify("Please fill all required transaction fields", "error");
      return;
    }
    setActionLoading(true);
    try {
      await createManualTransaction(token, {
        student_id: parseInt(txForm.student_id, 10),
        fee_type_id: txForm.fee_type_id ? parseInt(txForm.fee_type_id, 10) : null,
        fee_name: txForm.fee_name,
        amount_paid: parseFloat(txForm.amount_paid),
        payment_type: txForm.payment_type,
        notes: txForm.notes,
      });
      notify("Transaction recorded successfully.");
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Transaction creation failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleVoidTx = async () => {
    if (!selectedItem) return;
    setActionLoading(true);
    try {
      await voidTransaction(token, selectedItem.id);
      notify(`Transaction #${selectedItem.receipt_number} voided. Student balance rolled back.`);
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Failed to void transaction", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTx = async () => {
    if (!selectedItem) return;
    setActionLoading(true);
    try {
      await deleteTransaction(token, selectedItem.id);
      notify(`Transaction record removed.`);
      setModalType(null);
      await loadDashboardData(token);
    } catch (err) {
      notify(err.message || "Failed to delete transaction", "error");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-slate-950 text-white font-sans selection:bg-cyan-500 selection:text-white select-none">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border text-xs font-bold animate-in fade-in slide-in-from-top-2 ${
            notification.type === "error"
              ? "bg-rose-950 border-rose-600 text-rose-200"
              : "bg-emerald-950 border-emerald-500 text-emerald-200"
          }`}
        >
          {notification.type === "error" ? (
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-2 opacity-60 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-48 bg-slate-900/95 border-r border-slate-800 p-3.5 flex flex-col justify-between shrink-0 h-full">
        <div>
          {/* Logo Header */}
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-cyan-500 flex items-center justify-center font-black text-slate-950 text-xs shadow-md shadow-cyan-500/30">
              A
            </div>
            <div>
              <h1 className="font-extrabold text-xs tracking-wider text-white">ASAPS ADMIN</h1>
              <p className="text-[8px] text-cyan-400 font-semibold uppercase tracking-widest">Control Panel</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "transactions", label: "Transactions", icon: Receipt },
              { id: "report", label: "Daily Report", icon: FileSpreadsheet },
              { id: "students", label: "Students", icon: Users },
              { id: "fee_types", label: "Fee Categories", icon: Layers },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 ${
                    isActive
                      ? "bg-cyan-600 text-white shadow-md shadow-cyan-600/30"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/80"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Admin User Info & Logout */}
        <div className="pt-3 border-t border-slate-800">
          <div className="mb-2">
            <p className="text-[9px] text-slate-400 font-bold uppercase">Logged in as:</p>
            <p className="text-[11px] font-extrabold text-white truncate">{adminName}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-bold text-[11px] active:scale-95 transition-all"
          >
            <LogOut className="w-3 h-3" />
            <span>LOGOUT</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 overflow-y-auto h-full flex flex-col">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-800 shrink-0">
          <div>
            <h2 className="text-xl font-black text-white capitalize">{activeTab.replace("_", " ")}</h2>
            <p className="text-slate-400 text-[10px] mt-0.5">Santiago NHS Automated Assessment Payment System</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => loadDashboardData(token)}
              disabled={loading}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all active:scale-95"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-cyan-400" : ""}`} />
            </button>
            <button
              onClick={() => router.push("/")}
              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold transition-all active:scale-95"
            >
              Open Kiosk UI ↗
            </button>
          </div>
        </div>

        {loading && !summary ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-cyan-400 flex-1">
            <Loader2 className="w-7 h-7 animate-spin" />
            <span className="font-bold text-xs">Loading Data...</span>
          </div>
        ) : (
          <div className="flex-1 min-h-0 space-y-4">
            {/* ═══════════════════════════════════════════════════════════════
                TAB 1: DASHBOARD OVERVIEW
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === "dashboard" && summary && (
              <div className="space-y-4">
                {/* 4 Stat Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Today's Collection</span>
                      <DollarSign className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-xl font-black text-emerald-400">
                      ₱{summary.todays_collection.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                    </div>
                    <p className="text-[9px] text-slate-500 mt-1">Live daily kiosk collections</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Transactions</span>
                      <TrendingUp className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="text-xl font-black text-cyan-400">{summary.todays_transactions}</div>
                    <p className="text-[9px] text-slate-500 mt-1">Successful payments today</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Total Students</span>
                      <Users className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="text-xl font-black text-blue-400">{summary.total_students}</div>
                    <p className="text-[9px] text-slate-500 mt-1">Registered student accounts</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Unpaid Balance</span>
                      <CreditCard className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-xl font-black text-amber-400">
                      ₱{summary.unpaid_balance.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                    </div>
                    <p className="text-[9px] text-slate-500 mt-1">Total remaining dues</p>
                  </div>
                </div>

                {/* Quick Action + Recent Transactions */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-extrabold text-sm text-white">Recent Transactions</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={openCreateTxModal}
                        className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 active:scale-95"
                      >
                        <Plus className="w-3 h-3" /> Record Payment
                      </button>
                      <button
                        onClick={() => setActiveTab("transactions")}
                        className="text-xs text-cyan-400 hover:underline font-bold"
                      >
                        View All →
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase tracking-wider">
                        <tr>
                          <th className="p-2.5 rounded-l-lg">OR Number</th>
                          <th className="p-2.5">Student</th>
                          <th className="p-2.5">Fee Category</th>
                          <th className="p-2.5">Amount</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5 rounded-r-lg">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 font-medium">
                        {summary.recent_transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-800/50">
                            <td className="p-2.5 font-mono font-bold text-cyan-400">{tx.receipt_number}</td>
                            <td className="p-2.5 font-bold text-white">{tx.student_name}</td>
                            <td className="p-2.5">{tx.fee_name}</td>
                            <td className="p-2.5 font-bold text-emerald-400">₱{tx.amount_paid.toFixed(2)}</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  tx.payment_status === "CANCELLED"
                                    ? "bg-rose-950 text-rose-400 border border-rose-600/40"
                                    : tx.payment_type === "FULL_PAYMENT"
                                    ? "bg-emerald-950 text-emerald-400 border border-emerald-500/40"
                                    : "bg-amber-950 text-amber-400 border border-amber-500/40"
                                }`}
                              >
                                {tx.payment_status === "CANCELLED" ? "VOIDED" : tx.payment_type}
                              </span>
                            </td>
                            <td className="p-2.5 text-[10px] text-slate-400">
                              {new Date(tx.created_at).toLocaleDateString("en-PH")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                TAB 2: TRANSACTIONS CRUD
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === "transactions" && (
              <div className="space-y-3">
                {/* Search & Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search student, LRN, OR#..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleFilterTransactions()}
                        className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <select
                      value={paymentTypeFilter}
                      onChange={(e) => setPaymentTypeFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="">All Types</option>
                      <option value="FULL_PAYMENT">FULL_PAYMENT</option>
                      <option value="INSTALLMENT">INSTALLMENT</option>
                    </select>
                    <select
                      value={paymentStatusFilter}
                      onChange={(e) => setPaymentStatusFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="">All Statuses</option>
                      <option value="SUCCESS">SUCCESS</option>
                      <option value="CANCELLED">CANCELLED / VOID</option>
                    </select>
                    <button
                      onClick={handleFilterTransactions}
                      className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 active:scale-95"
                    >
                      <Filter className="w-3 h-3" />
                      <span>Filter</span>
                    </button>
                  </div>
                  <button
                    onClick={openCreateTxModal}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 active:scale-95 shadow-md shadow-emerald-600/30 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Record Payment</span>
                  </button>
                </div>

                {/* Transactions Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase">
                        <tr>
                          <th className="p-2.5 rounded-l-lg">OR Number</th>
                          <th className="p-2.5">Student</th>
                          <th className="p-2.5">Fee Category</th>
                          <th className="p-2.5">Paid</th>
                          <th className="p-2.5">Applied</th>
                          <th className="p-2.5">Credits</th>
                          <th className="p-2.5">Balance</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5 rounded-r-lg text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-800/40">
                            <td className="p-2.5 font-mono font-bold text-cyan-400">{tx.receipt_number}</td>
                            <td className="p-2.5 font-bold text-white">{tx.student_name}</td>
                            <td className="p-2.5">{tx.fee_name}</td>
                            <td className="p-2.5 font-bold text-emerald-400">₱{tx.amount_paid.toFixed(2)}</td>
                            <td className="p-2.5 text-slate-300">₱{tx.amount_applied.toFixed(2)}</td>
                            <td className="p-2.5 text-emerald-400 font-bold">₱{tx.excess_to_credits.toFixed(2)}</td>
                            <td className="p-2.5 font-bold text-amber-400">₱{tx.new_balance.toFixed(2)}</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  tx.payment_status === "CANCELLED"
                                    ? "bg-rose-950 text-rose-400 border border-rose-600/40"
                                    : tx.payment_type === "FULL_PAYMENT"
                                    ? "bg-emerald-950 text-emerald-300 border border-emerald-600/40"
                                    : "bg-amber-950 text-amber-300 border border-amber-600/40"
                                }`}
                              >
                                {tx.payment_status === "CANCELLED" ? "VOIDED" : tx.payment_type}
                              </span>
                            </td>
                            <td className="p-2.5">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => {
                                    setSelectedItem(tx);
                                    setModalType("view_tx");
                                  }}
                                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400"
                                  title="View Receipt"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {tx.payment_status !== "CANCELLED" && (
                                  <button
                                    onClick={() => {
                                      setSelectedItem(tx);
                                      setModalType("void_tx");
                                    }}
                                    className="p-1 rounded-lg bg-slate-800 hover:bg-amber-950 text-amber-400"
                                    title="Void Transaction"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setSelectedItem(tx);
                                    setModalType("delete_tx");
                                  }}
                                  className="p-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400"
                                  title="Delete Record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                TAB 3: DAILY COLLECTION REPORT
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === "report" && dailyReport && (
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold">Select Date:</span>
                    <input
                      type="date"
                      value={reportDateFilter}
                      onChange={(e) => handleFetchReport(e.target.value)}
                      className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500 font-mono"
                    />
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all active:scale-95 flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PRINT REPORT</span>
                  </button>
                </div>

                {/* Printable Report Layout */}
                <div className="printable-area bg-white text-slate-950 p-6 rounded-2xl shadow-xl font-sans">
                  <div className="border-b-2 border-slate-900 pb-3 mb-4 flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-black text-slate-950">DAILY COLLECTION REPORT</h2>
                      <p className="text-[10px] text-slate-600 font-bold uppercase">Santiago NHS · ASAPS Kiosk #01</p>
                      <p className="text-xs font-extrabold text-cyan-700 mt-0.5">Date: {dailyReport.report_date}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-500 font-bold">TOTAL TRANSACTIONS</p>
                      <p className="text-lg font-black text-slate-950">{dailyReport.total_transactions}</p>
                      <p className="text-[10px] text-slate-500 font-bold mt-0.5">TOTAL COLLECTION</p>
                      <p className="text-lg font-black text-emerald-600">
                        ₱{dailyReport.total_collection.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  <table className="w-full text-left text-xs text-slate-900">
                    <thead className="bg-slate-100 text-slate-700 uppercase font-extrabold border-y border-slate-300">
                      <tr>
                        <th className="p-2">OR Number</th>
                        <th className="p-2">Student Name</th>
                        <th className="p-2">Grade & Section</th>
                        <th className="p-2">Fee Category</th>
                        <th className="p-2 text-right">Amount Paid</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {dailyReport.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="p-2 font-mono font-bold">{tx.receipt_number}</td>
                          <td className="p-2 font-bold">{tx.student_name}</td>
                          <td className="p-2">{tx.grade_section}</td>
                          <td className="p-2">{tx.fee_name}</td>
                          <td className="p-2 text-right font-bold text-emerald-700">₱{tx.amount_paid.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                TAB 4: STUDENTS CRUD
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === "students" && (
              <div className="space-y-3">
                {/* Search & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search student by name, LRN, QR..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleFilterStudents()}
                        className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <select
                      value={studentGradeFilter}
                      onChange={(e) => setStudentGradeFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="">All Grades</option>
                      <option value="Grade 7">Grade 7</option>
                      <option value="Grade 8">Grade 8</option>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 12">Grade 12</option>
                    </select>
                    <button
                      onClick={handleFilterStudents}
                      className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 active:scale-95"
                    >
                      <Filter className="w-3 h-3" />
                      <span>Search</span>
                    </button>
                  </div>
                  <button
                    onClick={openCreateStudentModal}
                    className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 active:scale-95 shadow-md shadow-cyan-600/30 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Student</span>
                  </button>
                </div>

                {/* Students Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase">
                        <tr>
                          <th className="p-2.5 rounded-l-lg">Student</th>
                          <th className="p-2.5">LRN</th>
                          <th className="p-2.5">QR Code</th>
                          <th className="p-2.5">Grade & Section</th>
                          <th className="p-2.5">Balance</th>
                          <th className="p-2.5">Credits</th>
                          <th className="p-2.5 rounded-r-lg text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {students.map((st) => (
                          <tr key={st.id} className="hover:bg-slate-800/40">
                            <td className="p-2.5 font-bold text-white flex items-center gap-2.5">
                              <img
                                src={st.photo_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop"}
                                alt={st.full_name}
                                className="w-7 h-7 rounded-full object-cover border border-cyan-500/40 shrink-0"
                              />
                              <span className="truncate">{st.full_name}</span>
                            </td>
                            <td className="p-2.5 font-mono text-[11px]">{st.lrn}</td>
                            <td className="p-2.5 font-mono text-[11px] text-cyan-400">{st.qr_code}</td>
                            <td className="p-2.5">{st.grade} - {st.section}</td>
                            <td className="p-2.5 font-bold text-amber-400">₱{st.account_balance.toFixed(2)}</td>
                            <td className="p-2.5 font-bold text-emerald-400">₱{st.credits.toFixed(2)}</td>
                            <td className="p-2.5">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => openEditStudentModal(st)}
                                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400"
                                  title="Edit Student"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedItem(st);
                                    setPinForm({ new_pin: "123456", clear_pin: false });
                                    setModalType("reset_pin");
                                  }}
                                  className="p-1 rounded-lg bg-slate-800 hover:bg-amber-950 text-amber-400"
                                  title="Reset Student PIN"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedItem(st);
                                    setModalType("delete_student");
                                  }}
                                  className="p-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400"
                                  title="Delete Student"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════
                TAB 5: FEE CATEGORIES CRUD (TABLE FORMAT)
            ════════════════════════════════════════════════════════════════ */}
            {activeTab === "fee_types" && (
              <div className="space-y-3">
                {/* Search & Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search category name or description..."
                        value={feeSearch}
                        onChange={(e) => setFeeSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <select
                      value={feeStatusFilter}
                      onChange={(e) => setFeeStatusFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
                    >
                      <option value="">All Statuses</option>
                      <option value="active">Active Only</option>
                      <option value="inactive">Inactive Only</option>
                    </select>
                  </div>
                  <button
                    onClick={openCreateFeeModal}
                    className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs flex items-center gap-1 active:scale-95 shadow-md shadow-cyan-600/30 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Category</span>
                  </button>
                </div>

                {/* Fee Categories Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase">
                        <tr>
                          <th className="p-2.5 rounded-l-lg">Category Name</th>
                          <th className="p-2.5">Description</th>
                          <th className="p-2.5">Default Amount</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5 rounded-r-lg text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {filteredFeeTypes.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-slate-500">
                              No fee categories found matching criteria.
                            </td>
                          </tr>
                        ) : (
                          filteredFeeTypes.map((fee) => (
                            <tr key={fee.id} className="hover:bg-slate-800/40">
                              <td className="p-2.5 font-bold text-white flex items-center gap-2">
                                <div className="w-6 h-6 rounded-lg bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center font-black text-[10px]">
                                  {fee.name.charAt(0)}
                                </div>
                                <span>{fee.name}</span>
                              </td>
                              <td className="p-2.5 text-slate-400 max-w-xs truncate">
                                {fee.description || <span className="italic text-slate-600">No description</span>}
                              </td>
                              <td className="p-2.5 font-bold text-emerald-400 text-sm">
                                ₱{fee.default_amount.toFixed(2)}
                              </td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                    fee.is_active
                                      ? "bg-emerald-950 text-emerald-400 border border-emerald-500/40"
                                      : "bg-slate-800 text-slate-400 border border-slate-700"
                                  }`}
                                >
                                  {fee.is_active ? "ACTIVE" : "INACTIVE"}
                                </span>
                              </td>
                              <td className="p-2.5">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => openEditFeeModal(fee)}
                                    className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400"
                                    title="Edit Category"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedItem(fee);
                                      setModalType("delete_fee");
                                    }}
                                    className="p-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400"
                                    title="Delete Category"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════════════
          MODALS
      ════════════════════════════════════════════════════════════════ */}

      {/* Modal 1: Create / Edit Student */}
      {(modalType === "create_student" || modalType === "edit_student") && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-lg w-full shadow-2xl text-white">
            <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-base text-white">
                {modalType === "create_student" ? "Add New Student" : `Edit Student: ${selectedItem?.full_name}`}
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={studentForm.first_name}
                    onChange={(e) => setStudentForm({ ...studentForm, first_name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={studentForm.last_name}
                    onChange={(e) => setStudentForm({ ...studentForm, last_name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">LRN (12 digits) *</label>
                  <input
                    type="text"
                    required
                    value={studentForm.lrn}
                    onChange={(e) => setStudentForm({ ...studentForm, lrn: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">QR Code Key</label>
                  <input
                    type="text"
                    value={studentForm.qr_code}
                    onChange={(e) => setStudentForm({ ...studentForm, qr_code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Grade Level *</label>
                  <select
                    value={studentForm.grade}
                    onChange={(e) => setStudentForm({ ...studentForm, grade: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Grade 7">Grade 7</option>
                    <option value="Grade 8">Grade 8</option>
                    <option value="Grade 9">Grade 9</option>
                    <option value="Grade 10">Grade 10</option>
                    <option value="Grade 11">Grade 11</option>
                    <option value="Grade 12">Grade 12</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Section *</label>
                  <input
                    type="text"
                    required
                    value={studentForm.section}
                    onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value })}
                    placeholder="e.g. Einstein / Newton"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Account Balance (₱)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={studentForm.account_balance}
                    onChange={(e) => setStudentForm({ ...studentForm, account_balance: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Credits (₱)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={studentForm.credits}
                    onChange={(e) => setStudentForm({ ...studentForm, credits: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {modalType === "create_student" && (
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Initial 6-Digit PIN (Default: 123456)</label>
                  <input
                    type="password"
                    maxLength={6}
                    value={studentForm.initial_pin}
                    onChange={(e) => setStudentForm({ ...studentForm, initial_pin: e.target.value })}
                    placeholder="123456"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalType === "create_student" ? "Create Student" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Reset PIN */}
      {modalType === "reset_pin" && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-white">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-sm text-white">Reset Student PIN</h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-3">
              Reset PIN for <strong className="text-white">{selectedItem.full_name}</strong> ({selectedItem.lrn})
            </p>

            <form onSubmit={handleResetPin} className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pinForm.clear_pin}
                    onChange={(e) => setPinForm({ ...pinForm, clear_pin: e.target.checked })}
                    className="rounded text-cyan-600 focus:ring-0"
                  />
                  <span>Prompt student for first-time PIN setup on next scan</span>
                </label>
              </div>

              {!pinForm.clear_pin && (
                <div>
                  <label className="block text-slate-400 font-bold mb-1">New 6-Digit PIN</label>
                  <input
                    type="password"
                    maxLength={6}
                    required
                    value={pinForm.new_pin}
                    onChange={(e) => setPinForm({ ...pinForm, new_pin: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1.5"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save PIN</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Delete Confirmation */}
      {(modalType === "delete_student" || modalType === "delete_fee" || modalType === "delete_tx") && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-800/80 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-white">
            <div className="flex items-center gap-2.5 text-rose-400 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-extrabold text-sm">Confirm Deletion</h3>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Are you sure you want to delete this record? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={
                  modalType === "delete_student"
                    ? handleDeleteStudent
                    : modalType === "delete_fee"
                    ? handleDeleteFeeType
                    : handleDeleteTx
                }
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Void Transaction Confirmation */}
      {modalType === "void_tx" && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-800/80 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-white">
            <div className="flex items-center gap-2.5 text-amber-400 mb-2">
              <Ban className="w-5 h-5" />
              <h3 className="font-extrabold text-sm">Void Transaction</h3>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Voiding transaction <strong className="text-cyan-400 font-mono">#{selectedItem.receipt_number}</strong> will
              automatically roll back the student's applied balance and credits.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleVoidTx}
                className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Void</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 5: Create / Edit Fee Type */}
      {(modalType === "create_fee" || modalType === "edit_fee") && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-md w-full shadow-2xl text-white">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-base text-white">
                {modalType === "create_fee" ? "Add Fee Category" : `Edit Fee: ${selectedItem?.name}`}
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFeeType} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={feeForm.name}
                  onChange={(e) => setFeeForm({ ...feeForm, name: e.target.value })}
                  placeholder="e.g. Science Laboratory Fee"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={feeForm.description}
                  onChange={(e) => setFeeForm({ ...feeForm, description: e.target.value })}
                  placeholder="Details regarding this assessment fee..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Default Amount (₱) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={feeForm.default_amount}
                    onChange={(e) => setFeeForm({ ...feeForm, default_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={feeForm.is_active}
                      onChange={(e) => setFeeForm({ ...feeForm, is_active: e.target.checked })}
                      className="rounded text-cyan-600 focus:ring-0"
                    />
                    <span className="font-bold">Active Fee Category</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 6: Record Manual Transaction */}
      {modalType === "create_tx" && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-md w-full shadow-2xl text-white">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-base text-white">Record Manual Payment / Collection</h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTx} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Select Student *</label>
                <select
                  required
                  value={txForm.student_id}
                  onChange={(e) => setTxForm({ ...txForm, student_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500 font-medium"
                >
                  <option value="">-- Choose Student --</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name} ({st.grade} - {st.section}) · Due: ₱{st.account_balance.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Fee Category</label>
                <select
                  value={txForm.fee_type_id}
                  onChange={(e) => {
                    const selected = feeTypes.find((f) => String(f.id) === e.target.value);
                    setTxForm({
                      ...txForm,
                      fee_type_id: e.target.value,
                      fee_name: selected ? selected.name : "General Assessment",
                      amount_paid: selected ? String(selected.default_amount) : txForm.amount_paid,
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="">General Assessment</option>
                  {feeTypes.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (₱{f.default_amount.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Amount Paid (₱) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={txForm.amount_paid}
                    onChange={(e) => setTxForm({ ...txForm, amount_paid: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-bold text-emerald-400 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Payment Type</label>
                  <select
                    value={txForm.payment_type}
                    onChange={(e) => setTxForm({ ...txForm, payment_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="FULL_PAYMENT">FULL_PAYMENT</option>
                    <option value="INSTALLMENT">INSTALLMENT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Notes / Official Remarks</label>
                <input
                  type="text"
                  value={txForm.notes}
                  onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })}
                  placeholder="Cashier collection / walk-in payment notes"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Record & Apply</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 7: View Transaction Receipt */}
      {modalType === "view_tx" && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-950 rounded-3xl p-6 max-w-sm w-full shadow-2xl font-mono text-xs">
            <div className="text-center border-b border-dashed border-slate-400 pb-3 mb-3">
              <h3 className="font-black text-sm tracking-wider">SANTIAGO NATIONAL HIGH SCHOOL</h3>
              <p className="text-[10px] text-slate-600">Automated Student Assessment Payment System</p>
              <p className="font-bold text-xs mt-1 text-cyan-800">OFFICIAL RECEIPT</p>
            </div>

            <div className="space-y-1.5 text-[11px] mb-3">
              <div className="flex justify-between">
                <span className="text-slate-600">OR Number:</span>
                <span className="font-bold">{selectedItem.receipt_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Student:</span>
                <span className="font-bold">{selectedItem.student_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Grade & Sec:</span>
                <span>{selectedItem.grade_section}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Fee Category:</span>
                <span className="font-bold">{selectedItem.fee_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Date:</span>
                <span>{new Date(selectedItem.created_at).toLocaleString("en-PH")}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-400 pt-2 pb-2 space-y-1 text-[11px]">
              <div className="flex justify-between font-bold text-base text-slate-950">
                <span>AMOUNT PAID:</span>
                <span>₱{selectedItem.amount_paid.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Applied to Balance:</span>
                <span>₱{selectedItem.amount_applied.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Added to Credits:</span>
                <span>₱{selectedItem.excess_to_credits.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1">
                <span>Remaining Balance:</span>
                <span>₱{selectedItem.new_balance.toFixed(2)}</span>
              </div>
            </div>

            <div className="text-center text-[9px] text-slate-500 border-t border-dashed border-slate-400 pt-2 mt-2">
              Status: <strong className="uppercase">{selectedItem.payment_status}</strong> · {selectedItem.payment_type}
            </div>

            <div className="flex items-center gap-2 mt-4 pt-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={() => setModalType(null)}
                className="py-2 px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
