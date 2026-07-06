import { Router } from "express";

import { handlePrompt } from "../services/prompt-runner.js";

export const promptRouter = Router();

function parseVariables(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const variables: Record<string, string> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== "string" || value.trim().length === 0) {
      return null;
    }
    variables[key] = value.trim();
  }

  return variables;
}

promptRouter.post("/prompt/:promptName", async (req, res) => {
  const { promptName } = req.params;
  const { variables: rawVariables, session_id: sessionId, label } = req.body ?? {};
  const userId = req.header("X-User-Id") ?? undefined;

  const variables = parseVariables(rawVariables);
  if (!variables || Object.keys(variables).length === 0) {
    res.status(400).json({
      error: "variables is required and must be a non-empty object of strings",
    });
    return;
  }

  if (label !== undefined && (typeof label !== "string" || label.trim().length === 0)) {
    res.status(400).json({ error: "label must be a non-empty string when provided" });
    return;
  }

  try {
    const result = await handlePrompt(promptName, variables, {
      userId,
      sessionId,
      label: typeof label === "string" ? label.trim() : undefined,
    });

    res.json(result);
  } catch (error) {
    console.error("Prompt error:", error);
    res.status(500).json({ error: "Failed to run prompt" });
  }
});
