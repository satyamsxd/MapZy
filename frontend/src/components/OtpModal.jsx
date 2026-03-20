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
    <div className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-sm flex items-center justify-center animate-fade-in">
      <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-elevated space-y-5 animate-scale-in">
        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-100 to-violet-100 flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900">Aadhaar OTP Verification</h3>
          <p className="text-sm text-gray-500 mt-1">Enter the 6-digit code sent to your phone</p>
        </div>

        {/* Input */}
        <input
          placeholder="Enter OTP"
          className="input-field text-center text-lg tracking-[0.5em] font-semibold"
          maxLength={6}
          onChange={e => setOtp(e.target.value)}
        />

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <button onClick={verify} className="btn-primary w-full py-3">
            Verify OTP
          </button>
          <button onClick={onClose} className="btn-ghost w-full py-2.5 text-gray-500">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
