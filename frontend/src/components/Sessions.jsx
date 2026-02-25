import { useEffect, useState } from "react";
import API from "../api";
import "./Sessions.css";

export default function Sessions({ setSessionId }) {
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    API.get("/sessions")
      .then(res => setSessions(res.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="sidebar">
      <h2>AI Assistant</h2>

      <button
        className="new-chat"
        onClick={() => setSessionId(crypto.randomUUID())}
      >
        + New Chat
      </button>

      <div className="sessions-list">
        {sessions.map(s => (
          <div
            key={s.id}
            className="session-item"
            onClick={() => setSessionId(s.id)}
          >
            <p className="session-id">
              {s.id.substring(0, 8)}...
            </p>
            <span className="session-date">
              {new Date(s.updated_at).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}