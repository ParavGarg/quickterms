import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  GEMINI_API_KEY: z.string().trim().optional()
});

export type AppEnv = Readonly<{
  nodeEnv: "development" | "test" | "production";
  port: number;
  logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";
  geminiApiKey: string | undefined;
}>;

export function loadEnv(rawEnv: Record<string, string | undefined> = process.env): AppEnv {
  const parsed = EnvSchema.safeParse({
    NODE_ENV: rawEnv.NODE_ENV,
    PORT: rawEnv.PORT,
    LOG_LEVEL: rawEnv.LOG_LEVEL,
    GEMINI_API_KEY:
      rawEnv.GEMINI_API_KEY && rawEnv.GEMINI_API_KEY.trim().length > 0
        ? rawEnv.GEMINI_API_KEY
        : undefined
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return {
    nodeEnv: parsed.data.NODE_ENV,
    port: parsed.data.PORT,
    logLevel: parsed.data.LOG_LEVEL,
    geminiApiKey: parsed.data.GEMINI_API_KEY
  };
}
