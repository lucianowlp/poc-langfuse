import { Agent, CursorAgentError } from "@cursor/sdk";
import { observe, updateActiveObservation } from "@langfuse/tracing";

const cursorModel = process.env.CURSOR_MODEL ?? "composer-2.5";

export function getCursorAgentOptions() {
  const apiKey = process.env.CURSOR_API_KEY;
  if (!apiKey) {
    throw new Error("CURSOR_API_KEY environment variable is missing or empty");
  }

  return {
    apiKey,
    model: { id: cursorModel },
    local: {
      cwd: process.cwd(),
      settingSources: [],
    },
  };
}

export const runCursorPrompt = observe(
  async (
    prompt: string,
    metadata: {
      model?: string;
      promptLink?: { name: string; version: number; isFallback: boolean };
    } = {},
  ): Promise<string> => {
    updateActiveObservation({
      input: { promptLength: prompt.length, model: metadata.model ?? cursorModel },
      ...(metadata.promptLink ? { prompt: metadata.promptLink } : {}),
    });

    try {
      const result = await Agent.prompt(prompt, getCursorAgentOptions());

      if (result.status === "error") {
        throw new Error(result.error?.message ?? "Cursor agent run failed");
      }

      const reply = result.result ?? "";
      updateActiveObservation({
        output: {
          replyLength: reply.length,
          model: result.model?.id,
          durationMs: result.durationMs,
        },
      });
      return reply;
    } catch (error) {
      if (error instanceof CursorAgentError) {
        throw new Error(`Cursor SDK: ${error.message}`);
      }
      throw error;
    }
  },
  {
    name: "generate-cursor-response",
    asType: "generation",
    captureInput: false,
    captureOutput: false,
  },
);
