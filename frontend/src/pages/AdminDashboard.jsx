import React, { useState } from "react";
import AdminHeatmap from "../components/AdminHeatmap";
import ComplaintList from "../components/ComplaintList";

export default function AdminDashboard() {
  const [total, setTotal] = useState(0); // ✅ INSIDE COMPONENT

  return (
    <div className="min-h-screen flex flex-col">

      {/* HEADER */}<p className="text-red-600 font-bold text-xl">
  ADMIN DASHBOARD TEXT TEST
</p>
<header className="h-14 bg-white border-b px-6 flex items-center justify-between z-10 relative">
        <h1 className="text-xl font-bold text-indigo-600">MapZy Admin</h1>
        <span className="text-sm text-gray-600">
          Total Complaints: {total}
        </span>
      </header>

      {/* BODY */}
<div className="flex-1 grid grid-cols-3 gap-6 p-6 bg-slate-50 relative z-10">
        {/* HEATMAP */}
        <div className="col-span-2 bg-white rounded-2xl shadow overflow-hidden">
          <AdminHeatmap onNew={() => setTotal(t => t + 1)} />
        </div>

        {/* COMPLAINT LIST */}
        <div className="bg-white rounded-2xl shadow">
          <ComplaintList />
        </div>

      </div>
    </div>
  );
}
