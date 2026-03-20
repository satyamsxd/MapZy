export default function StatCard({ title, value, color, loading = false, icon }) {
  const themes = {
    blue:   { bg: "bg-blue-50",   border: "border-blue-100",  text: "text-blue-700",   iconBg: "bg-gradient-to-br from-blue-500 to-blue-600",   bar: "bg-blue-200" },
    yellow: { bg: "bg-amber-50",  border: "border-amber-100", text: "text-amber-700",  iconBg: "bg-gradient-to-br from-amber-500 to-orange-500", bar: "bg-amber-200" },
    green:  { bg: "bg-emerald-50",border: "border-emerald-100",text: "text-emerald-700",iconBg: "bg-gradient-to-br from-emerald-500 to-green-600", bar: "bg-emerald-200" },
    red:    { bg: "bg-rose-50",   border: "border-rose-100",  text: "text-rose-700",   iconBg: "bg-gradient-to-br from-rose-500 to-red-600",     bar: "bg-rose-200" },
  };

  const t = themes[color] || themes.blue;

  return (
    <div className={`card p-5 ${t.bg} border ${t.border} group`}>
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <p className={`text-xs font-semibold uppercase tracking-wide ${t.text} opacity-70`}>
            {title}
          </p>
          {loading ? (
            <div className={`h-9 w-20 ${t.bar} animate-pulse rounded-lg mt-1`}></div>
          ) : (
            <p className={`text-3xl font-extrabold ${t.text} tracking-tight`}>
              {value}
            </p>
          )}
        </div>
        {icon && (
          <div className={`p-2.5 rounded-xl ${t.iconBg} text-white shadow-md
                          group-hover:scale-110 group-hover:shadow-lg
                          transition-all duration-300`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}