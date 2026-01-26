export default function StatCard({ title, value, color, loading = false, icon }) {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-700",
    green: "bg-green-50 border-green-200 text-green-700",
    red: "bg-red-50 border-red-200 text-red-700",
  };

  return (
    <div className={`border rounded-xl p-5 ${colorClasses[color] || colorClasses.blue}`}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium opacity-80">{title}</p>
          {loading ? (
            <div className="h-8 w-16 bg-gray-200 animate-pulse rounded mt-2"></div>
          ) : (
            <p className="text-3xl font-bold mt-2">{value}</p>
          )}
        </div>
        {icon && (
          <div className={`p-2 rounded-lg ${
            color === 'blue' ? 'bg-blue-100' :
            color === 'yellow' ? 'bg-yellow-100' :
            color === 'green' ? 'bg-green-100' :
            'bg-blue-100'
          }`}>
            {icon}
          </div>
        )}
      </div>
      
      {!loading && (
        <div className="mt-4 pt-3 border-t border-opacity-30">
          <p className="text-xs opacity-75">
            {title === "Total Issues" && "All your reported issues"}
            {title === "Pending" && "Awaiting action from authorities"}
            {title === "Resolved" && "Successfully resolved by municipality"}
          </p>
        </div>
      )}
    </div>
  );
}