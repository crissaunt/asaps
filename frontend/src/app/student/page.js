"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStudentMe, getStudentFees, getStudentHistory } from "@/lib/api";
import StudentDashboardLayout from "@/components/student/StudentDashboardLayout";

export default function StudentPage() {
  const router = useRouter();
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem("student_token");
    if (!token) {
      router.replace("/");
      return;
    }

    async function load() {
      try {
        const [me, feesData, histData] = await Promise.all([
          getStudentMe(token),
          getStudentFees(token),
          getStudentHistory(token),
        ]);
        setStudent(me);
        setFees(feesData);
        setHistory(histData);
      } catch {
        sessionStorage.removeItem("student_token");
        router.replace("/");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem("student_token");
    router.push("/");
  };

  const handlePaymentDone = async () => {
    // Refresh fees & history after payment
    const token = sessionStorage.getItem("student_token");
    if (!token) return;
    try {
      const [feesData, histData, me] = await Promise.all([
        getStudentFees(token),
        getStudentHistory(token),
        getStudentMe(token),
      ]);
      setFees(feesData);
      setHistory(histData);
      setStudent(me);
    } catch {}
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f0ebe0]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-yellow-400 border-t-transparent animate-spin" />
          <p className="text-gray-600 font-semibold">Loading your account…</p>
        </div>
      </div>
    );
  }

  return (
    <StudentDashboardLayout
      student={student}
      fees={fees}
      history={history}
      onLogout={handleLogout}
      onPaymentDone={handlePaymentDone}
    />
  );
}
