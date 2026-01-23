import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children, role }) {
  // 1️⃣ Data Nikalo
  const token = localStorage.getItem("mapzy_token");
  const userStr = localStorage.getItem("mapzy_user");
  
  // Safe parsing (Crash bachane ke liye)
  let user = null;
  try {
    user = userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    localStorage.clear();
    return <Navigate to="/auth" replace />;
  }

  // 2️⃣ Agar Login nahi hai to Login page bhejo
  if (!token || !user) {
    return <Navigate to="/auth" replace />;
  }

  // 3️⃣ Agar Role galat hai (Example: Citizen trying to open Admin page)
  // Toh unko wapas UNKE dashboard par phek do
  if (role && user.role !== role) {
    if (user.role === "ADMIN") {
      return <Navigate to="/admin-dashboard" replace />;
    } else {
      return <Navigate to="/citizen-dashboard" replace />;
    }
  }

  // 4️⃣ Sab sahi hai, Page dikhao
  return children;
}