export default function RoleToggle({ role, setRole }) {
  return (
    <div className="flex bg-gray-200 rounded-lg overflow-hidden">
      {["CITIZEN", "ADMIN"].map(r => (
        <button
          key={r}
          onClick={() => setRole(r)}
          className={`flex-1 py-2 ${
            role === r ? "bg-blue-600 text-white" : ""
          }`}
        >
          {r}
        </button>
      ))}
    </div>
  );
}
