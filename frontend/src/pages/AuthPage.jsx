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
        {
          token: firebaseToken,
          role,
          profile: {
            name: user.displayName || "Google User",
            phone: form.phone,
            pincode: form.pincode,
          },
        }
      );

      localStorage.setItem("mapzy_token", res.data.token);
      localStorage.setItem("mapzy_user", JSON.stringify(res.data.user));

      if (res.data.user.role === "ADMIN") {
        navigate("/admin-dashboard");
      } else {
        navigate("/citizen-dashboard");
      }
    } catch (error) {
      console.error(error);
      alert("Google Login Failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    try {
      setLoading(true);
      let userCredential;

      if (mode === "signup") {
        if (role === "ADMIN" && form.adminKey !== "MAPZY_ADMIN_2026") {
          setLoading(false);
          return alert("Invalid Admin Secret Key");
        }
        userCredential = await createUserWithEmailAndPassword(
          auth, form.email, form.password
        );
      } else {
        userCredential = await signInWithEmailAndPassword(
          auth, form.email, form.password
        );
      }

      const user = userCredential.user;
      const firebaseToken = await user.getIdToken();

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/auth/firebase`,
        {
          token: firebaseToken,
          role,
          profile: {
            name: form.name,
            phone: form.phone,
            pincode: form.pincode,
          },
        }
      );

      localStorage.setItem("mapzy_token", res.data.token);
      localStorage.setItem("mapzy_user", JSON.stringify(res.data.user));

      if (res.data.user.role === "ADMIN") {
        navigate("/admin-dashboard");
      } else {
        navigate("/citizen-dashboard");
      }
    } catch (err) {
      console.error(err);
      alert("Authentication failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 w-full h-full flex items-center justify-center overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 gradient-bg" />

      {/* Floating shapes */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-white/5 rounded-full animate-float" />
        <div className="absolute top-1/3 -right-16 w-56 h-56 bg-white/5 rounded-full animate-float" style={{ animationDelay: "2s" }} />
        <div className="absolute -bottom-10 left-1/3 w-40 h-40 bg-white/5 rounded-full animate-float" style={{ animationDelay: "4s" }} />
      </div>

      {/* Card */}
      <div className="relative z-10 w-[90%] max-w-[420px] animate-slide-up">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-elevated p-8 border border-white/30">

          {/* Header */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 shadow-lg mb-4">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
            </div>
            <h1 className="text-3xl font-extrabold gradient-text mb-1">MapZy</h1>
            <p className="text-gray-500 text-sm font-medium">
              {mode === "login" ? "Welcome back! Sign in to continue" : "Create your account to get started"}
            </p>
          </div>

          {/* Role Selection */}
          <div className="mb-6 flex justify-center">
            <RoleToggle role={role} setRole={setRole} />
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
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
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                mode === "login" ? "Sign In" : "Create Account"
              )}
            </button>

            {/* Divider */}
            <div className="relative flex py-3 items-center">
              <div className="flex-grow border-t border-gray-200"></div>
              <span className="flex-shrink mx-4 text-gray-400 text-xs font-medium uppercase tracking-wide">
                Or
              </span>
              <div className="flex-grow border-t border-gray-200"></div>
            </div>

            {/* Google Button */}
            <GoogleButton onClick={handleGoogle} />

            {/* Footer */}
            <p className="text-sm text-center text-gray-500 pt-4">
              {mode === "login" ? "New to MapZy?" : "Already a member?"}
              <button
                className="text-brand-600 font-bold ml-1.5 hover:text-brand-800 transition-colors"
                onClick={() => setMode(mode === "login" ? "signup" : "login")}
              >
                {mode === "login" ? "Create Account" : "Sign In"}
              </button>
            </p>
          </div>
        </div>
      </div>

      {showOtp && <OtpModal onClose={() => setShowOtp(false)} />}
    </div>
  );
}