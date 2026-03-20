export default function Input({ label, type = "text", onChange, placeholder }) {
  return (
    <div className="relative">
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder || label}
        onChange={e => onChange(e.target.value)}
        className="input-field"
      />
    </div>
  );
}
