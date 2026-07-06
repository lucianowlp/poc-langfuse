import {
  observe,
  propagateAttributes,
  startActiveObservation,
  updateActiveObservation,
} from "@langfuse/tracing";

import { langfuse } from "../langfuse-client.js";
import { runCursorPrompt } from "./cursor.js";

const fetchLangfusePrompt = observe(
  async (promptName: string, label?: string) => {
    updateActiveObservation({ input: { promptName, label } });

    const prompt = await langfuse.prompt.get(promptName, {
      type: "text",
      ...(label ? { label } : {}),
    });

    updateActiveObservation({
      output: {
        name: prompt.name,
        version: prompt.version,
        labels: prompt.labels,
      },
    });

    return prompt;
  },
  { name: "fetch-langfuse-prompt", asType: "span", captureInput: false, captureOutput: false },
);

export async function handlePrompt(
  promptName: string,
  variables: Record<string, string>,
  options: { userId?: string; sessionId?: string; label?: string } = {},
): Promise<{ reply: string; prompt: { name: string; version: number } }> {
  return startActiveObservation("prompt-response", async (span) => {
    span.update({ input: { promptName, variables } });

    const traceAttrs: {
      tags: string[];
      userId?: string;
      sessionId?: string;
    } = { tags: ["prompt", promptName] };

    if (options.userId) traceAttrs.userId = options.userId;
    if (options.sessionId) traceAttrs.sessionId = options.sessionId;

    const result = await propagateAttributes(traceAttrs, async () => {
      const langfusePrompt = await fetchLangfusePrompt(promptName, options.label);
      const compiledPrompt = langfusePrompt.compile(variables);

      const promptLink = {
        name: langfusePrompt.name,
        version: langfusePrompt.version,
        isFallback: langfusePrompt.isFallback,
      };

      const reply = await runCursorPrompt(compiledPrompt, { promptLink });
      return { reply, prompt: { name: langfusePrompt.name, version: langfusePrompt.version } };
    });

    span.update({ output: { reply: result.reply, prompt: result.prompt } });
    return result;
  });
}
