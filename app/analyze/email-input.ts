import type { AnalysisContextFields } from "@/lib/analyzer/types";

/** Le corps complet prime sur les coordonnées de l'expéditeur. */
export function getEmailInput(input: {
  mainValue: string;
  contextFields: AnalysisContextFields;
  imageBase64: string;
  emailLinks: readonly { value: string }[];
}): { value: string; hasContent: boolean } {
  const value = input.mainValue.trim() || [
    input.contextFields.senderEmail,
    input.contextFields.senderName,
    input.contextFields.subject,
  ].filter((field) => field?.trim()).join("\n").trim();
  return {
    value,
    hasContent: Boolean(value || input.imageBase64.trim() || input.emailLinks.some((link) => link.value.trim())),
  };
}
