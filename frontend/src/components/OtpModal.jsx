import { useState } from "react";

export default function OtpModal({ onClose }) {
  const [otp, setOtp] = useState("");

  const verify = () => {
    if (otp === "123456") {
      alert("Aadhaar Verified");
      onClose();
    } else alert("Invalid OTP");
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white p-6 rounded-lg space-y-4">
        <h3 className="font-bold">Aadhaar OTP Verification</h3>
        <input
          placeholder="Enter OTP (123456)"
          className="border px-3 py-2 w-full"
          onChange={e => setOtp(e.target.value)}
        />
        <button onClick={verify} className="bg-blue-600 text-white w-full py-2 rounded">
          Verify
        </button>
      </div>
    </div>
  );
}
