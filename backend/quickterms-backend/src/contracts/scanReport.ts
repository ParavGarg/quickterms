import { z } from "zod";

export const SeveritySchema = z.enum(["high", "medium", "low", "info"]);

export const FixKindSchema = z.enum(["copy", "ui", "html_css"]);

export const FixSuggestionSchema = z.object({
  before: z.string().min(1),
  after: z.string().min(1),
  kind: FixKindSchema
});

export const FindingSchema = z.object({
  id: z.string().min(1),
  ruleId: z.string().min(1),
  category: z.string().min(1),
  severity: SeveritySchema,
  title: z.string().min(1),
  whatWeSaw: z.string().min(1),
  whyItMatters: z.string().min(1),
  evidence: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  needsManualVerification: z.boolean(),
  fix: FixSuggestionSchema.nullable()
});

export const ContradictionSchema = z.object({
  id: z.string().min(1),
  claim: z.string().min(1),
  quotedFromPolicy: z.string().min(1),
  observedOnPage: z.string().min(1),
  severity: SeveritySchema,
  confidence: z.number().min(0).max(1),
  fixHint: z.string().min(1)
});

export const ScoreBandSchema = z.enum([
  "ready",
  "needs_work",
  "high_risk",
  "insufficient_data"
]);

export const ScanReportSchema = z.object({
  score: z.number().min(0).max(100),
  band: ScoreBandSchema,
  confidence: z.number().min(0).max(1),
  breakdownByCategory: z.record(z.string(), z.number().min(0).max(100)),
  findings: z.array(FindingSchema),
  contradictions: z.array(ContradictionSchema),
  manualVerificationItems: z.array(z.string()),
  disclaimer: z.string().min(1),
  engineVersion: z.string().min(1),
  generatedAt: z.string().datetime({ offset: true }),
  usedLLM: z.boolean()
});

export type Severity = z.infer<typeof SeveritySchema>;
export type FixKind = z.infer<typeof FixKindSchema>;
export type FixSuggestion = z.infer<typeof FixSuggestionSchema>;
export type Finding = z.infer<typeof FindingSchema>;
export type Contradiction = z.infer<typeof ContradictionSchema>;
export type ScoreBand = z.infer<typeof ScoreBandSchema>;
export type ScanReport = z.infer<typeof ScanReportSchema>;
