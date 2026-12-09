import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const REQUEST_ID_HEADER = "x-request-id";

export function getRequestId(res: Response): string {
  const existing = res.locals.requestId;
  if (typeof existing === "string" && existing.length > 0) {
    return existing;
  }
  const fallback = randomUUID();
  res.locals.requestId = fallback;
  return fallback;
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingHeader = req.header(REQUEST_ID_HEADER);
  const trimmed = typeof incomingHeader === "string" ? incomingHeader.trim() : "";
  const isSafeId = trimmed.length > 0 && trimmed.length <= 128 && /^[a-zA-Z0-9._-]+$/.test(trimmed);
  const requestId = isSafeId ? trimmed : randomUUID();

  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
