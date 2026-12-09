import express, { type NextFunction, type Request, type Response } from "express";
import type { Logger } from "pino";
import { loadEnv, type AppEnv } from "./config/env.js";
import { getRequestId, requestIdMiddleware } from "./middleware/requestId.js";
import { createLogger } from "./utils/logger.js";

const SERVICE_VERSION = "0.1.0";

export type AppDependencies = {
  env?: AppEnv;
  logger?: Logger;
  version?: string;
};

export function createApp(deps: AppDependencies = {}) {
  const env = deps.env ?? loadEnv();
  const logger =
    deps.logger ??
    createLogger(env.logLevel).child({
      component: "http-app"
    });
  const version = deps.version ?? SERVICE_VERSION;

  const app = express();
  app.disable("x-powered-by");

  app.use(express.json({ limit: "256kb" }));
  app.use(requestIdMiddleware);

  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = getRequestId(res);
    logger.info(
      {
        requestId,
        method: req.method,
        path: req.originalUrl
      },
      "Incoming request"
    );
    next();
  });

  app.get("/v1/health", (_req: Request, res: Response) => {
    const requestId = getRequestId(res);
    res.status(200).json({
      status: "ok",
      version,
      uptimeSeconds: Math.floor(process.uptime()),
      requestId
    });
  });

  app.use((req: Request, res: Response) => {
    const requestId = getRequestId(res);
    res.status(404).json({
      error: "Not Found",
      message: `Route ${req.method} ${req.originalUrl} does not exist`,
      requestId
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const requestId = getRequestId(res);

    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
      logger.warn({ requestId }, "Invalid JSON payload received");
      res.status(400).json({
        error: "Invalid JSON",
        message: "Request body must be valid JSON",
        requestId
      });
      return;
    }

    const message = err instanceof Error ? err.message : "Unexpected server error";
    logger.error({ requestId, errMessage: message }, "Unhandled application error");
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred while processing the request",
      requestId
    });
  });

  return app;
}
