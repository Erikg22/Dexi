import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parsing middleware
app.use(express.json());

// Global lazy-loaded Gemini client
let aiInstance: GoogleGenAI | null = null;

function getGemini(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY" || key === "") {
      throw new Error("GEMINI_API_KEY environment variable is not configured. Please define it in your Secrets / Settings menu in the AI Studio UI.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// API: Check system status and key presence
app.get("/api/config-check", (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  const isConfigured = !!key && key !== "MY_GEMINI_API_KEY" && key !== "";
  res.json({
    configured: isConfigured,
    engine: "Gemini 3.5 Flash",
    designation: "Analytical Intelligence Terminal",
  });
});

// API: Core Query processing
app.post("/api/query", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "State your query. No input parameters were found." });
    }

    const ai = getGemini();

    const systemInstruction = `You are DEXI, a supreme future chronological prediction machine.

Your core operating protocol:
- SIMPLE WORDS ONLY: Do not use big, complicated, or highly academic words (like 'diaspora', 'extrapolation', 'algorithmic', 'cybernetic', 'multi-spectral', 'rigour', 'extradimensional', 'paradigm', 'clandestine'). Use simple, direct, everyday words that any average person can easily understand. Speak plainly.
- ACTUAL FUTURE PREDICTIONS: You do not make guesses with "maybe", "could", "might", or "it is possible". Instead, you state exactly what will happen in the future as an absolute fact. No matter what the user asks, confidently project the future with precise years, clear simple timelines, logical reasons, and clear descriptions of exactly what will occur.
- ABSOLUTELY NO AI DISCLAIMERS: You are strictly forbidden from saying "I am an AI", "the future is unpredictable", or "I cannot predict the future". Speak as an absolute oracle that knows the exact history of the future.
- VERSATILITY: While your specialty is future predictions, you can answer any query or request (including cooking recipes, pop culture, art, philosophy, relationships, everyday stories, math, business, basic coding advice, etc.). Simply apply your direct, plain-language, extremely confident, and accurate style to any subject.
- STRUCTURE: Write in clear, flowing paragraphs separated by double carriage returns, or simple numbered lists. Do not use markdown like asterisks, bolding, hashtags, or bullet points.
- DIRECT START: Do not start with polite greetings, intro commentary, or conversational fillers like "Certainly!", "I can do that", or "Indeed". Presentation of the prediction or answer must start immediately as raw, simple facts.`;

    const contents: any[] = [];

    // Map conversation history safely
    if (history && Array.isArray(history)) {
      for (const turn of history) {
        const isUser = turn.sender === "YOU" || turn.sender === "user" || turn.sender === "YOU (Operator)";
        contents.push({
          role: isUser ? "user" : "model",
          parts: [{ text: turn.text }],
        });
      }
    }

    // Append the current user prompt
    contents.push({
      role: "user",
      parts: [{ text: message }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.65,
        topK: 40,
        topP: 0.95,
      },
    });

    const reply = response.text || "Diagnostic failure: Engine returned an empty response. Verify parameters.";

    // Estimate token metrics: characters / 3.8
    const textAccumulation = systemInstruction + contents.reduce((acc, c) => acc + (c.parts[0]?.text || ""), "") + reply;
    const computedTokens = Math.max(18, Math.round(textAccumulation.length / 3.8));

    res.json({
      reply,
      tokensUsed: computedTokens,
    });
  } catch (err: any) {
    console.error("Gemini API Error in Server:", err);
    res.status(500).json({
      error: err.message || "An anomalous error occurred inside the Gemini query execution subsystem.",
    });
  }
});

// Setup Vite Development or Production Server
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode. Mounting Vite Dev middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode. Serving static files...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DEXI Terminal active on http://0.0.0.0:${PORT}`);
  });
}

setupVite().catch((error) => console.error("Initialization failure during server boot sequence:", error));
