import {
  type EventInstance,
  EventInstanceSchema,
  type EventTemplate,
  EventTemplateSchema,
  type GameState,
  type LifeStage,
} from '../domain/index.ts';
import { getLocationById } from '../data/locations/index.ts';
import { SeededRNGEngine } from '../rng/index.ts';

export const BASELINE_APPROVED_TEMPLATES: readonly EventTemplate[] = [
  EventTemplateSchema.parse({
    id: 'tpl_base_school_science_fair',
    version: 1,
    status: 'approved',
    ownerId: 'system',
    titleTH: 'การแข่งขันโครงงานวิทยาศาสตร์ระดับโรงเรียน',
    narrativeTH: 'อาจารย์ชวนคุณเข้าร่วมทีมทำโครงงานวิทยาศาสตร์ประจำปี ซึ่งอาจช่วยพัฒนาทักษะและผลงานทางวิชาการ',
    category: 'education',
    semanticGroupId: 'edu_competition',
    rarity: 'common',
    tone: 'positive',
    allowedLifeStages: ['child', 'teen'],
    minAge: 9,
    requiresFantasyMode: false,
    requiresOutdoorMode: false,
    cooldownYears: 3,
    oncePerLife: false,
    baseWeight: 12,
    choices: [
      {
        id: 'join_full_effort',
        labelTH: 'เข้าร่วมและทุ่มเทเตรียมโครงงาน',
        isDisabled: false,
        timePointsCost: 1,
        outcomes: [
          {
            id: 'science_win',
            tier: 'success',
            weight: 70,
            narrativeTH: 'โครงงานของคุณได้รับคำชมและรางวัลชมเชย',
            effects: [
              { domain: 'stat', op: 'add_stat', targetId: 'smarts', amount: 4 },
              { domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 5 },
            ],
          },
          {
            id: 'science_tired',
            tier: 'partial_success',
            weight: 30,
            narrativeTH: 'แม้ไม่ได้รางวัลแต่ได้ประสบการณ์ทำงานเป็นทีม',
            effects: [
              { domain: 'stat', op: 'add_stat', targetId: 'smarts', amount: 2 },
              { domain: 'stat', op: 'add_stat', targetId: 'stress', amount: 4 },
            ],
          },
        ],
      },
      {
        id: 'decline_politely',
        labelTH: 'ขอผ่านเพื่อโฟกัสกับการเรียนตามปกติ',
        isDisabled: false,
        timePointsCost: 0,
        outcomes: [
          {
            id: 'declined',
            tier: 'success',
            weight: 100,
            narrativeTH: 'คุณมีเวลาพักผ่อนและทบทวนบทเรียนมากขึ้น',
            effects: [{ domain: 'stat', op: 'add_stat', targetId: 'stress', amount: -3 }],
          },
        ],
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'tpl_base_community_merit',
    version: 1,
    status: 'approved',
    ownerId: 'system',
    titleTH: 'งานบุญประจำปีของชุมชน',
    narrativeTH: 'เพื่อนบ้านชวนคุณร่วมทำบุญและช่วยเหลือจัดงานประเพณีในท้องถิ่น',
    category: 'community',
    semanticGroupId: 'community_festival',
    rarity: 'common',
    tone: 'neutral_mixed',
    allowedLifeStages: ['child', 'teen', 'adult', 'senior'],
    minAge: 6,
    requiresFantasyMode: false,
    requiresOutdoorMode: false,
    cooldownYears: 3,
    oncePerLife: false,
    baseWeight: 10,
    choices: [
      {
        id: 'donate_and_help',
        labelTH: 'ร่วมสมทบทุน 500 บาทและช่วยงาน',
        isDisabled: false,
        minCashTHB: 500,
        timePointsCost: 0,
        outcomes: [
          {
            id: 'merit_ok',
            tier: 'success',
            weight: 100,
            narrativeTH: 'คุณได้ร่วมทำบุญและสร้างความสัมพันธ์ที่ดีกับคนในชุมชน',
            effects: [
              { domain: 'finance', op: 'deduct_cash', amount: 500 },
              { domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 6 },
              { domain: 'stat', op: 'add_stat', targetId: 'conduct', amount: 3 },
            ],
          },
        ],
      },
      {
        id: 'help_labor_only',
        labelTH: 'ช่วยแรงจัดสถานที่โดยไม่เสียค่าใช้จ่าย',
        isDisabled: false,
        timePointsCost: 0,
        outcomes: [
          {
            id: 'labor_ok',
            tier: 'success',
            weight: 100,
            narrativeTH: 'ทุกคนขอบคุณในน้ำใจของคุณ',
            effects: [{ domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 4 }],
          },
        ],
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'tpl_base_unplanned_expense',
    version: 1,
    status: 'approved',
    ownerId: 'system',
    titleTH: 'ค่าซ่อมบำรุงกะทันหัน',
    narrativeTH: 'ของใช้จำเป็นในชีวิตประจำวันเกิดชำรุดและต้องรีบซ่อมแซม',
    category: 'finance',
    semanticGroupId: 'unexpected_repair',
    rarity: 'uncommon',
    tone: 'negative',
    allowedLifeStages: ['adult', 'senior'],
    requiresFantasyMode: false,
    requiresOutdoorMode: false,
    cooldownYears: 3,
    oncePerLife: false,
    baseWeight: 8,
    choices: [
      {
        id: 'pay_repair',
        labelTH: 'จ่ายค่าซ่อมแซมให้เรียบร้อย (1,500 บาท)',
        isDisabled: false,
        minCashTHB: 1500,
        timePointsCost: 0,
        outcomes: [
          {
            id: 'paid_repair',
            tier: 'success',
            weight: 100,
            narrativeTH: 'ซ่อมแซมเรียบร้อยและกลับมาใช้งานได้ตามปกติ',
            effects: [{ domain: 'finance', op: 'deduct_cash', amount: 1500 }],
          },
        ],
      },
      {
        id: 'diy_fix',
        labelTH: 'ลองซ่อมด้วยตัวเองแบบประหยัด',
        isDisabled: false,
        timePointsCost: 0,
        outcomes: [
          {
            id: 'diy_ok',
            tier: 'partial_success',
            weight: 65,
            narrativeTH: 'ซ่อมพอใช้ได้ชั่วคราว แต่เหนื่อยพอสมควร',
            effects: [
              { domain: 'stat', op: 'add_stat', targetId: 'stress', amount: 5 },
              { domain: 'stat', op: 'add_stat', targetId: 'smarts', amount: 1 },
            ],
          },
          {
            id: 'diy_fail',
            tier: 'failure',
            weight: 35,
            narrativeTH: 'ซ่อมไม่สำเร็จและทำให้อารมณ์เสียเล็กน้อย',
            effects: [{ domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: -5 }],
          },
        ],
      },
    ],
  }),
  EventTemplateSchema.parse({
    id: 'tpl_base_lucky_bonus',
    version: 1,
    status: 'approved',
    ownerId: 'system',
    titleTH: 'โอกาสพิเศษสร้างรายได้เสริม',
    narrativeTH: 'มีคนรู้จักติดต่อให้คุณช่วยงานเฉพาะกิจระยะสั้นที่ให้ค่าตอบแทนดี',
    category: 'career',
    semanticGroupId: 'side_gig_offer',
    rarity: 'rare',
    tone: 'positive',
    allowedLifeStages: ['teen', 'adult', 'senior'],
    requiresFantasyMode: false,
    requiresOutdoorMode: false,
    cooldownYears: 10,
    oncePerLife: false,
    baseWeight: 6,
    choices: [
      {
        id: 'accept_gig',
        labelTH: 'รับงานพิเศษและตั้งใจทำให้ดีที่สุด',
        isDisabled: false,
        timePointsCost: 1,
        outcomes: [
          {
            id: 'gig_success',
            tier: 'success',
            weight: 85,
            narrativeTH: 'งานเสร็จลุล่วงและได้รับค่าตอบแทน 4,000 บาท',
            effects: [
              { domain: 'finance', op: 'add_cash', amount: 4000 },
              { domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 6 },
            ],
          },
          {
            id: 'gig_partial',
            tier: 'partial_success',
            weight: 15,
            narrativeTH: 'งานหนักกว่าที่คิดแต่ก็ยังได้ค่าตอบแทน 2,000 บาท',
            effects: [
              { domain: 'finance', op: 'add_cash', amount: 2000 },
              { domain: 'stat', op: 'add_stat', targetId: 'stress', amount: 6 },
            ],
          },
        ],
      },
      {
        id: 'skip_gig',
        labelTH: 'ปฏิเสธเพื่อรักษาเวลาพักผ่อน',
        isDisabled: false,
        timePointsCost: 0,
        outcomes: [
          {
            id: 'rested',
            tier: 'success',
            weight: 100,
            narrativeTH: 'คุณได้พักผ่อนอย่างเต็มที่',
            effects: [{ domain: 'stat', op: 'add_stat', targetId: 'energy', amount: 8 }],
          },
        ],
      },
    ],
  }),
];

export type FallbackTier = 'approved_catalog' | 'procedural_fallback' | 'static_fallback' | 'ambient';

export class FallbackEngine {
  public static templateToInstance(
    state: GameState,
    tpl: EventTemplate,
    source: EventInstance['source'],
    instanceId: string,
    rngRecordIds: string[] = [],
  ): EventInstance {
    const prot = state.people[state.protagonistId];
    const choices = tpl.choices.map((c) => {
      const cashShort = c.minCashTHB !== undefined && state.finance.cashTHB < c.minCashTHB;
      const tpShort = c.timePointsCost > state.meta.remainingTimePoints;
      if (cashShort && !c.isDisabled) {
        return {
          ...c,
          isDisabled: true,
          disabledReasonTH: `เงินสดไม่พอ (ต้องการ ${c.minCashTHB!.toLocaleString()} บาท)`,
        };
      }
      if (tpShort && !c.isDisabled) {
        return {
          ...c,
          isDisabled: true,
          disabledReasonTH: 'เวลาว่างในปีนี้ไม่เพียงพอ',
        };
      }
      return c;
    });

    return EventInstanceSchema.parse({
      id: instanceId,
      version: 1,
      status: 'proposed',
      startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      endDate: null,
      ownerId: prot?.id ?? state.protagonistId,
      templateId: tpl.id,
      source,
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      titleTH: tpl.titleTH,
      narrativeTH: tpl.narrativeTH,
      rarity: tpl.rarity,
      choices,
      rngRecordIds,
    });
  }

  /**
   * Tier 2: Procedural Fallback (Contextual Procedural Generator)
   * Composes a deterministic event from real GameState entities (location, NPC, stats).
   */
  public static generateProceduralEvent(
    state: GameState,
    rng: SeededRNGEngine,
    slotIndex: number,
  ): EventInstance {
    const prot = state.people[state.protagonistId]!;
    const loc = getLocationById(prot.residencyLocationId);
    const provinceName = loc?.provinceOrStateNameTH ?? 'กรุงเทพมหานคร';
    const livingNpc = Object.values(state.people).find(
      (p) => !p.isPlayer && p.isAlive && p.simulationTier === 'inner_circle',
    );

    const roll = rng.nextInt('event', state.meta.calendarYearCE, `proc_tpl_${slotIndex}`, 0, 2);
    const instanceId = `ev_proc_${state.meta.calendarYearCE}_${slotIndex}`;

    if (prot.age <= 2) {
      return EventInstanceSchema.parse({
        id: instanceId,
        version: 1,
        status: 'proposed',
        startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        endDate: null,
        ownerId: prot.id,
        templateId: 'proc_infant_day',
        source: 'procedural_fallback',
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        titleTH: `วันอบอุ่นของวัยทารกใน${provinceName}`,
        narrativeTH: `ครอบครัวดูแลและเล่นกับคุณอย่างใกล้ชิดที่บ้านใน${provinceName}`,
        rarity: 'common',
        choices: [
          {
            id: 'play_toys',
            labelTH: 'เล่นของเล่นและส่งเสียงหัวเราะ',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'infant_ok',
                tier: 'success',
                weight: 100,
                narrativeTH: 'คุณยิ้มกว้างและมีพัฒนาการที่สดใส',
                effects: [{ domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 4 }],
              },
            ],
          },
          {
            id: 'nap_calm',
            labelTH: 'นอนหลับพักผ่อนสบายๆ',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'infant_nap',
                tier: 'success',
                weight: 100,
                narrativeTH: 'คุณหลับเต็มอิ่มและร่างกายแข็งแรงขึ้น',
                effects: [{ domain: 'stat', op: 'add_stat', targetId: 'health', amount: 3 }],
              },
            ],
          },
        ],
        rngRecordIds: [],
      });
    }

    if (prot.age <= 5) {
      return EventInstanceSchema.parse({
        id: instanceId,
        version: 1,
        status: 'proposed',
        startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        endDate: null,
        ownerId: prot.id,
        templateId: 'proc_preschool_day',
        source: 'procedural_fallback',
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        titleTH: `วันสนุกของวัยอนุบาลใน${provinceName}`,
        narrativeTH: `วันนี้บรรยากาศใน${provinceName} สดใส คุณมีเวลาเล่นสนุกและเรียนรู้สิ่งรอบตัว`,
        rarity: 'common',
        choices: [
          {
            id: 'draw_blocks',
            labelTH: 'ระบายสีและเล่นต่อบล็อกไม้',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'toddler_learn',
                tier: 'success',
                weight: 100,
                narrativeTH: 'คุณสนุกกับจินตนาการและเรียนรู้ได้ไวขึ้น',
                effects: [
                  { domain: 'stat', op: 'add_stat', targetId: 'smarts', amount: 2 },
                  { domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 3 },
                ],
              },
            ],
          },
          {
            id: 'play_family',
            labelTH: 'วิ่งเล่นหน้าบ้านกับครอบครัว',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'toddler_play',
                tier: 'success',
                weight: 100,
                narrativeTH: 'คุณหัวเราะร่าเริงและแข็งแรงขึ้น',
                effects: [{ domain: 'stat', op: 'add_stat', targetId: 'health', amount: 3 }],
              },
            ],
          },
        ],
        rngRecordIds: [],
      });
    }

    if (roll === 0 && livingNpc && prot.age >= 12) {
      return EventInstanceSchema.parse({
        id: instanceId,
        version: 1,
        status: 'proposed',
        startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        endDate: null,
        ownerId: prot.id,
        templateId: 'proc_npc_catchup',
        source: 'procedural_fallback',
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        titleTH: `ใช้เวลาร่วมกับ ${livingNpc.firstNameTH}`,
        narrativeTH: `${livingNpc.firstNameTH} ชวนคุณออกมาพูดคุยแลกเปลี่ยนเรื่องราวชีวิตใน${provinceName}`,
        rarity: 'common',
        choices: [
          {
            id: 'chat_warmly',
            labelTH: 'พูดคุยและรับฟังอย่างตั้งใจ',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'warm_ok',
                tier: 'success',
                weight: 100,
                narrativeTH: `ความสัมพันธ์กับ ${livingNpc.firstNameTH} แน่นแฟ้นขึ้น`,
                effects: [
                  { domain: 'relationship', op: 'adjust_closeness', targetId: livingNpc.id, amount: 5 },
                  { domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 4 },
                ],
              },
            ],
          },
          {
            id: 'short_greeting',
            labelTH: 'ทักทายสั้นๆ แล้วแยกย้ายไปทำธุระ',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'short_ok',
                tier: 'success',
                weight: 100,
                narrativeTH: 'คุณยังคงรักษาความสัมพันธ์ไว้ได้ตามปกติ',
                effects: [{ domain: 'relationship', op: 'set_last_contact', targetId: livingNpc.id, amount: 0 }],
              },
            ],
          },
        ],
        rngRecordIds: [],
      });
    }

    return EventInstanceSchema.parse({
      id: instanceId,
      version: 1,
      status: 'proposed',
      startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      endDate: null,
      ownerId: prot.id,
      templateId: 'proc_local_routine',
      source: 'procedural_fallback',
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      titleTH: `เรื่องราวประจำวันใน${provinceName}`,
      narrativeTH: `บรรยากาศใน${provinceName} ช่วงนี้คึกคักเป็นพิเศษ คุณเลือกใช้เวลาว่างเพื่อพัฒนาตัวเองหรือพักผ่อน`,
      rarity: 'common',
      choices: [
        {
          id: 'read_and_learn',
          labelTH: 'อ่านหนังสือและฝึกทักษะเพิ่มเติม',
          isDisabled: false,
          timePointsCost: 0,
          outcomes: [
            {
              id: 'learn_ok',
              tier: 'success',
              weight: 100,
              narrativeTH: 'คุณได้ความรู้ใหม่ๆ เพิ่มขึ้น',
              effects: [{ domain: 'stat', op: 'add_stat', targetId: 'smarts', amount: 2 }],
            },
          ],
        },
        {
          id: 'exercise_relax',
          labelTH: 'ออกกำลังกายเบาๆ และพักผ่อน',
          isDisabled: false,
          timePointsCost: 0,
          outcomes: [
            {
              id: 'relax_ok',
              tier: 'success',
              weight: 100,
              narrativeTH: 'ร่างกายสดชื่นและคลายความเครียด',
              effects: [
                { domain: 'stat', op: 'add_stat', targetId: 'health', amount: 2 },
                { domain: 'stat', op: 'add_stat', targetId: 'stress', amount: -4 },
              ],
            },
          ],
        },
      ],
      rngRecordIds: [],
    });
  }

  /**
   * Tier 3: Static Safe Fallback (Guaranteed eligible for any lifeStage)
   */
  public static generateStaticFallbackEvent(state: GameState, suffix = '0'): EventInstance {
    const prot = state.people[state.protagonistId];
    const stage: LifeStage = prot?.lifeStage ?? 'adult';
    return EventInstanceSchema.parse({
      id: `ev_static_${state.meta.calendarYearCE}_${suffix}`,
      version: 1,
      status: 'proposed',
      startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      endDate: null,
      ownerId: prot?.id ?? state.protagonistId,
      templateId: `static_safe_${stage}`,
      source: 'static_fallback',
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      titleTH: 'ทบทวนเป้าหมายชีวิตประจำปี',
      narrativeTH: 'ปีนี้ผ่านไปอีกหนึ่งก้าว คุณใช้เวลาทบทวนสิ่งที่ผ่านมาและวางแผนสำหรับปีถัดไป',
      rarity: 'common',
      choices: [
        {
          id: 'reflect_positive',
          labelTH: 'ตั้งเป้าหมายใหม่ด้วยความมุ่งมั่น',
          isDisabled: false,
          timePointsCost: 0,
          outcomes: [
            {
              id: 'reflect_ok',
              tier: 'success',
              weight: 100,
              narrativeTH: 'คุณรู้สึกมีกำลังใจในการเดินหน้าต่อ',
              effects: [{ domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 2 }],
            },
          ],
        },
      ],
      rngRecordIds: [],
    });
  }

  /**
   * Tier 4: Ambient (0 choices, 0 hidden effects)
   */
  public static generateAmbientEvent(state: GameState, suffix = '0'): EventInstance {
    const prot = state.people[state.protagonistId];
    return EventInstanceSchema.parse({
      id: `ev_ambient_${state.meta.calendarYearCE}_${suffix}`,
      version: 1,
      status: 'proposed',
      startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      endDate: null,
      ownerId: prot?.id ?? state.protagonistId,
      templateId: 'ambient_year_note',
      source: 'ambient',
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      titleTH: 'บันทึกบรรยากาศประจำปี',
      narrativeTH: 'ฤดูกาลผันผ่านไปอย่างสงบเรียบร้อยในชีวิตประจำวันของคุณ',
      rarity: 'common',
      choices: [],
      rngRecordIds: [],
    });
  }
}
