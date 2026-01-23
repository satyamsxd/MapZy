import React from 'react';
import { logout } from "../utils/logout";


export default function CitizenDashboard() {
  return (
    <div>
      <h1>Citizen Dashboard</h1>
      <button
        onClick={logout}
        className="mt-4 bg-red-500 text-white px-4 py-2 rounded"
      >
        Logout
      </button>
    </div>
  );
}