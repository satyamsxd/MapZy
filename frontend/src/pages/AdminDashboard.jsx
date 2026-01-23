import React from 'react';
import { logout } from "../utils/logout";

const AdminDashboard = () => {
  return (
    <div className="h-screen flex items-center justify-center bg-slate-100">
      <h1 className="text-4xl text-slate-800 font-bold">👮‍♂️ Admin Dashboard</h1>
      <button
              onClick={logout}
              className="mt-4 bg-red-500 text-white px-4 py-2 rounded"
            >
              Logout
            </button>
    </div>
  );
};

export default AdminDashboard;