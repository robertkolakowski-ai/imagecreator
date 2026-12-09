import type { StudioGraphExecutionResult } from '@agents/types';

export interface SynthesisProgressEvent {
  stepIndex: number; // 0..5 matching the 6 Agent Graph nodes
  nodeId: string;
  message: string;
}

export interface SynthesisOutput {
  imageUrl: string;
  providerUsed: string;
  actualCostNok: number;
  actualCostOre: number;
  trace: StudioGraphExecutionResult;
}

export interface ServerGenerateResponse {
  ok: boolean;
  sandboxRestricted?: boolean;
  allowBrowserFallback?: boolean;
  imageUrl?: string;
  providerUsed?: string;
  paidUsed?: boolean;
  actualCostNok?: number;
  actualCostOre?: number;
  attempts?: Array<{ provider: string; ok: boolean; ms: number; error?: string }>;
  errorMessage?: string;
  code?: string;
}
