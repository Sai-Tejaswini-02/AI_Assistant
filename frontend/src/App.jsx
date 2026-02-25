import { useState } from "react";
import Chat from "./components/Chat";
import Sessions from "./components/Sessions";
import "./App.css";

function App() {
  const [sessionId, setSessionId] = useState(crypto.randomUUID());

  return (
    <div className="layout">
      <Sessions setSessionId={setSessionId} />
      <Chat sessionId={sessionId} />
    </div>
  );
}

export default App;