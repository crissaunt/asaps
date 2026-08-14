const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "An unexpected network error occurred.");
  }

  return data;
}

// Student Kiosk API Functions
export async function scanQRCode(qrCode) {
  return request("/api/kiosk/scan", {
    method: "POST",
    body: JSON.stringify({ qr_code: qrCode }),
  });
}

export async function getFeeTypes() {
  return request("/api/kiosk/fee-types");
}

export async function validateBill(billAmount, isGenuine = true) {
  return request("/api/kiosk/validate-bill", {
    method: "POST",
    body: JSON.stringify({ bill_amount: billAmount, is_genuine: isGenuine }),
  });
}

export async function processPayment(studentId, amountPaid, feeTypeId = null) {
  return request("/api/kiosk/pay", {
    method: "POST",
    body: JSON.stringify({
      student_id: studentId,
      amount_paid: amountPaid,
      fee_type_id: feeTypeId,
    }),
  });
}

// Admin API Functions
export async function adminLogin(username, password) {
  return request("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function getAdminInfo(token) {
  return request("/api/admin/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getDashboardSummary(token) {
  return request("/api/admin/dashboard", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getTransactions(token, search = "", paymentType = "", paymentStatus = "") {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (paymentType) params.append("payment_type", paymentType);
  if (paymentStatus) params.append("payment_status", paymentStatus);

  const queryStr = params.toString() ? `?${params.toString()}` : "";
  return request(`/api/admin/transactions${queryStr}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getTransactionDetail(token, transactionId) {
  return request(`/api/admin/transactions/${transactionId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createManualTransaction(token, payload) {
  return request("/api/admin/transactions", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function voidTransaction(token, transactionId) {
  return request(`/api/admin/transactions/${transactionId}/void`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function deleteTransaction(token, transactionId) {
  return request(`/api/admin/transactions/${transactionId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getDailyReport(token, reportDate = "") {
  const queryStr = reportDate ? `?report_date=${reportDate}` : "";
  return request(`/api/admin/reports/daily${queryStr}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Admin Student CRUD
export async function getStudents(token, search = "", grade = "") {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (grade) params.append("grade", grade);

  const queryStr = params.toString() ? `?${params.toString()}` : "";
  return request(`/api/admin/students${queryStr}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createStudent(token, payload) {
  return request("/api/admin/students", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function updateStudent(token, studentId, payload) {
  return request(`/api/admin/students/${studentId}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function deleteStudent(token, studentId) {
  return request(`/api/admin/students/${studentId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function resetStudentPin(token, studentId, newPin = null) {
  return request(`/api/admin/students/${studentId}/reset-pin`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ new_pin: newPin }),
  });
}

// Admin Fee Types CRUD
export async function getAdminFeeTypes(token) {
  return request("/api/admin/fee-types", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createFeeType(token, payload) {
  return request("/api/admin/fee-types", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function updateFeeType(token, feeTypeId, payload) {
  return request(`/api/admin/fee-types/${feeTypeId}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function deleteFeeType(token, feeTypeId) {
  return request(`/api/admin/fee-types/${feeTypeId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ─── Student Portal API ───────────────────────────────────────────────────────

export async function studentScanQR(qrCode) {
  return request("/api/student/scan", {
    method: "POST",
    body: JSON.stringify({ qr_code: qrCode }),
  });
}

export async function studentSetupPassword(studentId, password) {
  return request("/api/student/setup-password", {
    method: "POST",
    body: JSON.stringify({ student_id: studentId, password }),
  });
}

export async function studentLogin(studentId, password) {
  return request("/api/student/login", {
    method: "POST",
    body: JSON.stringify({ student_id: studentId, password }),
  });
}

export async function getStudentMe(token) {
  return request(`/api/student/me?token=${encodeURIComponent(token)}`);
}

export async function getStudentFees(token) {
  return request(`/api/student/fees?token=${encodeURIComponent(token)}`);
}

export async function getStudentHistory(token) {
  return request(`/api/student/history?token=${encodeURIComponent(token)}`);
}

export async function payWithCredits(token, feeTypeId, amount) {
  return request("/api/student/pay-credits", {
    method: "POST",
    body: JSON.stringify({ token, fee_type_id: feeTypeId, amount }),
  });
}

export async function payWithCashSim(token, feeTypeId, amount) {
  return request("/api/student/pay-cash-sim", {
    method: "POST",
    body: JSON.stringify({ token, fee_type_id: feeTypeId, amount }),
  });
}

