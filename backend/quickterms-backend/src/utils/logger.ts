import pino, { type Logger } from "pino";

export type LogLevel = "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";

export function createLogger(level: LogLevel = "info"): Logger {
  return pino({
    level,
    base: {
      service: "quickterms-backend"
    },
    timestamp: pino.stdTimeFunctions.isoTime
  });
}
