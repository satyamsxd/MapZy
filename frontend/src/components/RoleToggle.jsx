export default function RoleToggle({ role, setRole }) {
  const roles = [
    { key: "CITIZEN", label: "Citizen", icon: "👤" },
    { key: "ADMIN", label: "Admin", icon: "🛡️" },
  ];

  return (
    <div className="relative flex bg-gray-100 rounded-xl p-1 w-full max-w-[260px]">
      {/* Sliding indicator */}
      <div
        className="absolute top-1 bottom-1 rounded-lg bg-white shadow-md transition-all duration-300 ease-out"
        style={{
          width: "calc(50% - 4px)",
          left: role === "CITIZEN" ? "4px" : "calc(50%)",
        }}
      />

      {roles.map((r) => (
        <button
          key={r.key}
          onClick={() => setRole(r.key)}
          className={`relative z-10 flex-1 flex items-center justify-center gap-1.5
                      py-2.5 rounded-lg text-sm font-semibold
                      transition-colors duration-200
                      ${role === r.key ? "text-brand-700" : "text-gray-500 hover:text-gray-700"}`}
        >
          <span className="text-base">{r.icon}</span>
          {r.label}
        </button>
      ))}
    </div>
  );
}
