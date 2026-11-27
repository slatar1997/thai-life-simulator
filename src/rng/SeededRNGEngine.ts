import type { RNGRecord, RNGStreamName } from '../domain/index.ts';
import { drawFromCanonicalKey, generateRandomLifeSeed, RNG_VERSION } from './hash.ts';
import {
  computeOutcomeProbability,
  OutcomeModifier,
  resolveTieredOutcome,
  selectMultipleWeightedWithoutReplacement,
  selectWeightedFromFloat,
  TieredOutcomeOption,
  WeightedCandidate,
  WeightedSelectionResult,
} from './checks.ts';
import {
  DEFAULT_EVENT_RARITY_WEIGHTS,
  DEFAULT_RANDOM_EVENT_COUNT_WEIGHTS,
  EventRarity,
  getNonEmptyRarityWeights,
} from './tables.ts';

export interface SerializedRNGState {
  lifeId: string;
  lifeSeed: string;
  rngVersion: string;
  ruleSetVersion: string;
  streamCursors: Record<string, number>;
  records: RNGRecord[];
}

export interface DrawOptions {
  stream: RNGStreamName;
  year: number;
  contextId: string;
  explicitStep?: number;
  operation?: RNGRecord['operation'];
  linkedEventInstanceId?: string;
  linkedChoiceId?: string;
  createdAtTurnId?: string;
}

export class SeededRNGEngine {
  public readonly lifeId: string;
  public readonly lifeSeed: string;
  public readonly rngVersion: string;
  public readonly ruleSetVersion: string;
  private streamCursors: Record<string, number>;
  private recordsById: Map<string, RNGRecord>;
  private recordList: RNGRecord[];

  constructor(params: {
    lifeId: string;
    lifeSeed?: string;
    rngVersion?: string;
    ruleSetVersion?: string;
    streamCursors?: Record<string, number>;
    records?: RNGRecord[];
  }) {
    this.lifeId = params.lifeId;
    const trimmedSeed = params.lifeSeed?.trim().normalize('NFC');
    this.lifeSeed = trimmedSeed && trimmedSeed.length > 0 ? trimmedSeed : generateRandomLifeSeed();
    this.rngVersion = params.rngVersion ?? RNG_VERSION;
    this.ruleSetVersion = params.ruleSetVersion ?? 'ruleset-th-v1';
    this.streamCursors = { ...(params.streamCursors ?? {}) };
    this.recordsById = new Map();
    this.recordList = [];
    if (params.records) {
      for (const rec of params.records) {
        this.recordsById.set(rec.id, rec);
        this.recordList.push(rec);
      }
    }
  }

  public static fromSerialized(data: SerializedRNGState): SeededRNGEngine {
    return new SeededRNGEngine({
      lifeId: data.lifeId,
      lifeSeed: data.lifeSeed,
      rngVersion: data.rngVersion,
      ruleSetVersion: data.ruleSetVersion,
      streamCursors: data.streamCursors,
      records: data.records,
    });
  }

  public serialize(maxRecentYearsToKeep = 10, currentYearCE?: number): SerializedRNGState {
    let records = this.recordList;
    if (currentYearCE !== undefined && maxRecentYearsToKeep > 0) {
      const minYear = currentYearCE - maxRecentYearsToKeep;
      records = this.recordList.filter((r) => r.year >= minYear);
    }
    return {
      lifeId: this.lifeId,
      lifeSeed: this.lifeSeed,
      rngVersion: this.rngVersion,
      ruleSetVersion: this.ruleSetVersion,
      streamCursors: { ...this.streamCursors },
      records: [...records],
    };
  }

  public getRecords(): RNGRecord[] {
    return [...this.recordList];
  }

  public getCursors(): Record<string, number> {
    return { ...this.streamCursors };
  }

  private cursorKey(year: number, stream: RNGStreamName, contextId: string): string {
    return `${year}|${stream}|${contextId}`;
  }

  public drawRecord(
    options: DrawOptions,
    resolveValue?: (floatValue: number) => string | number | boolean | null,
  ): RNGRecord {
    const cKey = this.cursorKey(options.year, options.stream, options.contextId);
    const step = options.explicitStep ?? (this.streamCursors[cKey] ?? 0);
    const recordId = `${this.lifeId}:${options.year}:${options.stream}:${options.contextId}:${step}`;

    const existing = this.recordsById.get(recordId);
    if (existing) {
      return existing;
    }

    const canonicalKey = `${this.rngVersion}|${this.lifeSeed}|${this.lifeId}|${options.year}|${options.stream}|${options.contextId}|${step}`;
    const { rawUint32, floatValue } = drawFromCanonicalKey(canonicalKey);
    const resolvedValue = resolveValue ? resolveValue(floatValue) : floatValue;

    const record: RNGRecord = {
      id: recordId,
      version: 1,
      status: 'recorded',
      lifeId: this.lifeId,
      year: options.year,
      stream: options.stream,
      contextId: options.contextId,
      step,
      rngVersion: this.rngVersion,
      ruleSetVersion: this.ruleSetVersion,
      rawUint32,
      floatValue,
      operation: options.operation ?? 'float',
      resolvedValue,
      linkedEventInstanceId: options.linkedEventInstanceId,
      linkedChoiceId: options.linkedChoiceId,
      createdAtTurnId: options.createdAtTurnId,
    };

    if (options.explicitStep === undefined) {
      this.streamCursors[cKey] = step + 1;
    } else if ((this.streamCursors[cKey] ?? 0) <= step) {
      this.streamCursors[cKey] = step + 1;
    }

    this.recordsById.set(record.id, record);
    this.recordList.push(record);
    return record;
  }

