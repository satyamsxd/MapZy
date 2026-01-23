import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider // Added this import explicitly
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

  const update = (k, v) => setForm({ ...form, [k]: v });

  // --- LOGIC SAME AS BEFORE ---
  const handleGoogle = async () => {
    try {
        const result = await signInWithPopup(auth, new GoogleAuthProvider());
        const user = result.user;
        const firebaseToken = await user.getIdToken();

        const res = await axios.post(
            "http://localhost:5000/api/auth/firebase",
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

        alert("Login Successful");
        if (res.data.user.role === "ADMIN") {
            navigate("/admin-dashboard");
        } else {
            navigate("/citizen-dashboard");
        }
    } catch (error) {
        console.error(error);
        alert("Google Login Failed: " + error.message);
    }
  };

  const handleEmailAuth = async () => {
    try {
      let userCredential;

      if (mode === "signup") {
        if (role === "ADMIN" && form.adminKey !== "MAPZY_ADMIN_2026") {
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
        "http://localhost:5000/api/auth/firebase",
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

      alert("Auth Successful");
      if (res.data.user.role === "ADMIN") {
            navigate("/admin-dashboard");
        } else {
            navigate("/citizen-dashboard");
        }

    } catch (err) {
      console.error(err);
      alert("Email authentication failed: " + err.message);
    }
  };

  return (
    // 🔥 NUCLEAR FIX: 'fixed inset-0' forces full screen coverage
    // z-50 ensures it stays on top of everything
    <div className="fixed inset-0 z-50 w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-900 via-indigo-800 to-purple-900">
      
      {/* Centered Card */}
      <div className="bg-white w-[90%] max-w-[400px] p-8 rounded-2xl shadow-2xl border border-white/20 relative animate-in fade-in zoom-in duration-300">
        
        {/* Header */}
        <div className="text-center mb-6">
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                MapZy
            </h1>
            <h2 className="text-gray-500 text-sm font-medium uppercase tracking-wider">
                {mode === "login" ? "Welcome Back" : "Create Account"}
            </h2>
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
            <Input label="Admin Secret Key" onChange={v => update("adminKey", v)} />
          )}

          {/* Action Button */}
          <button
            onClick={handleEmailAuth}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3 rounded-xl shadow-lg transition-transform active:scale-95 mt-4"
          >
            {mode === "login" ? "Login Securely" : "Create Account"}
          </button>

          {/* Divider */}
          <div className="relative flex py-4 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-xs uppercase">Or continue with</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          {/* Google Button */}
          <GoogleButton onClick={handleGoogle} />

          {/* Footer */}
          <p className="text-sm text-center text-gray-600 mt-6">
            {mode === "login" ? "New to MapZy?" : "Already a member?"}
            <button
              className="text-blue-600 font-bold ml-1 hover:underline outline-none"
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login" ? "Register Now" : "Login Here"}
            </button>
          </p>
        </div>
      </div>

      {showOtp && <OtpModal onClose={() => setShowOtp(false)} />}
    </div>
  );
}