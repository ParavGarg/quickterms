import { z } from "zod";

export const PageTypeSchema = z.enum([
  "checkout",
  "signup",
  "product",
  "policy",
  "other"
]);

export const CheckboxOrRadioSignalSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  checked: z.boolean(),
  required: z.boolean(),
  nearText: z.string()
});

export const ButtonRoleSchema = z.enum(["accept", "reject", "other", "unknown"]);

export const ButtonSignalSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  role: ButtonRoleSchema,
  fontSizePx: z.number().min(0),
  bgColor: z.string(),
  textColor: z.string(),
  widthPx: z.number().min(0),
  heightPx: z.number().min(0),
  isVisible: z.boolean()
});

export const BannerKindSchema = z.enum(["cookie", "promo", "urgency", "other"]);

export const BannerTextSignalSchema = z.object({
  text: z.string(),
  kind: BannerKindSchema
});

export const PriceLabelSignalSchema = z.object({
  text: z.string(),
  currentPrice: z.number().min(0).nullable(),
  strikethroughPrice: z.number().min(0).nullable(),
  claimedDiscountPercent: z.number().min(0).max(100).nullable()
});

export const DisclosuresSignalSchema = z.object({
  hasEntityName: z.boolean(),
  hasGrievanceOfficer: z.boolean(),
  hasImportCountryInfo: z.boolean(),
  hasSponsoredLabelWhereSponsored: z.boolean().nullable(),
  hasComplianceCertificateVisible: z.boolean().nullable()
});

export const FormFieldSignalSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  label: z.string(),
  required: z.boolean()
});

export const ScriptCategorySchema = z.enum(["analytics", "ads", "social", "other"]);

export const ScriptVisibleSignalSchema = z.object({
  host: z.string().min(1),
  category: ScriptCategorySchema
});

export const ScanSignalsSchema = z.object({
  checkboxes: z.array(CheckboxOrRadioSignalSchema),
  radios: z.array(CheckboxOrRadioSignalSchema),
  buttons: z.array(ButtonSignalSchema),
  bannerTexts: z.array(BannerTextSignalSchema),
  priceLabels: z.array(PriceLabelSignalSchema),
  disclosures: DisclosuresSignalSchema,
  formFields: z.array(FormFieldSignalSchema),
  scriptsVisible: z.array(ScriptVisibleSignalSchema)
});

export const ScanOptionsSchema = z.object({
  language: z.enum(["en", "hi"]).default("en"),
  useLLM: z.boolean().default(false)
});

export const ScanRequestSchema = z.object({
  pageUrl: z.string().url(),
  pageTitle: z.string().optional(),
  scannedAt: z.string().datetime({ offset: true }),
  pageType: PageTypeSchema,
  signals: ScanSignalsSchema,
  policyText: z.string().max(200000).optional(),
  options: ScanOptionsSchema.optional()
});

export type PageType = z.infer<typeof PageTypeSchema>;
export type CheckboxOrRadioSignal = z.infer<typeof CheckboxOrRadioSignalSchema>;
export type ButtonSignal = z.infer<typeof ButtonSignalSchema>;
export type BannerTextSignal = z.infer<typeof BannerTextSignalSchema>;
export type PriceLabelSignal = z.infer<typeof PriceLabelSignalSchema>;
export type DisclosuresSignal = z.infer<typeof DisclosuresSignalSchema>;
export type FormFieldSignal = z.infer<typeof FormFieldSignalSchema>;
export type ScriptVisibleSignal = z.infer<typeof ScriptVisibleSignalSchema>;
export type ScanSignals = z.infer<typeof ScanSignalsSchema>;
export type ScanOptions = z.infer<typeof ScanOptionsSchema>;
export type ScanRequest = z.infer<typeof ScanRequestSchema>;
