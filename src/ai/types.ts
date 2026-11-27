import { z } from 'zod';
import { EffectDescriptorSchema, EventChoiceSchema } from '../domain/index.ts';
import type { ContextSnapshot } from '../events/index.ts';

export const AIProposalSuccessSchema = z.object({
  status: z.literal('ok').default('ok'),
  titleTH: z.string().min(1).max(140),
  category: z.string().min(1).max(60),
  semanticGroupId: z.string().min(1).max(80),
  narrativeTH: z.string().min(1).max(1200),
  involvedPersonIds: z.array(z.string().min(1)).default([]),
  choices: z.array(EventChoiceSchema).min(1).max(4),
  proposedEffects: z.array(EffectDescriptorSchema).default([]),
});

export const AICannotGenerateSchema = z.object({
  status: z.literal('cannot_generate'),
  reason: z.string().min(1),
});

export const AIProposalResponseSchema = z.union([AIProposalSuccessSchema, AICannotGenerateSchema]);
export type AIProposalSuccess = z.infer<typeof AIProposalSuccessSchema>;
export type AIProposalResponse = z.infer<typeof AIProposalResponseSchema>;

export interface AIProviderRequest {
  snapshot: ContextSnapshot;
  promptText: string;
  signal?: AbortSignal;
}

export interface AIProvider {
  readonly kind: 'local_onnx' | 'external_https' | 'mock';
  readonly modelId: string;
  generateEventProposal(request: AIProviderRequest): Promise<string>;
}

export interface AIGatewayConfig {
  mode: 'offline_only' | 'local_onnx' | 'external_https';
  timeoutMs: number;
  maxRequestsPerYear: number;
  maxRetriesPerYear: number;
  maxRequestsPerLife: number;
  maxRequestsPerSession: number;
}

export const DEFAULT_AI_GATEWAY_CONFIG: AIGatewayConfig = {
  mode: 'offline_only',
  timeoutMs: 8000,
  maxRequestsPerYear: 1,
  maxRetriesPerYear: 1,
  maxRequestsPerLife: 120,
  maxRequestsPerSession: 40,
};
