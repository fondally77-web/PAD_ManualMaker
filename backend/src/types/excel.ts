export interface ParsedPADData {
  fileName?: string;
  steps: PADStep[];
}

export interface PADStep {
  step: number;
  action: string;
  target: string;
  value: string;
  description: string;
  aiConfidence?: number;
  aiReasoning?: string;
}