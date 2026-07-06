import { Router } from "express";

import { handleChat } from "../services/chat.js";

export const chatRouter = Router();

chatRouter.post("/chat", async (req, res) => {
  const { message, session_id: sessionId } = req.body ?? {};
  const userId = req.header("X-User-Id") ?? undefined;

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  try {
    const reply = await handleChat(message, { userId, sessionId });
    res.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Failed to generate response" });
  }
});

chatRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});
