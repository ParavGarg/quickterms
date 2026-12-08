import { z } from 'zod';

export const SeveritySchema = z.enum(['high', 'medium', 'low']);

export const FindingCategorySchema = z.enum([
  'dark-pattern',
  'auto-renewal',
  'hidden-fees',
  'unilateral-terms',
  'privacy-consent',
  'dispute-rights',
]);

export const ScanSourceSchema = z.enum(['dom', 'text']);

export const FindingSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: FindingCategorySchema,
  severity: SeveritySchema,
  source: ScanSourceSchema,
  evidence: z.string().min(1),
  selector: z.string().optional(),
  reason: z.string().min(1),
  beforeText: z.string().min(1),
  afterText: z.string().min(1),
});

export const ScanResultSchema = z.object({
  scanId: z.string().min(1),
  url: z.string().optional(),
  scannedAt: z.string().datetime(),
  readinessScore: z.number().min(0).max(100),
  summary: z.string().min(1),
  disclaimer: z.string().min(1),
  findings: z.array(FindingSchema),
});

export type Severity = z.infer<typeof SeveritySchema>;
export type FindingCategory = z.infer<typeof FindingCategorySchema>;
export type ScanSource = z.infer<typeof ScanSourceSchema>;
export type Finding = z.infer<typeof FindingSchema>;
export type ScanResult = z.infer<typeof ScanResultSchema>;