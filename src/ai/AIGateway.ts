import {
  type AIGenerationRecord,
  AIGenerationRecordSchema,
  type EventInstance,
  EventInstanceSchema,
  type GameState,
} from '../domain/index.ts';
import {
  ContextEngine,
  type ContextSnapshot,
  EventDirector,
  EventValidator,
  FallbackEngine,
} from '../events/index.ts';
import { SeededRNGEngine } from '../rng/index.ts';
import { ExternalHttpsProvider } from './ExternalHttpsProvider.ts';
import { LocalOnnxProvider } from './LocalOnnxProvider.ts';
import {
  type AIGatewayConfig,
  AIProposalResponseSchema,
  type AIProvider,
  DEFAULT_AI_GATEWAY_CONFIG,
} from './types.ts';

export interface AIGatewayResult {
  event: EventInstance;
  state: GameState;
  record: AIGenerationRecord;
  usedFallback: boolean;
  latePayloadDiscarded?: boolean;
}

export class AIGateway {
  private config: AIGatewayConfig;
  private provider: AIProvider | null;
  private validator: EventValidator;
  private director: EventDirector;
  private sessionRequestCount = 0;
  private yearlyRequestCounts = new Map<string, number>();
  private genericCache = new Map<string, EventInstance>();

  constructor(options?: {
    config?: Partial<AIGatewayConfig>;
    provider?: AIProvider | null;
    validator?: EventValidator;
    director?: EventDirector;
  }) {
    this.config = { ...DEFAULT_AI_GATEWAY_CONFIG, ...(options?.config ?? {}) };
    this.validator = options?.validator ?? new EventValidator();
    this.director = options?.director ?? new EventDirector();

    if (options?.provider !== undefined) {
      this.provider = options.provider;
    } else if (this.config.mode === 'local_onnx') {
      this.provider = new LocalOnnxProvider();
    } else if (this.config.mode === 'external_https') {
      this.provider = new ExternalHttpsProvider({ enabled: false });
    } else {
      this.provider = null;
    }
  }

  public getSessionRequestCount(): number {
    return this.sessionRequestCount;
  }

  public purgeLifeCache(lifeId: string): void {
    for (const key of this.yearlyRequestCounts.keys()) {
      if (key.startsWith(`${lifeId}:`)) {
        this.yearlyRequestCounts.delete(key);
      }
    }
  }

  private buildPrompt(snapshot: ContextSnapshot): string {
    return [
      'สร้างเหตุการณ์จำลองชีวิตภาษาไทย 1 เหตุการณ์ในรูปแบบ JSON เท่านั้น',
      `อายุ: ${snapshot.age}, ช่วงวัย: ${snapshot.lifeStage}, จังหวัด: ${snapshot.provinceId}, ฐานะ: ${snapshot.wealthTier}`,
      `หมวดหมู่: ${snapshot.mechanicsConstraint.category}, ความหายาก: ${snapshot.mechanicsConstraint.rarity}`,
      `NPC ที่เกี่ยวข้อง: ${snapshot.relevantNpcs.map((n) => `${n.refId}:${n.firstNameTH}(${n.isAlive ? 'alive' : 'deceased'})`).join(', ') || 'ไม่มี'}`,
      'ห้ามใช้คำสั่งสิทธิ์สูง (mortality, birth_person, citizenship_change, settle_estate, lottery_jackpot, advance_calendar_year)',
    ].join('\n');
  }

  private createFallbackEvent(
    state: GameState,
    suffix = 'ai_fb',
  ): { event: EventInstance; state: GameState } {
    const dirRes = this.director.generateAnnualEvents(state, state.meta.calendarYearCE);
    if (dirRes.queuedEvents.length > 0) {
      return {
        event: { ...dirRes.queuedEvents[0]!, id: `ev_fb_${state.meta.calendarYearCE}_${suffix}` },
        state: dirRes.state,
      };
    }
    const rng = SeededRNGEngine.fromSerialized({
      lifeId: state.meta.saveId,
      lifeSeed: state.meta.lifeSeed,
      rngVersion: 'tls-rng-v1',
      ruleSetVersion: state.world.ruleSetId,
      streamCursors: state.events.rngCursors,
      records: state.events.rngRecords,
    });
    const proc = FallbackEngine.generateProceduralEvent(state, rng, 0);
    if (this.validator.validate(state, proc, 'pre_queue').valid) {
      const serialized = rng.serialize(10, state.meta.calendarYearCE);
      return {
        event: proc,
        state: {
          ...state,
          events: {
            ...state.events,
            rngRecords: serialized.records,
            rngCursors: serialized.streamCursors,
          },
        },
      };
    }
    const stat = FallbackEngine.generateStaticFallbackEvent(state, suffix);
    if (this.validator.validate(state, stat, 'pre_queue').valid) {
      return { event: stat, state };
    }
    return { event: FallbackEngine.generateAmbientEvent(state, suffix), state };
  }

