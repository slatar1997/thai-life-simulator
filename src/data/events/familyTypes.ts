import type { LifeStage } from '../../domain/index.ts';

/** Shorthand effect map: h=happiness hl=health sm=smarts lk=looks st=stress en=energy fi=fitness co=conduct fa=fame ls=lifeSatisfaction $=cash(THB; negative = spend) */
export type FxShort = Partial<Record<'h' | 'hl' | 'sm' | 'lk' | 'st' | 'en' | 'fi' | 'co' | 'fa' | 'ls' | '$', number>>;

export interface ChoiceDef {
  id: string;
  label: string;
  /** time points consumed (0-12) */
  cost?: number;
  /** probability (0-100) of the good outcome */
  pOk: number;
  ok: [narrative: string, fx: FxShort];
  bad: [narrative: string, fx: FxShort];
}

/** variant = [key, titleTH, flavorTH] */
export type VariantDef = readonly [string, string, string];

export interface EventFamily {
  id: string;
  category: string;
  stages: LifeStage[];
  minAge?: number;
  maxAge?: number;
  tone: 'positive' | 'neutral_mixed' | 'negative';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  weight: number;
  cooldown?: number;
  oncePerLife?: boolean;
  /** shared lead-in sentence for the narrative */
  intro: string;
  variants: readonly VariantDef[];
  choices: readonly ChoiceDef[];
}
