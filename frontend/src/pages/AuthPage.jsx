import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
} from "firebase/auth";
import { auth } from "../firebase";
import RoleToggle from "../components/RoleToggle";
import Input from "../components/Input";
import GoogleButton from "../components/GoogleButton";
import OtpModal from "../components/OtpModal";
import axios from "axios";

export default function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("CITIZEN");
  const [form, setForm] = useState({});
  const [showOtp, setShowOtp] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (k, v) => setForm({ ...form, [k]: v });

  const handleGoogle = async () => {
    try {
      setLoading(true);
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const user = result.user;
      const firebaseToken = await user.getIdToken();
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/auth/firebase`,
        { token: firebaseToken, role, profile: { name: user.displayName || "Google User", phone: form.phone, pincode: form.pincode } }
      );
      localStorage.setItem("mapzy_token", res.data.token);
      localStorage.setItem("mapzy_user", JSON.stringify(res.data.user));
      navigate(res.data.user.role === "ADMIN" ? "/admin-dashboard" : "/citizen-dashboard");
    } catch (error) {
      const errMsg = error.response?.data?.message || error.message;
      console.error(error);
      alert("Google Login Failed: " + errMsg);
    } finally { setLoading(false); }
  };

  const handleEmailAuth = async () => {
    try {
      setLoading(true);
      let userCredential;
      if (mode === "signup") {
        if (role === "ADMIN" && form.adminKey !== "MAPZY_ADMIN_2026") { setLoading(false); return alert("Invalid Admin Secret Key"); }
        userCredential = await createUserWithEmailAndPassword(auth, form.email, form.password);
      } else {
        userCredential = await signInWithEmailAndPassword(auth, form.email, form.password);
      }
      const user = userCredential.user;
      const firebaseToken = await user.getIdToken();
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/auth/firebase`,
        { token: firebaseToken, role, profile: { name: form.name, phone: form.phone, pincode: form.pincode } }
      );
      localStorage.setItem("mapzy_token", res.data.token);
      localStorage.setItem("mapzy_user", JSON.stringify(res.data.user));
      navigate(res.data.user.role === "ADMIN" ? "/admin-dashboard" : "/citizen-dashboard");
    } catch (err) {
      console.error(err);
      alert("Authentication failed: " + err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 w-full h-full flex items-center justify-center overflow-hidden">
      {/* Animated gradient mesh background */}
      <div className="absolute inset-0 gradient-bg" />
      <div className="absolute inset-0" style={{
        backgroundImage: `
          radial-gradient(ellipse 80% 50% at 20% 40%, rgba(120,119,198,0.3), transparent),
          radial-gradient(ellipse 60% 50% at 80% 20%, rgba(168,85,247,0.2), transparent),
          radial-gradient(ellipse 50% 40% at 50% 80%, rgba(79,70,229,0.2), transparent)
        `,
      }} />

      {/* Floating shapes */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-20 w-80 h-80 bg-white/[0.04] rounded-full animate-float" />
        <div className="absolute top-1/4 -right-16 w-64 h-64 bg-white/[0.04] rounded-full animate-float" style={{ animationDelay: "2s" }} />
        <div className="absolute -bottom-10 left-1/4 w-48 h-48 bg-white/[0.04] rounded-full animate-float" style={{ animationDelay: "4s" }} />
        <div className="absolute top-2/3 right-1/4 w-32 h-32 bg-white/[0.03] rounded-full animate-float" style={{ animationDelay: "1s" }} />
      </div>

      {/* Auth Card */}
      <div className="relative z-10 w-[92%] max-w-[440px] animate-bounce-in">
        <div className="bg-white/[0.97] backdrop-blur-2xl rounded-3xl shadow-elevated p-8 border border-white/40"
             style={{ boxShadow: "0 24px 56px -12px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.1)" }}>

          {/* Header */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 shadow-lg mb-4
                            transition-transform duration-300 hover:scale-105 hover:rotate-3">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h1 className="text-3xl font-black gradient-text mb-1 tracking-tight">MapZy</h1>
            <p className="text-gray-500 text-sm font-medium">
              {mode === "login" ? "Welcome back! Sign in to continue" : "Create your account to get started"}
            </p>
          </div>

          {/* Role Selection */}
          <div className="mb-6 flex justify-center">
            <RoleToggle role={role} setRole={setRole} />
          </div>

          {/* Form Fields */}
          <div className="space-y-4 stagger-children">
            {mode === "signup" && role === "CITIZEN" && (
              <>
                <Input label="Full Name" onChange={v => update("name", v)} />
                <Input label="Phone Number" onChange={v => update("phone", v)} />
                <Input label="City Pincode" onChange={v => update("pincode", v)} />
              </>
            )}

            <Input label="Email" onChange={v => update("email", v)} />
            <Input label="Password" type="password" onChange={v => update("password", v)} />

            {mode === "signup" && role === "ADMIN" && (
              <Input label="Admin Secret Key" type="password" onChange={v => update("adminKey", v)} />
            )}

            {/* Action Button */}
            <button
              onClick={handleEmailAuth}
              disabled={loading}
              className={`btn-primary w-full py-3.5 text-base mt-2 ${loading ? "opacity-70 cursor-not-allowed" : ""}`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Processing...
                </span>
              ) : (
                <span className="font-bold tracking-wide">
                  {mode === "login" ? "Sign In" : "Create Account"}
                </span>
              )}
            </button>

            {/* Divider */}
            <div className="relative flex py-3 items-center">
              <div className="flex-grow border-t border-gray-200" />
              <span className="flex-shrink mx-4 text-gray-400 text-[11px] font-semibold uppercase tracking-widest">
                Or
              </span>
              <div className="flex-grow border-t border-gray-200" />
            </div>

            {/* Google Button */}
            <GoogleButton onClick={handleGoogle} />

            {/* Footer */}
            <p className="text-sm text-center text-gray-500 pt-4">
              {mode === "login" ? "New to MapZy?" : "Already a member?"}
              <button
                className="text-brand-600 font-bold ml-1.5 hover:text-brand-800
                           transition-all duration-200 hover:underline underline-offset-2"
                onClick={() => setMode(mode === "login" ? "signup" : "login")}
              >
                {mode === "login" ? "Create Account" : "Sign In"}
              </button>
            </p>
          </div>
        </div>

        {/* Trust badges */}
        <div className="flex items-center justify-center gap-4 mt-5 text-white/50 text-[11px] font-medium">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Secure Login
          </span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>Firebase Auth</span>
          <span className="w-1 h-1 rounded-full bg-white/30" />
          <span>AI Powered</span>
        </div>
      </div>

      {showOtp && <OtpModal onClose={() => setShowOtp(false)} />}
    </div>
  );
}