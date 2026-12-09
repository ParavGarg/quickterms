import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { createLogger } from "../src/utils/logger.js";

function makeTestApp() {
  const env = loadEnv({
    NODE_ENV: "test",
    PORT: "3000",
    LOG_LEVEL: "silent"
  });
  const logger = createLogger("silent");
  return createApp({ env, logger, version: "0.1.0" });
}

describe("GET /v1/health", () => {
  it("returns status ok, version, and non-negative uptimeSeconds with a request ID", async () => {
    const app = makeTestApp();
    const res = await request(app).get("/v1/health");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.body.status).toBe("ok");
    expect(res.body.version).toBe("0.1.0");
    expect(typeof res.body.uptimeSeconds).toBe("number");
    expect(res.body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  it("echoes a valid incoming x-request-id header", async () => {
    const app = makeTestApp();
    const res = await request(app)
      .get("/v1/health")
      .set("x-request-id", "demo-trace-101");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBe("demo-trace-101");
    expect(res.body.requestId).toBe("demo-trace-101");
  });

  it("returns clean 404 JSON on unknown routes without crashing", async () => {
    const app = makeTestApp();
    const res = await request(app).get("/v1/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not Found");
  });
});
