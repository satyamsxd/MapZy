import axios from "axios";

export default function StatusBadge({ id, status, onUpdate }) {
  const next =
    status === "PENDING"
      ? "IN_PROGRESS"
      : status === "IN_PROGRESS"
      ? "RESOLVED"
      : "RESOLVED";

  const colors = {
    PENDING: "bg-red-100 text-red-700",
    IN_PROGRESS: "bg-yellow-100 text-yellow-700",
    RESOLVED: "bg-green-100 text-green-700",
  };

  const handleClick = async () => {
    const res = await axios.patch(
      `http://localhost:5000/api/complaints/${id}/status`,
      { status: next }
    );
    onUpdate(res.data);
  };

  return (
    <button
      onClick={handleClick}
      className={`text-xs px-3 py-1 rounded ${colors[status]}`}
    >
      {status}
    </button>
  );
}
