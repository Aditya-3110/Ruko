export type Language = "hi" | "en" | "hinglish" | "mr";

export type Verdict = "scam" | "safe" | "not_sure" | "need_help" | "emergency";

export interface ConversationTurn {
  role: "user" | "assistant";
  text: string;
}

export interface CheckRequest {
  transcript: string;
  history: ConversationTurn[];
  language: Language;
  followUpCount: number;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface CheckResponse {
  verdict: Verdict;
  reason: string;
  nextStep: string;
  followUpQuestion: string | null;
  spokenReply: string;
}
