import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import StatusBadge from "./StatusBadge";

const socket = io("http://localhost:5000", { autoConnect: false });

export default function ComplaintList() {
  const [complaints, setComplaints] = useState([]);

  useEffect(() => {
    socket.connect();

    socket.on("new_complaint", (event) => {
      if (event.type === "NEW_COMPLAINT") {
        setComplaints((prev) => [event.payload, ...prev]);
      }

      if (event.type === "STATUS_UPDATE") {
        setComplaints((prev) =>
          prev.map((c) =>
            c.id === event.payload.id ? event.payload : c
          )
        );
      }
    });

    return () => socket.disconnect();
  }, []);

  return (
    <div className="p-4 space-y-4">
      <h2 className="font-semibold text-lg">
        Complaints ({complaints.length})
      </h2>

      {complaints.map((c) => (
        <div
          key={c.id}
          className="border rounded-lg p-3 flex justify-between items-center"
        >
          <div>
            <p className="text-sm font-medium">
              {c.description || "New Complaint"}
            </p>
            <p className="text-xs text-gray-500">
              Severity: {c.severity}
            </p>
          </div>

          <StatusBadge
            id={c.id}
            status={c.status}
            onUpdate={() => {}}
          />
        </div>
      ))}
    </div>
  );
}
