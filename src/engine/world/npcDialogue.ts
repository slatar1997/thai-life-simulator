import type { EventChoice, GameState, Memory, Person, Relationship } from '../../domain/index.ts';

export interface StructuredDialogueLine {
  npcId: string;
  npcNameTH: string;
  topic: string;
  lineTH: string;
  suggestedChoices: Array<{
    id: string;
    labelTH: string;
    closenessDelta: number;
    trustDelta: number;
  }>;
}

export interface ZeroAuthorityAiDialogueResult {
  ok: boolean;
  npcId: string;
  replyTextTH: string;
  requiresExplicitChoiceConfirmation: true;
  proposedChoice: EventChoice | null;
  blockedReasonTH?: string;
}

/**
 * Information hiding (Sec 77 L704):
 * An NPC only knows facts explicitly in their `knownFactMemoryIds` OR non-private shared/world memories.
 * Private player secrets (`isPrivateToOwner === true` where NPC is not involved) are strictly hidden.
 */
export function getNpcVisibleMemories(npc: Person, allMemories: readonly Memory[]): Memory[] {
  const knownIds = new Set(npc.npcAutonomy?.knownFactMemoryIds ?? []);
  return allMemories.filter((mem) => {
    if (knownIds.has(mem.id)) return true;
    if (mem.isPrivateToOwner && !mem.involvedPersonIds.includes(npc.id)) {
      return false;
    }
    return mem.involvedPersonIds.includes(npc.id) || mem.category === 'world';
  });
}

export function generateOfflineNpcDialogue(
  state: GameState,
  npcId: string,
  topic: 'greeting' | 'catch_up' | 'advice' | 'ask_help' = 'greeting',
): StructuredDialogueLine | null {
  const npc = state.people[npcId];
  if (!npc || !npc.isAlive) return null;

  const rel: Relationship | undefined = Object.values(state.relationships).find(
    (r) =>
      (r.personAId === state.protagonistId && r.personBId === npcId) ||
      (r.personBId === state.protagonistId && r.personAId === npcId),
  );

  const closeness = rel?.closeness ?? 40;
  const conflict = rel?.conflict ?? 0;
  const visibleMemories = getNpcVisibleMemories(npc, state.events.memories);
  const recentShared = visibleMemories[visibleMemories.length - 1];

  let lineTH: string;
  if (conflict >= 60) {
    lineTH = `${npc.firstNameTH}: "ช่วงนี้เรายังมีเรื่องค้างคาใจกันอยู่ พูดธุระมาสั้นๆ ดีกว่า"`;
  } else if (topic === 'advice') {
    lineTH =
      npc.personality.caution >= 60
        ? `${npc.firstNameTH}: "ค่อยๆ คิดและสำรองเงินไว้ก่อนดีกว่า อย่าเพิ่งรีบเสี่ยง"`
        : `${npc.firstNameTH}: "ถ้าเห็นโอกาสดีๆ ก็ลองคว้าไว้ดู ชีวิตต้องกล้าก้าว"`;
  } else if (topic === 'ask_help') {
    lineTH =
      closeness >= 60
        ? `${npc.firstNameTH}: "มีอะไรให้ช่วยบอกได้เลยนะ เรายังเป็นห่วงกันเสมอ"`
        : `${npc.firstNameTH}: "ขอฟังรายละเอียดก่อนนะว่าพอจะช่วยอะไรได้บ้าง"`;
  } else if (recentShared) {
    lineTH = `${npc.firstNameTH}: "สวัสดี! ยังจำเรื่อง '${recentShared.summaryTH}' ได้อยู่เลย ช่วงนี้เป็นยังไงบ้าง?"`;
  } else {
    lineTH =
      closeness >= 65
        ? `${npc.firstNameTH}: "ดีใจที่ได้คุยกันอีกนะ วันนี้มีเรื่องอะไรมาเล่าให้ฟังไหม?"`
        : `${npc.firstNameTH}: "สวัสดี ช่วงนี้ชีวิตเป็นอย่างไรบ้าง?"`;
  }

  return {
    npcId,
    npcNameTH: `${npc.firstNameTH} ${npc.lastNameTH}`,
    topic,
    lineTH,
    suggestedChoices: [
      { id: 'warm_reply', labelTH: 'พูดคุยอย่างเป็นกันเอง', closenessDelta: 4, trustDelta: 2 },
      { id: 'polite_reply', labelTH: 'ตอบรับอย่างสุภาพ', closenessDelta: 1, trustDelta: 1 },
    ],
  };
}

/**
 * Zero-authority AI dialogue (Sec 77 L706):
 * Free-text chat NEVER directly mutates cash, assets, or relationships.
 * Any deal/transfer MUST be returned as an explicit `EventChoice` requiring UI confirmation.
 */
export function buildZeroAuthorityAiDialogueResult(
  state: GameState,
  npcId: string,
  replyTextTH: string,
  proposedChoice: EventChoice | null = null,
): ZeroAuthorityAiDialogueResult {
  const npc = state.people[npcId];
  if (!npc || !npc.isAlive) {
    return {
      ok: false,
      npcId,
      replyTextTH: '',
      requiresExplicitChoiceConfirmation: true,
      proposedChoice: null,
      blockedReasonTH: 'ไม่สามารถสนทนากับบุคคลที่เสียชีวิตแล้วได้',
    };
  }

  return {
    ok: true,
    npcId,
    replyTextTH: replyTextTH.trim().slice(0, 600),
    requiresExplicitChoiceConfirmation: true,
    proposedChoice,
  };
}
