import {
  observe,
  propagateAttributes,
  startActiveObservation,
  updateActiveObservation,
} from "@langfuse/tracing";

import { runCursorPrompt } from "./cursor.js";

const retrieveContext = observe(
  async (query: string): Promise<string> => {
    updateActiveObservation({ input: { query } });

    const context =
      "Langfuse is an open-source LLM engineering platform for tracing, prompt management, and evaluation.";

    updateActiveObservation({ output: { contextLength: context.length } });
    return context;
  },
  { name: "retrieve-context", asType: "span", captureInput: false, captureOutput: false },
);

export async function handleChat(
  message: string,
  options: { userId?: string; sessionId?: string } = {},
): Promise<string> {
  return startActiveObservation("chat-response", async (span) => {
    span.update({ input: { message } });

    const traceAttrs: {
      tags: string[];
      userId?: string;
      sessionId?: string;
    } = { tags: ["chat"] };

    if (options.userId) traceAttrs.userId = options.userId;
    if (options.sessionId) traceAttrs.sessionId = options.sessionId;

    const reply = await propagateAttributes(traceAttrs, async () => {
      const context = await retrieveContext(message);

      const prompt = `You are a helpful assistant. Use the provided context to answer concisely.

Context:
${context}

Question: ${message}`;

      return runCursorPrompt(prompt);
    });

    span.update({ output: { reply } });
    return reply;
  });
}
