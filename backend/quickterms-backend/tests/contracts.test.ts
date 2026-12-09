import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ScanReportSchema, ScanRequestSchema } from "../src/contracts/index.js";

const FIXTURE_FILES = [
  "bad-checkout.json",
  "clean-checkout.json",
  "minimal.json",
  "tricky-but-fine.json",
  "contradiction-demo.json",
  "hindi-policy.json"
] as const;

function loadFixture(fileName: string): unknown {
  const fullPath = path.resolve(process.cwd(), "fixtures", fileName);
  const raw = readFileSync(fullPath, "utf8");
  return JSON.parse(raw) as unknown;
}

describe("ScanRequestSchema fixtures", () => {
  for (const fileName of FIXTURE_FILES) {
    it(`accepts valid fixture: ${fileName}`, () => {
      const data = loadFixture(fileName);
      const result = ScanRequestSchema.safeParse(data);
      expect(result.success).toBe(true);
    });
  }
});

describe("ScanRequestSchema malformed payloads", () => {
  it("rejects invalid pageUrl", () => {
    const base = loadFixture("minimal.json") as Record<string, unknown>;
    const result = ScanRequestSchema.safeParse({
      ...base,
      pageUrl: "not-a-valid-url"
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid pageType", () => {
    const base = loadFixture("minimal.json") as Record<string, unknown>;
    const result = ScanRequestSchema.safeParse({
      ...base,
      pageType: "homepage"
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid scannedAt timestamp", () => {
    const base = loadFixture("minimal.json") as Record<string, unknown>;
    const result = ScanRequestSchema.safeParse({
      ...base,
      scannedAt: "yesterday"
    });
    expect(result.success).toBe(false);
  });

  it("rejects policyText exceeding 200000 characters", () => {
    const base = loadFixture("minimal.json") as Record<string, unknown>;
    const result = ScanRequestSchema.safeParse({
      ...base,
      policyText: "a".repeat(200001)
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing signals object", () => {
    const result = ScanRequestSchema.safeParse({
      pageUrl: "https://example.in",
      scannedAt: "2026-12-08T15:00:00Z",
      pageType: "other"
    });
    expect(result.success).toBe(false);
  });
});

describe("ScanReportSchema", () => {
  it("accepts a well-formed ScanReport", () => {
    const result = ScanReportSchema.safeParse({
      score: 72,
      band: "needs_work",
      confidence: 0.85,
      breakdownByCategory: {
        consent: 60,
        pricing: 85
      },
      findings: [
        {
          id: "f-1",
          ruleId: "UI_PRECHECKED_OPTIONAL",
          category: "consent",
          severity: "high",
          title: "Pre-checked optional checkbox",
          whatWeSaw: "Checkbox 'Send me partner offers' is pre-checked.",
          whyItMatters: "Users should actively opt in to optional marketing.",
          evidence: ["checkbox:cb-marketing-whatsapp"],
          confidence: 0.95,
          needsManualVerification: false,
          fix: {
            before: '<input type="checkbox" checked />',
            after: '<input type="checkbox" />',
            kind: "html_css"
          }
        }
      ],
      contradictions: [],
      manualVerificationItems: ["Verify backend consent logs store timestamp and purpose."],
      disclaimer:
        "QuickTerms is a pre-audit readiness helper only. It is not legal advice, a licence, or an official certificate.",
      engineVersion: "0.1.0",
      generatedAt: "2026-12-08T16:00:00Z",
      usedLLM: false
    });

    expect(result.success).toBe(true);
  });

  it("rejects out-of-range score or confidence", () => {
    const result = ScanReportSchema.safeParse({
      score: 150,
      band: "ready",
      confidence: 1.5,
      breakdownByCategory: {},
      findings: [],
      contradictions: [],
      manualVerificationItems: [],
      disclaimer: "Not legal advice.",
      engineVersion: "0.1.0",
      generatedAt: "2026-12-08T16:00:00Z",
      usedLLM: false
    });

    expect(result.success).toBe(false);
  });
});
