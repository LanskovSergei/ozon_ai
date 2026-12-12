import type { AiSettings } from "./ai";
import type { Role } from "./roles";
import type { DisclaimerMode, FormatSpec } from "./types";

export interface SlotReport {
  role: Role;
  found: boolean;
  layerName?: string;
}

export interface MasterInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  mode: "slots" | "scale";
  slots: SlotReport[];
}

export interface QaIssue {
  level: "error" | "warn";
  formatId: string;
  frameName: string;
  nodeId: string;
  text: string;
}

export interface GenerateRequest {
  type: "generate";
  masterIds: string[];
  campaign: string;
  contractor: string;
  formats: FormatSpec[];
  overrides: Record<string, DisclaimerMode>;
  ai: AiSettings;
}

export type UiToPlugin =
  | GenerateRequest
  | { type: "audit" }
  | { type: "template" }
  | { type: "save-formats"; formats: FormatSpec[] }
  | { type: "reset-formats" }
  | { type: "focus"; nodeId: string }
  | { type: "guides"; visible: boolean }
  | { type: "save-ai"; ai: AiSettings }
  | { type: "cancel" }
  | { type: "gen-result"; id: number; bytes?: Uint8Array; error?: string };

export type PluginToUi =
  | { type: "init"; formats: FormatSpec[] | null; ai?: AiSettings }
  | { type: "selection"; masters: MasterInfo[] }
  | { type: "progress"; done: number; total: number }
  | { type: "log"; text: string }
  | { type: "generated"; count: number; warnings: string[]; painted: number }
  | { type: "qa"; issues: QaIssue[]; frames: number }
  | { type: "done" }
  | { type: "error"; message: string }
  | { type: "gen"; id: number; bytes: Uint8Array; ratio: string; settings: AiSettings };
