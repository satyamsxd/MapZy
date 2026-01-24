import { useState } from "react";
import axios from "axios";

export default function ComplaintModal({ lat, lng, onClose }) {
  const [desc, setDesc] = useState("");
  const [severity, setSeverity] = useState(3);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!desc || !image) {
      alert("All fields required");
      return;
    }

    const form = new FormData();
    form.append("description", desc);
    form.append("severity", severity);
    form.append("lat", lat);
    form.append("lng", lng);
    form.append("image", image);

    try {
      setLoading(true);

      await axios.post(
  "http://localhost:5000/api/complaints",
  form,
  {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("mapzy_token")}`,
      "Content-Type": "multipart/form-data",
    },
  }
);


      onClose();
    } catch (err) {
      console.error("COMPLAINT ERROR 👉", err.response?.data || err.message);
      alert("Complaint not submitted. Check console.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-5 shadow-xl">
        <h2 className="text-xl font-semibold">Report an Issue</h2>

        <p className="text-xs text-gray-500">
          Location: {lat.toFixed(4)}, {lng.toFixed(4)}
        </p>

        <textarea
          className="w-full border rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          rows={3}
          placeholder="Describe the issue..."
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />

        <div>
          <label className="text-sm font-medium">
            Severity: <span className="text-blue-600">{severity}</span>
          </label>
          <input
            type="range"
            min="1"
            max="5"
            value={severity}
            onChange={(e) => setSeverity(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files[0])}
        />

        <div className="flex gap-3 pt-2">
          <button
            onClick={submit}
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg"
          >
            {loading ? "Submitting..." : "Submit"}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-100 py-2 rounded-lg"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
