import { env, pipeline } from '@huggingface/transformers';
import type { AIProvider, AIProviderRequest } from './types.ts';

export interface LocalOnnxOptions {
  modelId?: string;
  allowRemoteDownload?: boolean;
  localModelPath?: string;
}

type TextGenPipeline = (
  prompt: string,
  options?: { max_new_tokens?: number; do_sample?: boolean; temperature?: number },
) => Promise<Array<{ generated_text?: string }>>;

/**
 * Secret-free local/in-browser neural LLM provider using @huggingface/transformers (ONNX).
 * Zero API keys required. Respects `allowRemoteDownload` (defaults to false for offline-safe tests).
 */
export class LocalOnnxProvider implements AIProvider {
  public readonly kind = 'local_onnx' as const;
  public readonly modelId: string;
  private readonly allowRemoteDownload: boolean;
  private readonly localModelPath?: string;
  private cachedPipeline: TextGenPipeline | null = null;

  constructor(options: LocalOnnxOptions = {}) {
    this.modelId = options.modelId ?? 'onnx-community/Qwen2.5-0.5B-Instruct';
    this.allowRemoteDownload = options.allowRemoteDownload ?? false;
    this.localModelPath = options.localModelPath;
  }

  public async getPipeline(): Promise<TextGenPipeline> {
    if (this.cachedPipeline) return this.cachedPipeline;

    env.allowRemoteModels = this.allowRemoteDownload;
    env.allowLocalModels = true;
    if (this.localModelPath) {
      env.localModelPath = this.localModelPath;
    }

    const gen = await pipeline('text-generation', this.modelId, {
      dtype: 'q4',
    });
    this.cachedPipeline = gen as unknown as TextGenPipeline;
    return this.cachedPipeline;
  }

  public async generateEventProposal(request: AIProviderRequest): Promise<string> {
    if (request.signal?.aborted) {
      throw new Error('ABORTED');
    }

    const gen = await this.getPipeline();
    if (request.signal?.aborted) {
      throw new Error('ABORTED');
    }

    const output = await gen(request.promptText, {
      max_new_tokens: 320,
      do_sample: false,
    });

    const first = Array.isArray(output) ? output[0] : undefined;
    const text = typeof first?.generated_text === 'string' ? first.generated_text : '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return JSON.stringify({ status: 'cannot_generate', reason: 'NO_JSON_IN_ONNX_OUTPUT' });
    }
    return jsonMatch[0];
  }
}
