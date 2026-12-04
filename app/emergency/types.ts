import type { Language } from "@/lib/types";

export interface EmergencyDetails {
  whenHappened: string;
  amountSent: string;
  paymentMethod: string;
  callerClaim: string;
}

export interface EmergencyRequest {
  language: Language;
  details: EmergencyDetails;
}

export interface EmergencyResponse {
  summaryTitle: string;
  factsSummary: string;
  nextSteps: string[];
  spokenSummary: string;
  whatsappText: string;
  usedFallback?: boolean;
}