  public async generateEventOrFallback(
    state: GameState,
    options?: {
      category?: string;
      rarity?: ContextSnapshot['mechanicsConstraint']['rarity'];
      tone?: ContextSnapshot['mechanicsConstraint']['tone'];
      cancelSignal?: { cancelled: boolean };
    },
  ): Promise<AIGatewayResult> {
    const startMs = Date.now();
    const yearCE = state.meta.calendarYearCE;
    const subMonth = state.meta.subMonth;
    const lifeId = state.meta.saveId;
    const yearKey = `${lifeId}:${yearCE}`;

    const recordFallback = (
      status: AIGenerationRecord['status'],
      providerKind: AIGenerationRecord['providerKind'],
      modelId: string,
      validationPassReached: number,
      errorReason?: string,
      latePayloadDiscarded = false,
    ): AIGatewayResult => {
      const { event: fbEvent, state: fallbackState } = this.createFallbackEvent(state);
      const rec = AIGenerationRecordSchema.parse({
        id: `airec_${yearCE}_${fallbackState.events.aiRecords.length + 1}`,
        version: 1,
        status,
        startDate: { year: yearCE, subMonth },
        endDate: null,
        ownerId: state.protagonistId,
        providerKind,
        modelId,
        latencyMs: Math.max(0, Date.now() - startMs),
        validationPassReached,
        errorReason: errorReason ?? null,
      });
      const nextState: GameState = {
        ...fallbackState,
        events: {
          ...fallbackState.events,
          aiRecords: [...fallbackState.events.aiRecords, rec],
        },
      };
      return {
        event: fbEvent,
        state: nextState,
        record: rec,
        usedFallback: true,
        latePayloadDiscarded,
      };
    };

    // Offline mode or no provider -> 4-tier offline fallback immediately
    if (this.config.mode === 'offline_only' || !this.provider) {
      return recordFallback('fallback_used', 'offline_fallback', 'offline-4tier-v1', 1);
    }

    // Budget checks (per-year, per-life, per-session)
    const usedThisYear = this.yearlyRequestCounts.get(yearKey) ?? 0;
    const maxAttemptsThisYear = this.config.maxRequestsPerYear + this.config.maxRetriesPerYear;
    if (usedThisYear >= this.config.maxRequestsPerYear) {
      return recordFallback('fallback_used', this.provider.kind, this.provider.modelId, 0, 'ANNUAL_BUDGET_EXHAUSTED');
    }
    if (state.events.aiRecords.length >= this.config.maxRequestsPerLife) {
      return recordFallback('fallback_used', this.provider.kind, this.provider.modelId, 0, 'LIFE_BUDGET_EXHAUSTED');
    }
    if (this.sessionRequestCount >= this.config.maxRequestsPerSession) {
      return recordFallback('fallback_used', this.provider.kind, this.provider.modelId, 0, 'SESSION_BUDGET_EXHAUSTED');
    }

    const snapshot = ContextEngine.buildSnapshot(state, {
      category: options?.category,
      rarity: options?.rarity,
      tone: options?.tone,
    });
    const cacheKey = `${snapshot.lifeStage}:${snapshot.mechanicsConstraint.category}:${snapshot.mechanicsConstraint.rarity}`;

    let lastError = 'UNKNOWN_AI_ERROR';
    let validationPassReached = 0;

    for (let attempt = 0; attempt < Math.min(2, maxAttemptsThisYear); attempt += 1) {
      this.yearlyRequestCounts.set(yearKey, (this.yearlyRequestCounts.get(yearKey) ?? 0) + 1);
      this.sessionRequestCount += 1;

      const controller = new AbortController();
      let timedOut = false;
      let timerId: ReturnType<typeof setTimeout> | undefined;

      try {
        let rawJson: string;
        try {
          rawJson = await Promise.race([
            this.provider.generateEventProposal({
              snapshot,
              promptText: this.buildPrompt(snapshot),
              signal: controller.signal,
            }),
            new Promise<never>((_, reject) => {
              timerId = setTimeout(() => {
                timedOut = true;
                controller.abort();
                reject(new Error('AI_TIMEOUT_8S'));
              }, this.config.timeoutMs);
            }),
          ]);
        } finally {
          if (timerId !== undefined) {
            clearTimeout(timerId);
          }
        }

        // Late payload discard if caller cancelled or state became stale
        if (options?.cancelSignal?.cancelled || ContextEngine.isSnapshotStale(snapshot, state)) {
          return recordFallback(
            'timed_out',
            this.provider.kind,
            this.provider.modelId,
            0,
            'LATE_PAYLOAD_DISCARDED',
            true,
          );
        }

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(rawJson);
        } catch {
          lastError = 'MALFORMED_JSON';
          continue;
        }

        const contractRes = AIProposalResponseSchema.safeParse(parsedJson);
        if (!contractRes.success) {
          lastError = 'SCHEMA_CONTRACT_MISMATCH';
          continue;
        }
        if (contractRes.data.status === 'cannot_generate') {
          lastError = `CANNOT_GENERATE:${contractRes.data.reason}`;
          break;
        }

        validationPassReached = 1;
        const prop = contractRes.data;
        const recId = `airec_${yearCE}_${state.events.aiRecords.length + 1}`;
        const candidateEvent = EventInstanceSchema.parse({
          id: `ev_ai_${yearCE}_${state.events.aiRecords.length + 1}`,
          version: 1,
          status: 'proposed',
          startDate: { year: yearCE, subMonth },
          endDate: null,
          ownerId: state.protagonistId,
          templateId: prop.semanticGroupId,
          source: 'ai_generated',
          yearCE,
          subMonth,
          titleTH: prop.titleTH,
          narrativeTH: prop.narrativeTH,
          rarity: snapshot.mechanicsConstraint.rarity,
          choices: prop.choices,
          rngRecordIds: [],
          aiGenerationRecordId: recId,
        });

        // Pass 1 EventValidator check
        const val = this.validator.validate(state, candidateEvent, 'pre_queue');
        if (!val.valid) {
          const isSafety = val.errors.some((e) => e.layer === 'safety_injection');
          lastError = val.errors[0]?.code ?? 'VALIDATION_FAILED';
          if (isSafety) {
            return recordFallback('rejected_safety', this.provider.kind, this.provider.modelId, 0, lastError);
          }
          continue;
        }

        // Cache generic (non-NPC-specific) validated events
        if (prop.involvedPersonIds.length === 0 && val.referencedNpcIds.length === 0) {
          this.genericCache.set(cacheKey, candidateEvent);
        }

        const rec = AIGenerationRecordSchema.parse({
          id: recId,
          version: 1,
          status: 'succeeded',
          startDate: { year: yearCE, subMonth },
          endDate: null,
          ownerId: state.protagonistId,
          providerKind: this.provider.kind,
          modelId: this.provider.modelId,
          latencyMs: Math.max(0, Date.now() - startMs),
          validationPassReached: 1,
          errorReason: null,
        });

        return {
          event: { ...candidateEvent, status: 'queued' },
          state: {
            ...state,
            events: {
              ...state.events,
              aiRecords: [...state.events.aiRecords, rec],
            },
          },
          record: rec,
          usedFallback: false,
        };
      } catch (err) {
        if (timedOut) {
          return recordFallback('timed_out', this.provider.kind, this.provider.modelId, 0, 'AI_TIMEOUT_8S', true);
        }
        lastError = err instanceof Error ? err.message : 'PROVIDER_ERROR';
      }
    }

    const finalStatus: AIGenerationRecord['status'] =
      lastError === 'AI_TIMEOUT_8S'
        ? 'timed_out'
        : validationPassReached > 0 || lastError.includes('VALIDATION') || lastError.includes('MALFORMED')
          ? 'failed_validation'
          : 'fallback_used';

    return recordFallback(finalStatus, this.provider.kind, this.provider.modelId, validationPassReached, lastError);
  }
}
