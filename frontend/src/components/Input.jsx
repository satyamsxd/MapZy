export default function Input({ label, type = "text", onChange }) {
  return (
    <div>
      <label className="text-sm">{label}</label>
      <input
        type={type}
        onChange={e => onChange(e.target.value)}
        className="w-full border px-3 py-2 rounded-lg mt-1"
      />
    </div>
  );
}
