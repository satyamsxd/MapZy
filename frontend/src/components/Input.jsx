import { useState } from "react";

export default function Input({ label, type = "text", onChange, placeholder, icon }) {
  const [focused, setFocused] = useState(false);
  const [hasValue, setHasValue] = useState(false);

  return (
    <div className="relative group">
      {/* Floating label */}
      <label
        className={`absolute left-4 transition-all duration-200 ease-out pointer-events-none z-10
          ${focused || hasValue
            ? "-top-2.5 text-[11px] font-semibold px-1.5 bg-white rounded text-brand-600"
            : "top-3 text-sm text-gray-400 font-medium"
          }`}
      >
        {label}
      </label>

      {/* Input field */}
      <input
        type={type}
        placeholder={focused ? (placeholder || "") : ""}
        onChange={e => {
          setHasValue(e.target.value.length > 0);
          onChange(e.target.value);
        }}
        onFocus={() => setFocused(true)}
        onBlur={e => {
          setFocused(false);
          setHasValue(e.target.value.length > 0);
        }}
        className={`input-field pt-3.5 pb-2.5 ${icon ? "pl-11" : ""}`}
      />

      {/* Optional icon */}
      {icon && (
        <div className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200
          ${focused ? "text-brand-500" : "text-gray-400"}`}>
          {icon}
        </div>
      )}

      {/* Focus ring effect */}
      <div className={`absolute inset-0 rounded-xl pointer-events-none transition-all duration-300
        ${focused ? "ring-2 ring-brand-400/20" : ""}`} />
    </div>
  );
}
