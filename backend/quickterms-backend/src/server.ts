import { loadEnv } from "./config/env.js";
import { createLogger } from "./utils/logger.js";
import { createApp } from "./app.js";

function startServer(): void {
  const env = loadEnv();
  const logger = createLogger(env.logLevel);
  const app = createApp({ env, logger });

  const server = app.listen(env.port, () => {
    logger.info(
      {
        port: env.port,
        nodeEnv: env.nodeEnv,
        hasGroqKey: Boolean(env.groqApiKey),
        groqModel: env.groqModel
      },
      "QuickTerms backend listening (pre-audit readiness helper only; not legal advice)"
    );
  });

  server.on("error", (err: Error) => {
    logger.error({ errMessage: err.message }, "HTTP server failed to start");
    process.exitCode = 1;
  });
}

startServer();