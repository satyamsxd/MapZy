export default function RoleToggle({ role, setRole }) {
  const roles = [
    { key: "CITIZEN", label: "Citizen", icon: "👤", desc: "Report issues" },
    { key: "ADMIN", label: "Admin", icon: "🛡️", desc: "Manage area" },
  ];

  return (
    <div className="relative flex bg-gray-100/80 rounded-2xl p-1.5 w-full max-w-[280px] border border-gray-200/50">
      {/* Sliding pill indicator */}
      <div
        className="absolute top-1.5 bottom-1.5 rounded-xl bg-white transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
        style={{
          width: "calc(50% - 6px)",
          left: role === "CITIZEN" ? "6px" : "calc(50%)",
          boxShadow: "0 2px 10px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.04)",
        }}
      />

      {roles.map((r) => (
        <button
          key={r.key}
          onClick={() => setRole(r.key)}
          className={`relative z-10 flex-1 flex flex-col items-center justify-center gap-0.5
                      py-2.5 rounded-xl text-sm font-semibold
                      transition-all duration-200
                      ${role === r.key
                        ? "text-brand-700"
                        : "text-gray-400 hover:text-gray-600"
                      }`}
        >
          <span className={`text-lg transition-transform duration-300 ${role === r.key ? "scale-110" : "scale-100"}`}>
            {r.icon}
          </span>
          <span className="text-xs font-bold">{r.label}</span>
        </button>
      ))}
    </div>
  );
}
