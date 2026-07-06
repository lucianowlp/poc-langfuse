import "./instrumentation.js";

import express from "express";

import { langfuseSpanProcessor, otelSdk } from "./instrumentation.js";
import { chatRouter } from "./routes/chat.js";
import { promptRouter } from "./routes/prompt.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json());
app.use(chatRouter);
app.use(promptRouter);

const server = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

async function shutdown() {
  console.log("Shutting down...");
  server.close();
  await langfuseSpanProcessor.forceFlush();
  await otelSdk.shutdown();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
