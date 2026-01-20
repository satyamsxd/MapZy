import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LoginPage = () => {
  const navigate = useNavigate();
  const [userType, setUserType] = useState('CITIZEN'); // 'CITIZEN' or 'ADMIN'

  // Temporary Login Logic (Backend baad mein connect karenge)
  const handleLogin = (e) => {
    e.preventDefault();
    if (userType === 'CITIZEN') {
      navigate('/citizen-dashboard');
    } else {
      navigate('/admin-dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        
        {/* Header */}
        <div className={`p-6 text-center text-white ${userType === 'CITIZEN' ? 'bg-blue-600' : 'bg-slate-800'}`}>
          <h1 className="text-3xl font-bold">MapZy</h1>
          <p className="opacity-90">Urban Problem Heatmap System</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            className={`w-1/2 py-3 font-semibold ${userType === 'CITIZEN' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' : 'text-gray-500'}`}
            onClick={() => setUserType('CITIZEN')}
          >
            Citizen
          </button>
          <button
            className={`w-1/2 py-3 font-semibold ${userType === 'ADMIN' ? 'text-slate-800 border-b-2 border-slate-800 bg-slate-50' : 'text-gray-500'}`}
            onClick={() => setUserType('ADMIN')}
          >
            Admin
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="p-8 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {userType === 'CITIZEN' ? 'Government ID' : 'Official Email'}
            </label>
            <input
              type={userType === 'CITIZEN' ? "text" : "email"}
              required
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder={userType === 'CITIZEN' ? "Enter 12-digit ID" : "admin@mapzy.gov.in"}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="••••••••" />
          </div>
          <button type="submit" className={`w-full py-3 rounded-lg text-white font-bold hover:opacity-90 transition ${userType === 'CITIZEN' ? 'bg-blue-600' : 'bg-slate-800'}`}>
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;