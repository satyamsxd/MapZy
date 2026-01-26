// import { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { signInWithPopup } from "firebase/auth";
// import { auth, provider } from "../firebase";
// import axios from 'axios';

// const LoginPage = () => {
//   const [role, setRole] = useState("CITIZEN");
//   const navigate = useNavigate();

//   const handleGoogleLogin = async () => {
//     try {
//       console.log("Step 1: Starting Google Popup...");
//       // 1. Open Google Popup
//       const result = await signInWithPopup(auth, provider);
//       const user = result.user;
      
//       console.log("Step 2: Google Login Success. User:", user.email);

//       // 2. Get the specific ID Token to send to backend
//       const token = await user.getIdToken();
//       console.log("Step 3: Generated Token (First 20 chars):", token.substring(0, 20) + "...");

//       // 3. Send Token & Role to Backend
//       console.log("Step 4: Sending to Backend...");
//       const res = await axios.post("http://localhost:5000/api/auth/firebase-login", {
//         token: token,
//         role: role,
//       });

//       // 4. Success Handling
//       console.log("Step 5: Backend Response Success:", res.data);
//       alert("Login successful!");
      
//       // Save token/user info if needed
//       // localStorage.setItem('token', token); 
      
//       // Redirect user to home/dashboard
//       navigate("/"); 

//     } catch (error) {
//       // 5. Error Handling
//       console.error("❌ Login Failed Error:", error);

//       if (error.response) {
//         // This handles the 401 Error from Backend
//         console.error("❌ Backend Rejected:", error.response.data);
//         alert(`Login Failed: ${error.response.data.message || "Backend rejected token"}`);
//       } else if (error.request) {
//         // Backend didn't respond at all
//         alert("Server is not responding. Is nodemon running?");
//       } else {
//         // Firebase Popup closed or other error
//         alert("Error: " + error.message);
//       }
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gray-100">
//       <div className="bg-white p-8 rounded-xl shadow-lg w-[350px]">

//         <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">MapZy Login</h2>

//         {/* Role Tabs */}
//         <div className="flex mb-6">
//           <button
//             onClick={() => setRole("CITIZEN")}
//             className={`flex-1 py-2 rounded-l-lg transition-colors ${
//               role === "CITIZEN" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
//             }`}
//           >
//             Citizen
//           </button>
//           <button
//             onClick={() => setRole("ADMIN")}
//             className={`flex-1 py-2 rounded-r-lg transition-colors ${
//               role === "ADMIN" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
//             }`}
//           >
//             Admin
//           </button>
//         </div>

//         {/* Info Label */}
//         <p className="text-sm text-gray-600 text-center mb-4 h-5">
//           {role === "CITIZEN"
//             ? "Login using Google (Citizen Access)"
//             : "Login using Authorized Admin Email"}
//         </p>

//         {/* Google Button */}
//         <button
//           onClick={handleGoogleLogin}
//           className="w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-semibold shadow-md transition-transform transform active:scale-95"
//         >
//           Continue with Google
//         </button>

//       </div>
//     </div>
//   );
// };

// export default LoginPage;