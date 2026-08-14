"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import WelcomeScreen from "@/components/kiosk/WelcomeScreen";
import PinPadModal from "@/components/kiosk/PinPadModal";
import { studentScanQR } from "@/lib/api";

export default function LandingPage() {
  const router = useRouter();
  const [pinStudent, setPinStudent] = useState(null); // { student_id, full_name, needs_setup }
  const [showPinModal, setShowPinModal] = useState(false);

  const handleLandingQRScan = async (qrCode) => {
    const data = await studentScanQR(qrCode);
    setPinStudent(data);
    setShowPinModal(true);
  };

  const handlePinSuccess = (token, isFirstTime = false) => {
    sessionStorage.setItem("student_token", token);
    if (isFirstTime) {
      sessionStorage.setItem("show_tutorial", "true");
    }
    setShowPinModal(false);
    router.push("/student");
  };

  return (
    <main className="min-h-screen bg-[#f6f4ee] text-gray-900 selection:bg-amber-400 selection:text-black">
      {/* PIN Modal overlay */}
      {showPinModal && pinStudent && (
        <PinPadModal
          studentData={pinStudent}
          onSuccess={handlePinSuccess}
          onClose={() => {
            setShowPinModal(false);
            setPinStudent(null);
          }}
        />
      )}

      {/* Main Landing Screen */}
      <WelcomeScreen onStudentPortalScan={handleLandingQRScan} />
    </main>
  );
}
