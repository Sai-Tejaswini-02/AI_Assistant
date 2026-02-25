require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { GoogleGenAI } = require("@google/genai");
const db = require("./db");
const docs = require("./docs.json");

const app = express();

app.use(cors());
app.use(express.json());

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
  })
);

//  Initialize Gemini (NEW SDK)
if (!process.env.GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY missing in .env file");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Ensure session exists
function ensureSession(sessionId) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT OR IGNORE INTO sessions(id) VALUES(?)`,
      [sessionId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}

//CHAT API
app.post("/api/chat", async (req, res) => {
  const { sessionId, message } = req.body;

  if (!sessionId || !message) {
    return res.status(400).json({
      error: "sessionId and message required",
    });
  }

  try {
    await ensureSession(sessionId);

    // Save user message
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO messages(session_id, role, content)
         VALUES (?, 'user', ?)`,
        [sessionId, message],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Prepare documentation text
    const docsContent = docs
      .map((d) => `${d.title}: ${d.content}`)
      .join("\n");

    const prompt = `
You are a support assistant.

Answer ONLY using the documentation below.
If the answer is not found, say:
"Sorry, I don’t have information about that."

Documentation:
${docsContent}

User Question:
${message}
`;

    //Generate response (NEW SDK FORMAT)
    const result = await ai.models.generateContent({
      model: "gemini-1.5-flash-latest",
      contents: prompt,
    });

    const reply =
      result.text ||
      "Sorry, I don’t have information about that.";

    console.log("FINAL REPLY:", reply);

    // Save assistant reply
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO messages(session_id, role, content)
         VALUES (?, 'assistant', ?)`,
        [sessionId, reply],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ reply });
  } catch (err) {
    console.error("SERVER ERROR:", err);
    res.status(500).json({
      error: err.message,
    });
  }
});

// Get conversation
app.get("/api/conversations/:sessionId", (req, res) => {
  db.all(
    `SELECT role, content, created_at
     FROM messages
     WHERE session_id = ?
     ORDER BY created_at ASC`,
    [req.params.sessionId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB error" });
      res.json(rows);
    }
  );
});

//List sessions
app.get("/api/sessions", (req, res) => {
  db.all(
    `SELECT id, updated_at FROM sessions
     ORDER BY updated_at DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB error" });
      res.json(rows);
    }
  );
});

app.listen(5000, () => {
  console.log(" Backend running at http://localhost:5000");
});