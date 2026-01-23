import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../firebase";

const LoginPage = () => {
  const [role, setRole] = useState("CITIZEN");
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, provider);

      const user = result.user;

      const userData = {
        name: user.displayName,
        email: user.email,
        role: role, // CITIZEN or ADMIN
      };

      console.log("Logged in user:", userData);

      // Later this will go to backend
      // axios.post("/api/auth/firebase-login", userData)

      alert(`Logged in as ${role}`);

      // For now no dashboard redirect
    } catch (error) {
      console.error(error);
      alert("Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-xl shadow-lg w-[350px]">

        <h2 className="text-2xl font-bold text-center mb-6">MapZy Login</h2>

        {/* Role Tabs */}
        <div className="flex mb-6">
          <button
            onClick={() => setRole("CITIZEN")}
            className={`flex-1 py-2 rounded-l-lg ${
              role === "CITIZEN" ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            Citizen
          </button>
          <button
            onClick={() => setRole("ADMIN")}
            className={`flex-1 py-2 rounded-r-lg ${
              role === "ADMIN" ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            Admin
          </button>
        </div>

        {/* Info Label */}
        <p className="text-sm text-gray-600 text-center mb-4">
          {role === "CITIZEN"
            ? "Login using Google (Govt ID later)"
            : "Login using Official Email"}
        </p>

        {/* Google Button */}
        <button
          onClick={handleGoogleLogin}
          className="w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-semibold"
        >
          Continue with Google
        </button>

      </div>
    </div>
  );
};

export default LoginPage;
