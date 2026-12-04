import type { Language } from "./types";

export type RedFlagId =
  | "urgency"
  | "threat"
  | "secret_code"
  | "install_app"
  | "secrecy"
  | "stay_on_call"
  | "fake_authority"
  | "money_request"
  | "strange_link";

export type ScenarioId =
  | "fake_kyc"
  | "courier"
  | "digital_arrest"
  | "electricity";

export interface LocalizedText {
  hi: string;
  en: string;
  hinglish: string;
}

export interface DrillTurnScript {
  flag: RedFlagId;
  caller: LocalizedText;
  refuseHint: LocalizedText;
}

export interface DrillScenario {
  id: ScenarioId;
  icon: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  callerName: LocalizedText;
  turns: DrillTurnScript[];
}

export interface DrillHistoryEntry {
  role: "caller" | "user";
  text: string;
}

export interface DrillScenarioSummary {
  id: ScenarioId;
  icon: string;
  title: string;
  subtitle: string;
  callerName: string;
}

export type DrillResult = "passed" | "partly" | "fell_for_it";

export interface DrillDebriefFlag {
  id: RedFlagId;
  label: string;
  explanation: string;
}

export interface DrillDebrief {
  result: DrillResult;
  stars: 0 | 1 | 2 | 3;
  summary: string;
  caught: DrillDebriefFlag[];
  missed: DrillDebriefFlag[];
  tip: string;
}

export interface DrillRequest {
  language: Language;
  start?: boolean;
  scenario?: ScenarioId;
  history?: DrillHistoryEntry[];
}

export interface DrillResponse {
  scenarios?: DrillScenarioSummary[];
  callerLine: string | null;
  refuseHint: string | null;
  turn: number;
  totalTurns: number;
  done: boolean;
  stopNow: string | null;
  debrief: DrillDebrief | null;
}
