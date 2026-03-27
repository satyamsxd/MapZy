import { useEffect, useRef, useState } from "react";

export default function StatCard({ title, value, color, loading = false, icon }) {
  const themes = {
    blue:   { bg: "bg-blue-50/70",   border: "border-blue-100",  text: "text-blue-700",   iconBg: "bg-gradient-to-br from-blue-500 to-blue-600",   bar: "bg-blue-400",  accent: "bg-blue-200" },
    yellow: { bg: "bg-amber-50/70",  border: "border-amber-100", text: "text-amber-700",  iconBg: "bg-gradient-to-br from-amber-500 to-orange-500", bar: "bg-amber-400", accent: "bg-amber-200" },
    green:  { bg: "bg-emerald-50/70",border: "border-emerald-100",text: "text-emerald-700",iconBg: "bg-gradient-to-br from-emerald-500 to-green-600", bar: "bg-emerald-400",accent: "bg-emerald-200" },
    red:    { bg: "bg-rose-50/70",   border: "border-rose-100",  text: "text-rose-700",   iconBg: "bg-gradient-to-br from-rose-500 to-red-600",     bar: "bg-rose-400",  accent: "bg-rose-200" },
    violet: { bg: "bg-violet-50/70", border: "border-violet-100", text: "text-violet-700", iconBg: "bg-gradient-to-br from-violet-500 to-purple-600", bar: "bg-violet-400",accent: "bg-violet-200" },
  };

  const t = themes[color] || themes.blue;
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef(null);

  // Count-up animation
  useEffect(() => {
    if (loading || !value) return;
    const target = parseInt(value) || 0;
    if (target === 0) { setDisplayValue(value); return; }

    let start = 0;
    const duration = 600;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      start = Math.round(eased * target);
      setDisplayValue(start.toString());
      if (progress < 1) requestAnimationFrame(animate);
      else setDisplayValue(value);
    };

    requestAnimationFrame(animate);
  }, [value, loading]);

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden rounded-2xl p-5 ${t.bg} border ${t.border}
                  group cursor-default
                  transition-all duration-300 ease-out
                  hover:-translate-y-1 hover:shadow-[0_12px_28px_-4px_rgba(0,0,0,0.10)]`}
    >
      <div className="flex justify-between items-start relative z-10">
        <div className="space-y-1">
          <p className={`text-[11px] font-bold uppercase tracking-wider ${t.text} opacity-60`}>
            {title}
          </p>
          {loading ? (
            <div className={`h-9 w-20 ${t.accent} animate-pulse rounded-lg mt-1`}></div>
          ) : (
            <p className={`text-3xl font-extrabold ${t.text} tracking-tight tabular-nums`}>
              {displayValue}
            </p>
          )}
        </div>
        {icon && (
          <div className={`p-2.5 rounded-xl ${t.iconBg} text-white shadow-md
                          transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                          group-hover:scale-110 group-hover:shadow-lg group-hover:rotate-3`}>
            {icon}
          </div>
        )}
      </div>

      {/* Accent bar at bottom */}
      <div className={`absolute bottom-0 left-0 right-0 h-1 ${t.bar} opacity-40
                       transition-opacity duration-300 group-hover:opacity-70`} />
    </div>
  );
}