  public nextFloat(stream: RNGStreamName, year: number, contextId: string, explicitStep?: number): number {
    return this.drawRecord({ stream, year, contextId, explicitStep, operation: 'float' }).floatValue;
  }

  public nextInt(
    stream: RNGStreamName,
    year: number,
    contextId: string,
    minInclusive: number,
    maxInclusive: number,
    explicitStep?: number,
  ): number {
    const lo = Math.ceil(Math.min(minInclusive, maxInclusive));
    const hi = Math.floor(Math.max(minInclusive, maxInclusive));
    const rec = this.drawRecord(
      { stream, year, contextId, explicitStep, operation: 'int_range' },
      (f) => lo + Math.floor(f * (hi - lo + 1)),
    );
    return typeof rec.resolvedValue === 'number' ? rec.resolvedValue : lo;
  }

  public rollProbability(
    stream: RNGStreamName,
    year: number,
    contextId: string,
    probability: number,
    explicitStep?: number,
  ): { success: boolean; record: RNGRecord } {
    if (probability <= 0) {
      const record = this.drawRecord(
        { stream, year, contextId, explicitStep, operation: 'probability' },
        () => false,
      );
      return { success: false, record };
    }
    if (probability >= 1) {
      const record = this.drawRecord(
        { stream, year, contextId, explicitStep, operation: 'probability' },
        () => true,
      );
      return { success: true, record };
    }
    const record = this.drawRecord(
      { stream, year, contextId, explicitStep, operation: 'probability' },
      (f) => f < probability,
    );
    return { success: Boolean(record.resolvedValue), record };
  }

  public selectWeighted<T>(
    stream: RNGStreamName,
    year: number,
    contextId: string,
    candidates: WeightedCandidate<T>[],
    explicitStep?: number,
  ): WeightedSelectionResult<T> & { record: RNGRecord } {
    const record = this.drawRecord({
      stream,
      year,
      contextId,
      explicitStep,
      operation: 'weighted_choice',
    });
    const res = selectWeightedFromFloat(candidates, record.floatValue);
    return { ...res, record };
  }

  public selectMultipleWeighted<T>(
    stream: RNGStreamName,
    year: number,
    contextId: string,
    candidates: WeightedCandidate<T>[],
    count: number,
    excludeSameSemanticGroup = true,
  ): T[] {
    return selectMultipleWeightedWithoutReplacement(
      candidates,
      count,
      () => this.nextFloat(stream, year, contextId),
      { excludeSameSemanticGroup },
    );
  }

  public rollOutcomeCheck(params: {
    year: number;
    contextId: string;
    baseProb: number;
    bonuses?: OutcomeModifier[];
    penalties?: OutcomeModifier[];
    minProb?: number;
    maxProb?: number;
    linkedEventInstanceId?: string;
    linkedChoiceId?: string;
    explicitStep?: number;
  }): { success: boolean; finalProbability: number; record: RNGRecord } {
    const finalProbability = computeOutcomeProbability(params);
    const record = this.drawRecord(
      {
        stream: 'outcome',
        year: params.year,
        contextId: params.contextId,
        explicitStep: params.explicitStep,
        operation: 'outcome_check',
        linkedEventInstanceId: params.linkedEventInstanceId,
        linkedChoiceId: params.linkedChoiceId,
      },
      (f) => f < finalProbability,
    );
    return {
      success: Boolean(record.resolvedValue),
      finalProbability,
      record,
    };
  }

  public rollTieredOutcome<T>(
    year: number,
    contextId: string,
    tiers: TieredOutcomeOption<T>[],
    explicitStep?: number,
  ): { chosen: TieredOutcomeOption<T> | null; record: RNGRecord } {
    const record = this.drawRecord({
      stream: 'outcome',
      year,
      contextId,
      explicitStep,
      operation: 'outcome_check',
    });
    const chosen = resolveTieredOutcome(tiers, record.floatValue);
    return { chosen, record };
  }

  public rollAnnualRandomEventCount(year: number, contextId = 'annual_event_count'): 0 | 1 | 2 | 3 {
    const res = this.selectWeighted(
      'event',
      year,
      contextId,
      DEFAULT_RANDOM_EVENT_COUNT_WEIGHTS.map((entry) => ({
        item: entry.count,
        eligible: true,
        baseWeight: entry.weight,
      })),
    );
    return res.selected ?? 1;
  }

  public rollEventRarity(
    year: number,
    eligibleCountsByRarity: Record<EventRarity, number>,
    contextId = 'annual_event_rarity',
    baseWeights: Record<EventRarity, number> = DEFAULT_EVENT_RARITY_WEIGHTS,
  ): EventRarity | null {
    const nonEmpty = getNonEmptyRarityWeights(eligibleCountsByRarity, baseWeights);
    if (nonEmpty.length === 0) return null;
    const res = this.selectWeighted(
      'event',
      year,
      contextId,
      nonEmpty.map((entry) => ({
        item: entry.rarity,
        eligible: true,
        baseWeight: entry.weight,
      })),
    );
    return res.selected;
  }
}
