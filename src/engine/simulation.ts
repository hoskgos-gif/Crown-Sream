import {
  BUILDINGS,
  EVENT_DEFINITIONS,
  GOODS,
  getStateDepositCap,
  LAWS,
  TECH_TREE,
} from '../data/world1836';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';
import {
  INITIAL_NATION_MODIFIERS,
  REFORMED_MODIFIERS,
  sumModifierEffects,
} from '../data/modifiersAndAchievements';
import {
  CONSUMPTION_TAX_GOODS,
  DECREE_DEFS,
  DEFAULT_INSTITUTIONS,
  getDifficultyProfile,
  IG_STANCE_AUTHORITY_COST,
  INSTITUTION_DEFS,
  TARIFF_STANCE_DEFS,
} from '../data/victoriaSystems';
import {
  ActiveBattle,
  BuildingTypeId,
  CommanderProfile,
  DecreeId,
  DiplomaticPlay,
  FrontOrder,
  GameState,
  GoodId,
  InstitutionId,
  InterestGroupId,
  Language,
  LawCategoryId,
  LawId,
  LegitimacyTier,
  NationData,
  PoliticalMovement,
  PopDistribution,
  PopProfession,
  StateData,
  TariffStance,
  TaxLevel,
} from '../types/game';

export const MOBILIZATION_DEFS: Array<{
  id: string;
  ar: string;
  en: string;
  es: string;
  zh: string;
  weeklyCostPerBat: number;
  offenseBonus: number;
  defenseBonus: number;
  moraleBonus: number;
  supplyBonus: number;
}> = [
  {
    id: 'extra_supplies',
    ar: 'تموين إضافي',
    en: 'Extra Supplies',
    es: 'Suministros Extra',
    zh: '额外补给',
    weeklyCostPerBat: 18,
    offenseBonus: 3,
    defenseBonus: 3,
    moraleBonus: 8,
    supplyBonus: 10,
  },
  {
    id: 'forced_march',
    ar: 'مسير قسري',
    en: 'Forced March',
    es: 'Marcha Forzada',
    zh: '强行军',
    weeklyCostPerBat: 10,
    offenseBonus: 5,
    defenseBonus: -1,
    moraleBonus: -4,
    supplyBonus: 0,
  },
  {
    id: 'field_hospitals',
    ar: 'مستشفيات ميدانية',
    en: 'Field Hospitals',
    es: 'Hospitales de Campaña',
    zh: '野战医院',
    weeklyCostPerBat: 16,
    offenseBonus: 1,
    defenseBonus: 4,
    moraleBonus: 10,
    supplyBonus: 4,
  },
  {
    id: 'rail_transport',
    ar: 'نقل بالسكك الحديدية',
    en: 'Rail Transport',
    es: 'Transporte Ferroviario',
    zh: '铁路运输',
    weeklyCostPerBat: 22,
    offenseBonus: 4,
    defenseBonus: 2,
    moraleBonus: 4,
    supplyBonus: 14,
  },
];

const NATION_ADMIRALS: Record<string, Array<{ ar: string; en: string }>> = {
  egy: [{ ar: 'محمود باشا', en: 'Mahmud Pasha' }, { ar: 'حسن الإسكندراني', en: 'Hassan al-Iskandarani' }],
  gbr: [{ ar: 'إدوارد كودرينغتون', en: 'Edward Codrington' }, { ar: 'تشارلز نابيير', en: 'Charles Napier' }],
  usa: [{ ar: 'ماثيو بيري', en: 'Matthew Perry' }, { ar: 'ديفيد فاراغوت', en: 'David Farragut' }],
  fra: [{ ar: 'ألبيان روسّان', en: 'Albin Roussin' }, { ar: 'شارل بودان', en: 'Charles Baudin' }],
  pru: [{ ar: 'أدالبرت من بروسيا', en: 'Prince Adalbert' }, { ar: 'إدوارد فون جاخمان', en: 'Eduard von Jachmann' }],
  tur: [{ ar: 'أحمد فوزي باشا', en: 'Ahmed Fevzi Pasha' }, { ar: 'أدولفوس سليد', en: 'Adolphus Slade' }],
  aus: [{ ar: 'فيلهلم فون تيغيتهوف', en: 'Wilhelm von Tegetthoff' }, { ar: 'هانز بيرش', en: 'Hans Birch Dahlerup' }],
  rus: [{ ar: 'ميخائيل لازاريف', en: 'Mikhail Lazarev' }, { ar: 'بافيل ناخيموف', en: 'Pavel Nakhimov' }],
  jap: [{ ar: 'إينوموتو تاكيأكي', en: 'Enomoto Takeaki' }, { ar: 'توغو هيهاتشيرو', en: 'Tōgō Heihachirō' }],
};

function createDefaultCommanders(nationId: string): CommanderProfile[] {
  const gen = (NATION_GENERALS[nationId] || [{ ar: 'المارشال القائد', en: 'Field Marshal' }])[0];
  const adm = (NATION_ADMIRALS[nationId] || [{ ar: 'أمير البحر', en: 'Grand Admiral' }])[0];
  return [
    {
      id: `cmd_gen_${nationId}_0`,
      nameAr: gen.ar,
      nameEn: gen.en,
      role: 'general',
      traitAr: 'خبير هجوم',
      traitEn: 'Offensive Planner',
      bonusPct: 8,
    },
    {
      id: `cmd_adm_${nationId}_0`,
      nameAr: adm.ar,
      nameEn: adm.en,
      role: 'admiral',
      traitAr: 'حصار بحري',
      traitEn: 'Blockade Specialist',
      bonusPct: 10,
    },
  ];
}

export function computeWeeklyInnovation(nation: NationData, ownedStates: StateData[]): number {
  const inst = { ...DEFAULT_INSTITUTIONS, ...(nation.institutions || {}) };
  const uniInnovation = ownedStates.reduce((acc, st) => {
    const uni = st.buildings.find((b) => b.typeId === 'university');
    if (!uni) return acc;
    const pm = BUILDINGS.university.methods[uni.activeMethodIndex] || BUILDINGS.university.methods[0];
    return acc + (pm.innovationBonus || 15) * uni.level;
  }, 0);
  return Math.max(12, Math.round(18 + uniInnovation * (0.6 + nation.literacy / 100) + (inst.education - 1) * 6));
}

const NATION_GENERALS: Record<string, Array<{ ar: string; en: string }>> = {
  egy: [
    { ar: 'إبراهيم باشا', en: 'Ibrahim Pasha' },
    { ar: 'سليمان باشا الفرنساوي', en: 'Soliman Pasha' },
    { ar: 'أحمد عرابي', en: 'Ahmed Orabi' },
  ],
  gbr: [
    { ar: 'هيو غوف', en: 'Hugh Gough' },
    { ar: 'دوق ويلينغتون', en: 'Arthur Wellesley' },
    { ar: 'تشارلز نابيير', en: 'Charles Napier' },
  ],
  usa: [
    { ar: 'هوراس ستافورد', en: 'Horace Stafford' },
    { ar: 'وينفيلد سكوت', en: 'Winfield Scott' },
    { ar: 'زاكاري تايلور', en: 'Zachary Taylor' },
  ],
  fra: [
    { ar: 'فرانسوا كانروبرت', en: 'François Canrobert' },
    { ar: 'توماس بوجو', en: 'Thomas Bugeaud' },
    { ar: 'باتريس دي ماكماهون', en: 'Patrice de MacMahon' },
  ],
  pru: [
    { ar: 'هيلموت فون مولتكه', en: 'Helmuth von Moltke' },
    { ar: 'كارل فون رانغيل', en: 'Friedrich von Wrangel' },
    { ar: 'الأمير فريدريك تشارلز', en: 'Prince Friedrich Karl' },
  ],
  tur: [
    { ar: 'عمر باشا لطفي', en: 'Omar Pasha' },
    { ar: 'محمد نامق باشا', en: 'Mehmed Namık Pasha' },
    { ar: 'عثمان باشا الغازي', en: 'Osman Nuri Pasha' },
  ],
  aus: [
    { ar: 'جوزيف راديتزكي', en: 'Joseph Radetzky' },
    { ar: 'لودفيغ فون بينيديك', en: 'Ludwig von Benedek' },
    { ar: 'ألفريد فون فينديشغراتز', en: 'Alfred Windisch-Grätz' },
  ],
  rus: [
    { ar: 'إيفان باسكيفيتش', en: 'Ivan Paskevich' },
    { ar: 'ميخائيل غورتشاكوف', en: 'Mikhail Gorchakov' },
    { ar: 'ميخائيل سكوبيليف', en: 'Mikhail Skobelev' },
  ],
  jap: [
    { ar: 'سايغو تاكاموري', en: 'Saigō Takamori' },
    { ar: 'ياماغاتا أريتومو', en: 'Yamagata Aritomo' },
    { ar: 'أومورا ماسوجيرو', en: 'Ōmura Masujirō' },
  ],
};

function pickGeneral(nationId: string, seed: number) {
  const list = NATION_GENERALS[nationId] || [{ ar: 'المارشال القائد', en: 'Field Marshal' }];
  return list[Math.abs(seed) % list.length];
}

function getTerrainInfo(stateId: string): {
  kind: ActiveBattle['terrainKind'];
  ar: string;
  en: string;
  defBonus: number;
} {
  if (['lower_egypt', 'upper_egypt', 'levant_syria', 'iraq'].includes(stateId)) {
    return { kind: 'desert', ar: 'صحراء مفتوحة', en: 'Desert Dunes', defBonus: 4 };
  }
  if (['scotland', 'rhone_south', 'silesia', 'bohemia', 'anatolia', 'kansai_kyoto', 'kyushu'].includes(stateId)) {
    return { kind: 'mountains', ar: 'مرتفعات وجبال', en: 'Mountain Pass', defBonus: 11 };
  }
  if (['austria_proper', 'pennsylvania'].includes(stateId)) {
    return { kind: 'hills', ar: 'تلال حصينة', en: 'Fortified Hills', defBonus: 7 };
  }
  if (['home_counties', 'rumelia_istanbul', 'ile_de_france', 'new_york', 'kanto_edo'].includes(stateId)) {
    return { kind: 'urban', ar: 'ضواحي حضرية', en: 'Urban Outskirts', defBonus: 9 };
  }
  if (['lancashire', 'normandy_north', 'ingria_petersburg'].includes(stateId)) {
    return { kind: 'coastal', ar: 'ساحل وموانئ', en: 'Coastal Flats', defBonus: 5 };
  }
  return { kind: 'plains', ar: 'سهول مفتوحة', en: 'Plains', defBonus: 2 };
}

export function createBattleForPlay(
  play: DiplomaticPlay,
  nations: Record<string, NationData>,
  states: Record<string, StateData>,
  currentWeek: number
): ActiveBattle {
  const attackerId = play.initiatorId;
  const defenderId = play.targetId;
  const attacker = nations[attackerId];
  const defender = nations[defenderId];
  const targetState =
    (play.targetStateId && states[play.targetStateId]) ||
    Object.values(states).find((s) => s.ownerId === defenderId) ||
    Object.values(states)[0];

  const terrain = getTerrainInfo(targetState?.id || 'plains');
  const attGen = pickGeneral(attackerId, currentWeek + attackerId.charCodeAt(0));
  const defGen = pickGeneral(defenderId, currentWeek + defenderId.charCodeAt(1));

  const attBats = Math.max(8, Math.min(48, Math.round((attacker?.battalions || 18) * 0.65)));
  const defBats = Math.max(8, Math.min(48, Math.round((defender?.battalions || 16) * 0.65)));
  const attOrder = play.frontOrderInitiator || 'advance';
  const defOrder = play.frontOrderTarget || 'defend';

  const attTechBonus =
    (attacker?.unlockedTechs.includes('general_staff') ? 8 : 0) +
    (attacker?.unlockedTechs.includes('rifling') ? 6 : 0) +
    (attacker?.unlockedTechs.includes('percussion_cap') ? 4 : 0) +
    (attacker?.unlockedTechs.includes('repeating_rifles') ? 10 : 0);
  const defTechBonus =
    (defender?.unlockedTechs.includes('general_staff') ? 6 : 0) +
    (defender?.unlockedTechs.includes('rifling') ? 5 : 0) +
    (defender?.unlockedTechs.includes('percussion_cap') ? 4 : 0) +
    (defender?.unlockedTechs.includes('repeating_rifles') ? 10 : 0);
  const attOff = Math.max(
    18,
    Math.round(
      22 +
        (attacker?.armyPower || 90) * 0.14 +
        attTechBonus +
        (attOrder === 'advance' ? 6 : attOrder === 'defend' ? -3 : 0) +
        (play.mobilizedInitiator ? 4 : -5)
    )
  );
  const defDef = Math.max(
    20,
    Math.round(
      24 +
        (defender?.armyPower || 85) * 0.14 +
        defTechBonus +
        terrain.defBonus +
        (defOrder === 'defend' ? 7 : defOrder === 'advance' ? -4 : 0) +
        (play.mobilizedTarget ? 4 : -5)
    )
  );

  const makeUnits = (total: number) => {
    const artillery = Math.max(1, Math.round(total * 0.2));
    const cavalry = Math.max(1, Math.round(total * 0.15));
    const infantry = Math.max(1, total - artillery - cavalry);
    return { infantry, artillery, cavalry };
  };

  const modifiersAr = [
    `التضاريس: ${terrain.ar} (+${terrain.defBonus} للدفاع)`,
    play.mobilizedInitiator ? 'تعبئة كاملة للمهاجم (+4)' : 'المهاجم غير معبأ (-5)',
    attOrder === 'advance' ? 'أمر هجوم وتقدم (+6 هجوم)' : 'أمر حذر وثبات',
  ];
  const modifiersEn = [
    `Terrain: ${terrain.en} (+${terrain.defBonus} Defense)`,
    play.mobilizedInitiator ? 'Attacker Fully Mobilized (+4)' : 'Attacker Unmobilized (-5)',
    attOrder === 'advance' ? 'Advance Order (+6 Offense)' : 'Cautious Front Stance',
  ];

  return {
    id: `bat_${currentWeek}_${play.id}`,
    stateId: targetState?.id || 'lower_egypt',
    stateNameAr: targetState?.nameAr || 'الجبهة الأمامية',
    stateNameEn: targetState?.nameEn || 'Frontline',
    frontNameAr: `جبهة ${targetState?.nameAr || 'الحدود'}`,
    frontNameEn: `${targetState?.nameEn || 'Border'} Front`,
    terrainAr: terrain.ar,
    terrainEn: terrain.en,
    terrainKind: terrain.kind,
    startedWeek: currentWeek,
    attackerId,
    defenderId,
    attackerGeneralAr: attGen.ar,
    attackerGeneralEn: attGen.en,
    defenderGeneralAr: defGen.ar,
    defenderGeneralEn: defGen.en,
    attackerOffense: attOff,
    defenderDefense: defDef,
    attackerPips: Math.max(1, Math.min(3, Math.round((attOff - 22) / 14))),
    defenderPips: Math.max(1, Math.min(3, Math.round((defDef - 24) / 14))),
    attackerStart: attBats,
    defenderStart: defBats,
    attackerCurrent: attBats,
    defenderCurrent: defBats,
    attackerDead: Math.round(attBats * 4.5 + Math.random() * 45),
    attackerWounded: Math.round(attBats * 11 + Math.random() * 80),
    defenderDead: Math.round(defBats * 4.2 + Math.random() * 45),
    defenderWounded: Math.round(defBats * 10 + Math.random() * 75),
    attackerUnits: makeUnits(attBats),
    defenderUnits: makeUnits(defBats),
    attackerMorale: 100,
    defenderMorale: 100,
    progress: 0,
    modifiersAr,
    modifiersEn,
    log: [
      {
        id: `log_start_${currentWeek}`,
        week: currentWeek,
        textAr: `بدأت معركة ${targetState?.nameAr || 'الجبهة'} بين ${attGen.ar} و${defGen.ar}.`,
        textEn: `Battle in ${targetState?.nameEn || 'Frontline'} erupted between ${attGen.en} and ${defGen.en}.`,
        tone: 'neutral',
      },
    ],
  };
}

function stepBattleRound(
  battle: ActiveBattle,
  play: DiplomaticPlay,
  currentWeek: number
): 'ongoing' | 'attacker_win' | 'defender_win' {
  const attRoll = battle.attackerOffense * (0.78 + Math.random() * 0.44);
  const defRoll = battle.defenderDefense * (0.78 + Math.random() * 0.44);
  const ratio = (attRoll - defRoll) / Math.max(20, attRoll + defRoll);

  // Casualties per skirmish round
  const attLoss = Math.max(1, Math.round((1 + Math.random() * 2.2) * (ratio < 0 ? 1.55 : 0.8)));
  const defLoss = Math.max(1, Math.round((1 + Math.random() * 2.2) * (ratio > 0 ? 1.55 : 0.8)));

  battle.attackerCurrent = Math.max(0, battle.attackerCurrent - (Math.random() < 0.55 ? 1 : 0));
  battle.defenderCurrent = Math.max(0, battle.defenderCurrent - (Math.random() < 0.55 ? 1 : 0));
  battle.attackerDead += attLoss * 34;
  battle.attackerWounded += attLoss * 78;
  battle.defenderDead += defLoss * 32;
  battle.defenderWounded += defLoss * 74;

  // Update visible unit proportions
  const scaleUnits = (total: number) => ({
    infantry: Math.max(0, Math.round(total * 0.65)),
    artillery: Math.max(0, Math.round(total * 0.2)),
    cavalry: Math.max(0, total - Math.round(total * 0.65) - Math.round(total * 0.2)),
  });
  battle.attackerUnits = scaleUnits(battle.attackerCurrent);
  battle.defenderUnits = scaleUnits(battle.defenderCurrent);

  const swing = ratio * 42 + (Math.random() * 14 - 7);
  battle.progress = Math.max(-100, Math.min(100, battle.progress + swing));
  battle.attackerMorale = Math.max(8, Math.min(100, Math.round(battle.attackerMorale - (ratio < 0 ? 11 : 4))));
  battle.defenderMorale = Math.max(8, Math.min(100, Math.round(battle.defenderMorale - (ratio > 0 ? 11 : 4))));

  if (ratio > 0.06) {
    battle.log.unshift({
      id: `log_${currentWeek}_${Math.random()}`,
      week: currentWeek,
      textAr: `تقدّم قوات ${battle.attackerGeneralAr} بغطاء مدفعي وكسرت خط الدفاع!`,
      textEn: `${battle.attackerGeneralEn}'s artillery barrage broke the opposing trench line!`,
      tone: 'attacker',
    });
  } else if (ratio < -0.06) {
    battle.log.unshift({
      id: `log_${currentWeek}_${Math.random()}`,
      week: currentWeek,
      textAr: `صمدت دفاعات ${battle.defenderGeneralAr} وشنّت هجوماً مضاداً ناجحاً.`,
      textEn: `${battle.defenderGeneralEn} held the ridge and repulsed the vanguard.`,
      tone: 'defender',
    });
  } else {
    battle.log.unshift({
      id: `log_${currentWeek}_${Math.random()}`,
      week: currentWeek,
      textAr: `اشتباك متكافئ عنيف بين المشاة في ${battle.stateNameAr}.`,
      textEn: `Heavy stalemated musket exchange across ${battle.stateNameEn}.`,
      tone: 'neutral',
    });
  }
  battle.log = battle.log.slice(0, 12);

  if (battle.progress >= 95 || battle.defenderCurrent <= 1 || battle.defenderMorale <= 12) {
    play.battlesWonInitiator = (play.battlesWonInitiator || 0) + 1;
    play.frontProgress = Math.min(100, play.frontProgress + 28);
    play.targetWarSupport = Math.max(-100, play.targetWarSupport - 22);
    return 'attacker_win';
  }
  if (battle.progress <= -95 || battle.attackerCurrent <= 1 || battle.attackerMorale <= 12) {
    play.battlesWonTarget = (play.battlesWonTarget || 0) + 1;
    play.frontProgress = Math.max(-100, play.frontProgress - 28);
    play.initiatorWarSupport = Math.max(-100, play.initiatorWarSupport - 22);
    return 'defender_win';
  }
  return 'ongoing';
}

const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const MONTHS_ZH = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
];

const MONTH_DAYS_BASE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function formatGameDate(week: number, lang: Language, dayOffset = 0): string {
  const totalDays = Math.max(0, Math.floor(week) * 7 + Math.max(0, Math.floor(dayOffset)));
  let year = 1836;
  let remaining = totalDays;
  while (true) {
    const daysInYear = isLeapYear(year) ? 366 : 365;
    if (remaining < daysInYear) break;
    remaining -= daysInYear;
    year += 1;
  }
  let monthIdx = 0;
  while (monthIdx < 11) {
    const dim = monthIdx === 1 && isLeapYear(year) ? 29 : MONTH_DAYS_BASE[monthIdx];
    if (remaining < dim) break;
    remaining -= dim;
    monthIdx += 1;
  }
  const day = remaining + 1;
  if (lang === 'zh') {
    return `${year}年${MONTHS_ZH[monthIdx]}${day}日`;
  }
  const m =
    lang === 'ar'
      ? MONTHS_AR[monthIdx]
      : lang === 'es'
      ? MONTHS_ES[monthIdx]
      : MONTHS_EN[monthIdx];
  return `${day} ${m} ${year}`;
}

export function formatNumber(n: number, compact = false): string {
  if (compact) {
    if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return Math.round(n).toString();
  }
  return Math.round(n).toLocaleString('en-US');
}

export function formatMoney(amount: number, compact = false, showPlus = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const roundedZero = Math.abs(safe) < 0.5 ? 0 : safe;
  const sign = roundedZero < 0 ? '-' : showPlus && roundedZero > 0 ? '+' : '';
  return `\u2066${sign}£${formatNumber(Math.abs(roundedZero), compact)}\u2069`;
}

export interface CreditInfo {
  grade: 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'CCC';
  color: string;
  annualRatePct: number;
  weeklyRate: number;
  loanBalance: number;
  overdraft: number;
  totalDebt: number;
  remainingCredit: number;
  usedCreditPct: number;
  hasCentralBank: boolean;
}

export function computeCreditInfo(nation: NationData, netBalanceOverride?: number): CreditInfo {
  const loanBalance = Math.max(0, nation.loanBalance || 0);
  const overdraft = nation.treasury < 0 ? Math.abs(nation.treasury) : 0;
  const totalDebt = loanBalance + overdraft;
  const maxDebt = Math.max(1, nation.maxDebt || 300_000);
  const remainingCredit = Math.max(0, maxDebt - totalDebt);
  const usedCreditPct = Math.max(0, Math.min(100, (totalDebt / maxDebt) * 100));
  const net = netBalanceOverride ?? (nation.weeklyIncome - nation.weeklyExpenses);
  const hasCentralBank = nation.unlockedTechs.includes('central_banking');
  const diffProfile = getDifficultyProfile(nation.id);

  let grade: CreditInfo['grade'];
  let color: string;
  let baseApr: number;

  if (usedCreditPct >= 85) {
    grade = 'CCC';
    color = 'text-red-300 border-red-400/60 bg-red-950/70';
    baseApr = 14.0;
  } else if (usedCreditPct >= 65) {
    grade = 'BB';
    color = 'text-orange-300 border-orange-400/50 bg-orange-950/60';
    baseApr = 10.5;
  } else if (usedCreditPct >= 40) {
    grade = 'BBB';
    color = 'text-amber-300 border-amber-400/50 bg-amber-950/60';
    baseApr = 7.8;
  } else if (usedCreditPct >= 15) {
    grade = 'A';
    color = 'text-sky-300 border-sky-400/50 bg-sky-950/60';
    baseApr = 5.6;
  } else if (net >= 0) {
    grade = 'AAA';
    color = 'text-emerald-300 border-emerald-400/55 bg-emerald-950/60';
    baseApr = 3.2;
  } else {
    grade = 'AA';
    color = 'text-teal-300 border-teal-400/50 bg-teal-950/60';
    baseApr = 4.2;
  }

  // Gently adjust APR for sovereign risk profile and central bank discount while keeping grade coherent
  const riskAdj = Math.max(0.85, Math.min(1.22, 0.8 + diffProfile.interestMult * 0.2));
  const cbMult = hasCentralBank ? 0.68 : 1.0;
  const annualRatePct = Number(Math.max(2.0, Math.min(18.0, baseApr * riskAdj * cbMult)).toFixed(1));
  const weeklyRate = annualRatePct / 100 / 52;

  return {
    grade,
    color,
    annualRatePct,
    weeklyRate,
    loanBalance,
    overdraft,
    totalDebt,
    remainingCredit,
    usedCreditPct,
    hasCentralBank,
  };
}

export const IG_IDEOLOGIES: Record<
  InterestGroupId,
  { ar: string; en: string; es: string; zh: string; traitsEn: string; traitsAr: string }
> = {
  landowners: {
    ar: 'إقطاعي تقليدي',
    en: 'Traditionalist',
    es: 'Tradicionalista',
    zh: '传统主义',
    traitsEn: 'Paternalistic • Aristocratic',
    traitsAr: 'أبوي • أرستقراطي',
  },
  industrialists: {
    ar: 'ليبرالي اقتصادي',
    en: 'Laissez-Faire',
    es: 'Laissez-Faire',
    zh: '自由放任',
    traitsEn: 'Plutocratic • Individualist',
    traitsAr: 'تجاري • فرداني',
  },
  intelligentsia: {
    ar: 'إصلاحي ليبرالي',
    en: 'Reformist',
    es: 'Reformista',
    zh: '改革派',
    traitsEn: 'Liberal • Anti-Clerical',
    traitsAr: 'ليبرالي • علماني',
  },
  devout: {
    ar: 'أخلاقي محافظ',
    en: 'Moralist',
    es: 'Moralista',
    zh: '道德主义',
    traitsEn: 'Pious • Corporatist',
    traitsAr: 'تقي • محافظ',
  },
  armed_forces: {
    ar: 'عسكري توسعي',
    en: 'Jingoist',
    es: 'Belicista',
    zh: '军国主义',
    traitsEn: 'Loyalist • Authoritarian',
    traitsAr: 'ولائي • سلطوي',
  },
  rural_folk: {
    ar: 'زراعي شعبي',
    en: 'Agrarian',
    es: 'Agrario',
    zh: '重农派',
    traitsEn: 'Particularist • Isolationist',
    traitsAr: 'ريفي • انعزالي',
  },
  trade_unions: {
    ar: 'عمالي مساواتي',
    en: 'Labor Egalitarian',
    es: 'Igualitario Obrero',
    zh: '劳工平等',
    traitsEn: 'Proletarian • Populist',
    traitsAr: 'عمالي • شعبي',
  },
  petite_bourgeoisie: {
    ar: 'حمائي وطني',
    en: 'Reactionary',
    es: 'Reaccionario',
    zh: '保护主义',
    traitsEn: 'Protectionist • Patriotic',
    traitsAr: 'حمائي • وطني',
  },
};

export const IG_PROFESSION_LINKS: Record<
  InterestGroupId,
  Array<{ profession: PopProfession; weight: number }>
> = {
  landowners: [
    { profession: 'aristocrats', weight: 65 },
    { profession: 'farmers', weight: 1.1 },
  ],
  industrialists: [
    { profession: 'capitalists', weight: 60 },
    { profession: 'engineers', weight: 4.5 },
  ],
  intelligentsia: [
    { profession: 'bureaucrats', weight: 10 },
    { profession: 'engineers', weight: 4.0 },
    { profession: 'clerks', weight: 1.6 },
  ],
  devout: [
    { profession: 'clergymen', weight: 20 },
    { profession: 'peasants', weight: 0.018 },
  ],
  armed_forces: [
    { profession: 'soldiers', weight: 28 },
    { profession: 'aristocrats', weight: 4.0 },
  ],
  rural_folk: [
    { profession: 'farmers', weight: 1.8 },
    { profession: 'peasants', weight: 0.045 },
  ],
  trade_unions: [
    { profession: 'laborers', weight: 1.1 },
    { profession: 'machinists', weight: 3.4 },
  ],
  petite_bourgeoisie: [
    { profession: 'shopkeepers', weight: 6.5 },
    { profession: 'clerks', weight: 2.5 },
  ],
};

export function getLegitimacyInfo(legitimacy: number): {
  tier: LegitimacyTier;
  labelEn: string;
  labelAr: string;
  labelEs: string;
  labelZh: string;
  speedMult: number;
  loyalistDrift: number; // fraction of pop * 1e-4 per week
  radicalDrift: number;
  colorClass: string;
} {
  if (legitimacy >= 90) {
    return {
      tier: 'righteous',
      labelEn: 'Righteous',
      labelAr: 'حكومة راشدة',
      labelEs: 'Justo',
      labelZh: '正统',
      speedMult: 1.35,
      loyalistDrift: 0.00045,
      radicalDrift: -0.0002,
      colorClass: 'text-emerald-400',
    };
  }
  if (legitimacy >= 75) {
    return {
      tier: 'legitimate',
      labelEn: 'Legitimate',
      labelAr: 'حكومة شرعية',
      labelEs: 'Legítimo',
      labelZh: '合法',
      speedMult: 1.15,
      loyalistDrift: 0.00022,
      radicalDrift: 0,
      colorClass: 'text-sky-300',
    };
  }
  if (legitimacy >= 50) {
    return {
      tier: 'contested',
      labelEn: 'Contested',
      labelAr: 'حكومة متنازع عليها',
      labelEs: 'Disputado',
      labelZh: '存疑',
      speedMult: 1.0,
      loyalistDrift: 0,
      radicalDrift: 0.00008,
      colorClass: 'text-amber-300',
    };
  }
  if (legitimacy >= 25) {
    return {
      tier: 'unacceptable',
      labelEn: 'Unacceptable',
      labelAr: 'حكومة غير مقبولة',
      labelEs: 'Inaceptable',
      labelZh: '难堪',
      speedMult: 0.72,
      loyalistDrift: 0,
      radicalDrift: 0.00035,
      colorClass: 'text-orange-400',
    };
  }
  return {
    tier: 'illegitimate',
    labelEn: 'Illegitimate',
    labelAr: 'حكومة غير شرعية',
    labelEs: 'Ilegítimo',
    labelZh: '非法',
    speedMult: 0.5,
    loyalistDrift: 0,
    radicalDrift: 0.00065,
    colorClass: 'text-red-400',
  };
}

export function computeLegitimacy(nation: NationData): number {
  const govGroups = nation.interestGroups.filter((ig) => ig.inGovernment);
  const govClout = govGroups.reduce((sum, ig) => sum + ig.clout, 0);
  const avgApproval =
    govGroups.length > 0
      ? govGroups.reduce((sum, ig) => sum + ig.approval, 0) / govGroups.length
      : -4;
  // Cabinet ideological cohesion penalty: mixing strongly opposed groups lowers legitimacy slightly
  const hasLandowners = govGroups.some((g) => g.id === 'landowners');
  const hasTradeUnions = govGroups.some((g) => g.id === 'trade_unions');
  const hasDevout = govGroups.some((g) => g.id === 'devout');
  const hasIntelligentsia = govGroups.some((g) => g.id === 'intelligentsia');
  let cohesionPenalty = 0;
  if (hasLandowners && hasTradeUnions) cohesionPenalty += 14;
  if (hasDevout && hasIntelligentsia && nation.laws.education === 'religious_schools') cohesionPenalty += 6;
  if (govGroups.length >= 4) cohesionPenalty += (govGroups.length - 3) * 7;

  const govBonus =
    nation.laws.governance === 'monarchy'
      ? 24
      : nation.laws.governance === 'presidential_republic'
      ? 22
      : 19;
  const approvalMod = Math.max(-10, Math.min(10, avgApproval * 1.1));
  return Math.max(10, Math.min(100, Math.round(govClout * 1.08 + govBonus + approvalMod - cohesionPenalty)));
}

export function computePoliticalMovements(
  nation: NationData
): { movements: PoliticalMovement[]; revolutionRisk: number } {
  const radicalRatioPct = Math.min(100, (nation.radicals / Math.max(1, nation.population)) * 100);
  const legInfo = getLegitimacyInfo(nation.legitimacy);
  const candidates: PoliticalMovement[] = [];
  const allLaws = Object.values(LAWS);

  // 1. Opposition movement if actively enacting a law with angry opponents
  if (nation.activeEnactment) {
    const activeLaw = LAWS[nation.activeEnactment.lawId];
    const currentLaw = LAWS[activeLaw.category ? nation.laws[activeLaw.category] : activeLaw.id];
    const opposers = nation.interestGroups.filter((ig) => (activeLaw.igApproval[ig.id] || 0) < 0);
    const opposeClout = opposers.reduce((s, g) => s + g.clout, 0);
    if (opposeClout >= 14) {
      const radicalism = Math.min(
        100,
        Math.round(18 + opposeClout * 0.9 + radicalRatioPct * 1.8 + (legInfo.tier === 'illegitimate' ? 22 : legInfo.tier === 'unacceptable' ? 12 : 0))
      );
      candidates.push({
        id: `mov_preserve_${currentLaw.id}`,
        lawId: currentLaw.id,
        direction: 'preserve',
        supportPct: Math.min(60, Math.round(opposeClout * 0.85)),
        radicalism,
        cloutShare: Number(opposeClout.toFixed(1)),
        titleEn: `Preserve ${currentLaw.nameEn}`,
        titleAr: `حركة الحفاظ على ${currentLaw.nameAr}`,
        supportingIgIds: opposers.map((g) => g.id),
      });
    }
  }

  // 2. Reform / reaction movements pushed by powerful non-government or displeased IGs
  const checkedLaws = new Set<LawId>();
  for (const law of allLaws) {
    if (nation.laws[law.category] === law.id || checkedLaws.has(law.id)) continue;
    if (law.requiredTech && !nation.unlockedTechs.includes(law.requiredTech)) continue;
    const supporters = nation.interestGroups.filter(
      (ig) => (law.igApproval[ig.id] || 0) >= 2 && (!ig.inGovernment || ig.approval < 2)
    );
    const cloutSum = supporters.reduce((s, g) => s + g.clout, 0);
    if (cloutSum >= 22) {
      checkedLaws.add(law.id);
      const avgDiscontent =
        supporters.reduce((s, g) => s + Math.max(0, 4 - g.approval), 0) / Math.max(1, supporters.length);
      const stanceSuppressMod = supporters.some((g) => g.stance === 'suppress') ? 10 : 0;
      const radicalism = Math.min(
        100,
        Math.round(12 + cloutSum * 0.55 + avgDiscontent * 5 + radicalRatioPct * 1.3 + stanceSuppressMod)
      );
      candidates.push({
        id: `mov_enact_${law.id}`,
        lawId: law.id,
        direction: 'enact',
        supportPct: Math.min(58, Math.round(cloutSum * 0.72 + radicalRatioPct * 0.5)),
        radicalism,
        cloutShare: Number(cloutSum.toFixed(1)),
        titleEn: `Enact ${law.nameEn}`,
        titleAr: `حركة إقرار ${law.nameAr}`,
        supportingIgIds: supporters.map((g) => g.id),
      });
    }
  }

  const movements = candidates
    .sort((a, b) => b.radicalism * 0.7 + b.supportPct * 0.3 - (a.radicalism * 0.7 + a.supportPct * 0.3))
    .slice(0, 3);

  const topMovRad = movements[0]?.radicalism ?? 0;
  const legPenalty =
    legInfo.tier === 'illegitimate' ? 28 : legInfo.tier === 'unacceptable' ? 14 : legInfo.tier === 'righteous' ? -10 : 0;
  const revolutionRisk = Math.max(
    0,
    Math.min(100, Math.round(radicalRatioPct * 2.1 + topMovRad * 0.38 + legPenalty))
  );

  return { movements, revolutionRisk };
}

export function recalcInterestGroupClout(
  nation: NationData,
  nationPops: PopDistribution[],
  blendRate = 0.08
): void {
  const popByProf = new Map<PopProfession, PopDistribution>();
  for (const p of nationPops) popByProf.set(p.profession, p);

  const lawBonuses: Partial<Record<InterestGroupId, number>> = {};
  if (nation.laws.governance === 'monarchy') lawBonuses.landowners = (lawBonuses.landowners || 0) + 1.15;
  if (nation.laws.governance === 'parliamentary_republic') {
    lawBonuses.industrialists = (lawBonuses.industrialists || 0) + 1.12;
    lawBonuses.intelligentsia = (lawBonuses.intelligentsia || 0) + 1.12;
  }
  if (nation.laws.economy === 'laissez_faire') lawBonuses.industrialists = (lawBonuses.industrialists || 0) + 1.25;
  if (nation.laws.economy === 'traditionalism') lawBonuses.landowners = (lawBonuses.landowners || 0) + 1.18;
  if (nation.laws.labor === 'serfdom') lawBonuses.landowners = (lawBonuses.landowners || 0) + 1.2;
  if (nation.laws.labor === 'regulatory_bodies') lawBonuses.trade_unions = (lawBonuses.trade_unions || 0) + 1.22;
  if (nation.laws.education === 'religious_schools') lawBonuses.devout = (lawBonuses.devout || 0) + 1.15;
  if (nation.laws.education === 'public_schools') lawBonuses.intelligentsia = (lawBonuses.intelligentsia || 0) + 1.15;

  const rawTargets: Record<InterestGroupId, number> = {
    landowners: 4,
    industrialists: 4,
    intelligentsia: 4,
    devout: 4,
    armed_forces: 4,
    rural_folk: 4,
    trade_unions: 4,
    petite_bourgeoisie: 4,
  };

  for (const ig of nation.interestGroups) {
    const links = IG_PROFESSION_LINKS[ig.id];
    let score = 0;
    for (const l of links) {
      const pop = popByProf.get(l.profession);
      if (pop) {
        const wealthFactor = Math.max(0.65, pop.sol / 9.5);
        const litFactor = 0.75 + pop.literacy / 120;
        score += (pop.count / 1000) * l.weight * wealthFactor * litFactor;
      }
    }
    const stanceMult = ig.stance === 'bolster' ? 1.24 : ig.stance === 'suppress' ? 0.76 : 1.0;
    const lawMult = lawBonuses[ig.id] || 1.0;
    rawTargets[ig.id] = Math.max(2, score * lawMult * stanceMult);

    // Ensure ideology & profession links are always populated
    const ideo = IG_IDEOLOGIES[ig.id];
    ig.ideologyAr = ideo.ar;
    ig.ideologyEn = ideo.en;
    ig.linkedProfessions = links.map((l) => l.profession);
  }

  const rawTotal = Object.values(rawTargets).reduce((s, v) => s + v, 0) || 100;
  for (const ig of nation.interestGroups) {
    const targetPct = (rawTargets[ig.id] / rawTotal) * 100;
    ig.baseClout = Number(targetPct.toFixed(1));
    ig.clout = Math.max(1.5, ig.clout + (targetPct - ig.clout) * blendRate);
  }
  const finalSum = nation.interestGroups.reduce((s, g) => s + g.clout, 0) || 100;
  for (const ig of nation.interestGroups) {
    ig.clout = Number(((ig.clout / finalSum) * 100).toFixed(1));
  }
}

export function predictLawEffects(nation: NationData, lawId: LawId): {
  taxDeltaWeekly: number;
  authorityDelta: number;
  bureaucracyDelta: number;
  investmentPoolDeltaPct: number;
  legitimacyDelta: number;
  literacyDeltaWeekly: number;
  igShifts: Array<{ igId: InterestGroupId; delta: number; clout: number }>;
} {
  const newLaw = LAWS[lawId];
  const curLaw = LAWS[nation.laws[newLaw.category]];
  const taxRatio =
    curLaw.taxEfficiency > 0 ? newLaw.taxEfficiency / curLaw.taxEfficiency : 1;
  const baseTax = nation.baseTaxIncome ?? nation.taxIncome;
  const taxDeltaWeekly = Math.round(baseTax * (taxRatio - 1));
  const authorityDelta = newLaw.authorityMod - curLaw.authorityMod;
  const bureaucracyDelta = -(newLaw.bureaucracyCost - curLaw.bureaucracyCost);
  const investmentPoolDeltaPct = Math.round((newLaw.investmentPoolRatio - curLaw.investmentPoolRatio) * 100);
  const literacyDeltaWeekly = Number((newLaw.literacyWeeklyGain - curLaw.literacyWeeklyGain).toFixed(3));

  const tempNation: NationData = {
    ...nation,
    laws: { ...nation.laws, [newLaw.category]: lawId },
    interestGroups: nation.interestGroups.map((ig) => ({
      ...ig,
      approval: Math.max(-10, Math.min(10, ig.approval + (newLaw.igApproval[ig.id] || 0))),
    })),
  };
  const legitimacyDelta = computeLegitimacy(tempNation) - nation.legitimacy;

  const igShifts = nation.interestGroups
    .map((ig) => ({ igId: ig.id, delta: newLaw.igApproval[ig.id] || 0, clout: ig.clout }))
    .filter((s) => s.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) * b.clout - Math.abs(a.delta) * a.clout);

  return {
    taxDeltaWeekly,
    authorityDelta,
    bureaucracyDelta,
    investmentPoolDeltaPct,
    legitimacyDelta,
    literacyDeltaWeekly,
    igShifts,
  };
}

export function computeNationPops(
  nationId: string,
  states: Record<string, StateData>,
  nation?: NationData,
  onlyStateId?: string,
  language: 'en' | 'ar' = 'en'
): PopDistribution[] {
  const owned = Object.values(states).filter((s) =>
    onlyStateId ? s.id === onlyStateId : s.ownerId === nationId
  );
  const counts: Record<PopProfession, number> = {
    peasants: 0,
    laborers: 0,
    farmers: 0,
    machinists: 0,
    engineers: 0,
    clerks: 0,
    shopkeepers: 0,
    capitalists: 0,
    aristocrats: 0,
    soldiers: 0,
    clergymen: 0,
    bureaucrats: 0,
  };
  const jobDeltas: Record<PopProfession, number> = {
    peasants: 0,
    laborers: 0,
    farmers: 0,
    machinists: 0,
    engineers: 0,
    clerks: 0,
    shopkeepers: 0,
    capitalists: 0,
    aristocrats: 0,
    soldiers: 0,
    clergymen: 0,
    bureaucrats: 0,
  };

  let totalPop = 0;
  let weightedSol = 0;
  let weightedLit = 0;

  for (const st of owned) {
    totalPop += st.population;
    weightedSol += st.population * st.sol;
    weightedLit += st.population * st.literacy;

    let accountedInState = 0;
    const addCount = (prof: PopProfession, delta: number) => {
      if (delta <= 0) return;
      counts[prof] += delta;
      accountedInState += delta;
    };

    for (const b of st.buildings) {
      const def = BUILDINGS[b.typeId];
      if (!def) continue;
      const pm = def.methods[b.activeMethodIndex] || def.methods[0];
      const scale = b.level * b.occupancy;
      const jDelta = b.weeklyJobDelta || 0;

      if (b.typeId === 'farm') {
        addCount('farmers', Math.round((pm.workforce.laborers || 0) * scale * 0.65));
        addCount('laborers', Math.round((pm.workforce.laborers || 0) * scale * 0.35));
        addCount('aristocrats', Math.round(180 * scale));
        if (jDelta !== 0) {
          jobDeltas.farmers += Math.round(jDelta * 0.65);
          jobDeltas.laborers += Math.round(jDelta * 0.35);
          jobDeltas.peasants -= jDelta;
        }
      } else {
        const lAmt = Math.round((pm.workforce.laborers || 0) * scale);
        const mAmt = Math.round((pm.workforce.machinists || 0) * scale);
        const eAmt = Math.round((pm.workforce.engineers || 0) * scale);
        const cAmt = Math.round((pm.workforce.clerks || 0) * scale);
        const clAmt = Math.round((pm.workforce.academics || 0) * scale * 0.4);
        const buAmt = Math.round((pm.workforce.academics || 0) * scale * 0.6);
        const sAmt = Math.round((pm.workforce.soldiers || 0) * scale);

        addCount('laborers', lAmt);
        addCount('machinists', mAmt);
        addCount('engineers', eAmt);
        addCount('clerks', cAmt);
        addCount('clergymen', clAmt);
        addCount('bureaucrats', buAmt);
        addCount('soldiers', sAmt);

        if (def.category === 'manufacturing') {
          addCount('capitalists', Math.round(120 * scale));
          addCount('shopkeepers', Math.round(220 * scale));
        }

        if (jDelta !== 0) {
          const totalWf = Math.max(
            1,
            (pm.workforce.laborers || 0) +
              (pm.workforce.machinists || 0) +
              (pm.workforce.engineers || 0) +
              (pm.workforce.clerks || 0) +
              (pm.workforce.academics || 0) +
              (pm.workforce.soldiers || 0)
          );
          if (pm.workforce.laborers) jobDeltas.laborers += Math.round(jDelta * ((pm.workforce.laborers || 0) / totalWf));
          if (pm.workforce.machinists) jobDeltas.machinists += Math.round(jDelta * ((pm.workforce.machinists || 0) / totalWf));
          if (pm.workforce.engineers) jobDeltas.engineers += Math.round(jDelta * ((pm.workforce.engineers || 0) / totalWf));
          if (pm.workforce.clerks) jobDeltas.clerks += Math.round(jDelta * ((pm.workforce.clerks || 0) / totalWf));
          if (pm.workforce.academics) {
            jobDeltas.clergymen += Math.round(jDelta * ((pm.workforce.academics || 0) * 0.4 / totalWf));
            jobDeltas.bureaucrats += Math.round(jDelta * ((pm.workforce.academics || 0) * 0.6 / totalWf));
          }
          if (pm.workforce.soldiers) jobDeltas.soldiers += Math.round(jDelta * ((pm.workforce.soldiers || 0) / totalWf));
          jobDeltas.peasants -= jDelta;
        }
      }
    }

    const urbanBase = Math.round(st.population * 0.04);
    const uShop = Math.round(urbanBase * 0.45);
    const uClerk = Math.round(urbanBase * 0.25);
    const uClerg = Math.round(urbanBase * 0.15);
    const uBur = Math.max(0, urbanBase - uShop - uClerk - uClerg);
    addCount('shopkeepers', uShop);
    addCount('clerks', uClerk);
    addCount('clergymen', uClerg);
    addCount('bureaucrats', uBur);

    // Every remaining resident is counted as a peasant so sum(pops) === totalPop exactly
    const remaining = Math.max(0, st.population - accountedInState);
    counts.peasants += remaining;
  }

  const avgSol = totalPop > 0 ? weightedSol / totalPop : 9;
  const avgLit = totalPop > 0 ? weightedLit / totalPop : 25;

  const solOffsets: Record<PopProfession, number> = {
    peasants: -0.6,
    laborers: 0.4,
    farmers: 1.0,
    machinists: 2.2,
    engineers: 4.5,
    clerks: 2.5,
    shopkeepers: 3.6,
    capitalists: 9.8,
    aristocrats: 9.2,
    soldiers: 0.8,
    clergymen: 3.1,
    bureaucrats: 3.4,
  };

  const litOffsets: Record<PopProfession, number> = {
    peasants: -3.5,
    laborers: 4,
    farmers: 6,
    machinists: 18,
    engineers: 38,
    clerks: 28,
    shopkeepers: 22,
    capitalists: 36,
    aristocrats: 34,
    soldiers: 8,
    clergymen: 38,
    bureaucrats: 42,
  };

  const baseWages: Record<PopProfession, number> = {
    peasants: 2.1,
    laborers: 3.4,
    farmers: 4.5,
    machinists: 6.2,
    engineers: 10.5,
    clerks: 6.8,
    shopkeepers: 8.9,
    capitalists: 22.0,
    aristocrats: 20.5,
    soldiers: 4.8,
    clergymen: 7.4,
    bureaucrats: 8.2,
  };

  // Market staple price & shortage impact on household needs basket
  const grainDelta = nation?.market?.grain?.priceDeltaPct ?? 0;
  const clothesDelta = nation?.market?.clothes?.priceDeltaPct ?? 0;
  const furnDelta = nation?.market?.furniture?.priceDeltaPct ?? 0;
  const coalDelta = nation?.market?.coal?.priceDeltaPct ?? 0;
  const staplePriceMult = Math.max(
    0.7,
    1 + (grainDelta * 0.45 + clothesDelta * 0.25 + furnDelta * 0.2 + coalDelta * 0.1) / 220
  );
  const stapleShortageDrag =
    (nation?.market?.grain?.shortage ? 0.55 : 0) +
    (nation?.market?.clothes?.shortage ? 0.3 : 0) +
    (nation?.market?.furniture?.shortage ? 0.2 : 0) +
    (nation?.market?.coal?.shortage ? 0.15 : 0);

  const govWageMult = nation ? [0.75, 0.88, 1.0, 1.18, 1.38][nation.govWagesLevel - 1] : 1.0;
  const milWageMult = nation ? [0.75, 0.88, 1.0, 1.18, 1.38][nation.milWagesLevel - 1] : 1.0;
  const taxDrag = nation ? [0.88, 0.94, 1.0, 1.08, 1.18][nation.taxLevel - 1] : 1.0;
  const meta = PLAYABLE_NATION_META[nationId];
  const culture = meta ? (language === 'ar' ? meta.cultureAr : meta.cultureEn) : language === 'ar' ? 'محلية' : 'Native';
  const religion = meta ? (language === 'ar' ? meta.religionAr : meta.religionEn) : language === 'ar' ? 'تقليدية' : 'Traditional';

  const entries = (Object.keys(counts) as PopProfession[])
    .filter((profession) => counts[profession] > 0)
    .map((profession) => ({ profession, count: counts[profession] }));

  const totalCount = Math.max(1, entries.reduce((sum, e) => sum + e.count, 0));
  const weightedSolOffset = entries.reduce((sum, e) => sum + e.count * solOffsets[e.profession], 0) / totalCount;
  const weightedLitOffset = entries.reduce((sum, e) => sum + e.count * litOffsets[e.profession], 0) / totalCount;

  return entries
    .map(({ profession, count }) => {
      const wageMult =
        profession === 'soldiers'
          ? milWageMult
          : profession === 'bureaucrats' || profession === 'clergymen'
            ? govWageMult
            : 1.0;
      const avgWage = Number((baseWages[profession] * wageMult).toFixed(2));
      const baseNeeds = baseWages[profession] * (profession === 'peasants' ? 0.92 : profession === 'capitalists' || profession === 'aristocrats' ? 0.52 : 0.78);
      const weeklyNeeds = Number((baseNeeds * staplePriceMult * taxDrag).toFixed(2));
      const profShortage =
        profession === 'capitalists' || profession === 'aristocrats'
          ? stapleShortageDrag * 0.35
          : stapleShortageDrag;
      const rawSol = avgSol + (solOffsets[profession] - weightedSolOffset);
      return {
        profession,
        count,
        sol: Number(Math.max(3, Math.min(24, rawSol)).toFixed(1)),
        literacy: Math.round(
          Math.max(2, Math.min(98, avgLit + (litOffsets[profession] - weightedLitOffset)))
        ),
        avgWage,
        weeklyNeeds,
        culture,
        religion,
        jobDelta: jobDeltas[profession],
        shortageImpact: Number(profShortage.toFixed(2)),
      };
    })
    .sort((a, b) => b.count - a.count);
}

export function recalcAllEconomies(
  nations: Record<string, NationData>,
  states: Record<string, StateData>,
  options?: { stepPrices?: boolean; diplomaticPlays?: DiplomaticPlay[] }
): void {
  const stepPrices = Boolean(options?.stepPrices);
  const activePlays = options?.diplomaticPlays || [];

  const statesByOwner = new Map<string, StateData[]>();
  for (const st of Object.values(states)) {
    const arr = statesByOwner.get(st.ownerId);
    if (arr) arr.push(st);
    else statesByOwner.set(st.ownerId, [st]);
  }

  for (const nation of Object.values(nations)) {
    const ownedStates = statesByOwner.get(nation.id);
    if (!ownedStates || ownedStates.length === 0) continue;

    // Ensure authentic 1836 national modifiers & Phase 4 fields are initialized (old-save safe)
    if (!nation.modifiers) {
      nation.modifiers = structuredClone(INITIAL_NATION_MODIFIERS[nation.id] || []);
    }
    if (nation.flotillas === undefined || !Number.isFinite(nation.flotillas)) {
      nation.flotillas = PLAYABLE_NATION_META[nation.id]?.flotillas ?? 12;
    }
    if (!Array.isArray(nation.commanders) || nation.commanders.length === 0) {
      nation.commanders = createDefaultCommanders(nation.id);
    }
    if (!Array.isArray(nation.mobilizationOptions)) {
      nation.mobilizationOptions = [];
    }
    if (!Array.isArray(nation.queuedTechIds)) {
      nation.queuedTechIds = [];
    }
    if (nation.overlordId === undefined) {
      if (nation.id === 'egy' && nations['tur']) {
        nation.overlordId = 'tur';
        nation.libertyDesire = 68;
        if (nation.relations['tur']) nation.relations['tur'].subjectStatus = 'subject';
        if (nations['tur'].relations['egy']) nations['tur'].relations['egy'].subjectStatus = 'overlord';
      } else {
        nation.overlordId = null;
        nation.libertyDesire = 0;
      }
    }
    const modFx = sumModifierEffects(nation.modifiers);

    // Reset orders for all goods (including sulfur, lead, gold, oil)
    const makeZeroGoods = (): Record<GoodId, number> => ({
      grain: 0, wood: 0, coal: 0, iron: 0, sulfur: 0, lead: 0, gold: 0, oil: 0,
      tools: 0, steel: 0, engines: 0, clothes: 0, furniture: 0, paper: 0, arms: 0, artillery: 0,
    });
    const sell: Record<GoodId, number> = makeZeroGoods();
    const buy: Record<GoodId, number> = makeZeroGoods();

    let totalPop = 0;
    let totalRadicals = 0;
    let totalLoyalists = 0;
    let totalBattalions = 0;
    let totalBattalionPower = 0;
    let totalConstructionCap = 5; // Base free construction
    let totalConstructionLevels = 0;

    // Track per-state local orders for MAPI local prices + detailed national demand channels
    const stateLocalSell: Record<string, Record<GoodId, number>> = {};
    const stateLocalBuy: Record<string, Record<GoodId, number>> = {};
    const importsByGood = makeZeroGoods();
    const exportsByGood = makeZeroGoods();
    const popDemandByGood = makeZeroGoods();
    const buildingDemandByGood = makeZeroGoods();
    const constructionDemandByGood = makeZeroGoods();
    const armyDemandByGood = makeZeroGoods();

    // 1. State Infrastructure & Market Access + Production / Demand
    for (const st of ownedStates) {
      const lSell = makeZeroGoods();
      const lBuy = makeZeroGoods();
      stateLocalSell[st.id] = lSell;
      stateLocalBuy[st.id] = lBuy;

      let infraBonus = 0;
      let infraUsed = 0;
      for (const b of st.buildings) {
        const def = BUILDINGS[b.typeId];
        if (!def) continue;
        const pm = def.methods[b.activeMethodIndex] || def.methods[0];
        if (pm.infrastructureBonus) {
          infraBonus += pm.infrastructureBonus * b.level * b.occupancy;
        }
        if (b.typeId !== 'railway') {
          infraUsed += b.level * 2;
        }
      }
      const decrees = st.decrees || [];
      st.infrastructureUsed = infraUsed;
      const roadBonus = decrees.includes('road_maintenance') ? 20 : 0;
      const totalInfra = st.infrastructureBase + infraBonus + roadBonus;
      const rawAccess = totalInfra >= infraUsed ? 1 : Math.max(0.35, totalInfra / Math.max(1, infraUsed));
      st.marketAccess = Math.min(1, rawAccess + (decrees.includes('road_maintenance') ? 0.15 : 0));

      // Pop demand
      const popMillions = st.population / 1_000_000;
      const solFactor = Math.max(0.6, st.sol / 10);
      const addPopBuy = (g: GoodId, amt: number) => {
        buy[g] += amt;
        lBuy[g] += amt;
        popDemandByGood[g] += amt;
      };
      const addBuildBuy = (g: GoodId, amt: number) => {
        buy[g] += amt;
        lBuy[g] += amt;
        buildingDemandByGood[g] += amt;
      };
      const addSell = (g: GoodId, amt: number) => {
        sell[g] += amt;
        lSell[g] += amt;
      };

      addPopBuy('grain', popMillions * 14);
      addPopBuy('clothes', popMillions * 4.5 * solFactor);
      addPopBuy('furniture', popMillions * 3.5 * solFactor);
      addPopBuy('coal', popMillions * 1.6 * solFactor);
      addPopBuy('paper', popMillions * 1.1 * solFactor);
      addPopBuy('sulfur', popMillions * 0.45 * solFactor);
      addPopBuy('lead', popMillions * 0.42 * solFactor);
      addPopBuy('oil', popMillions * (nation.unlockedTechs.includes('railways') ? 0.55 : 0.15) * solFactor);
      addPopBuy('gold', popMillions * 0.18 * solFactor);

      // Subsistence peasant grain/wood/clothes trickle
      addSell('grain', popMillions * 7.5);
      addSell('wood', popMillions * 2.5);
      addSell('clothes', popMillions * 1.6);

      for (const b of st.buildings) {
        const def = BUILDINGS[b.typeId];
        if (!def) continue;
        const pm = def.methods[b.activeMethodIndex] || def.methods[0];
        let decreeMult = 1;
        if (def.category === 'manufacturing' && decrees.includes('encourage_manufacturing')) decreeMult = 1.2;
        if (b.typeId === 'farm' && decrees.includes('encourage_agriculture')) decreeMult = 1.22;
        const eff = b.level * b.occupancy * st.marketAccess * decreeMult;

        for (const [g, amt] of Object.entries(pm.outputs)) {
          addSell(g as GoodId, (amt || 0) * eff);
        }
        for (const [g, amt] of Object.entries(pm.inputs)) {
          addBuildBuy(g as GoodId, (amt || 0) * eff);
        }
        if (b.typeId === 'construction_sector') {
          totalConstructionLevels += b.level;
        }
        if (pm.constructionBonus && nation.constructionQueue.length > 0) {
          totalConstructionCap += pm.constructionBonus * b.level;
        }
        if (b.typeId === 'barracks') {
          totalBattalions += b.level * 4;
          totalBattalionPower += (pm.battalionPower || 18) * b.level * b.occupancy;
        }
      }

      totalPop += st.population;
      totalRadicals += st.radicals;
      totalLoyalists += st.loyalists;
    }

    // Active Construction Queue Demand (wood, iron, tools, steel)
    const activeConstructionCount = Math.min(3, nation.constructionQueue.length);
    if (activeConstructionCount > 0) {
      const cScale = Math.max(1, totalConstructionLevels * 0.45 + activeConstructionCount);
      const addConstr = (g: GoodId, amt: number) => {
        buy[g] += amt;
        constructionDemandByGood[g] += amt;
      };
      addConstr('wood', cScale * 5.2);
      addConstr('iron', cScale * 3.1);
      addConstr('tools', cScale * 2.4);
      addConstr('steel', nation.unlockedTechs.includes('bessemer_process') ? cScale * 2.0 : cScale * 0.8);
    } else if (totalConstructionLevels > 0) {
      // Idle maintenance demand for construction sectors
      const idleScale = totalConstructionLevels * 0.25;
      buy.wood += idleScale * 2.0;
      constructionDemandByGood.wood += idleScale * 2.0;
      buy.tools += idleScale * 1.1;
      constructionDemandByGood.tools += idleScale * 1.1;
    }

    // Army Upkeep & War Mobilization Demand (arms, artillery, grain, clothes)
    const atWar = activePlays.some(
      (dp) => dp.phase === 'war' && (dp.initiatorId === nation.id || dp.targetId === nation.id)
    );
    const mobilized = activePlays.some(
      (dp) =>
        (dp.initiatorId === nation.id && dp.mobilizedInitiator) ||
        (dp.targetId === nation.id && dp.mobilizedTarget)
    );
    const armyMult = atWar ? 2.25 : mobilized ? 1.55 : 1.0;
    const batUnits = Math.max(1, totalBattalions / 4);
    const addArmy = (g: GoodId, amt: number) => {
      buy[g] += amt;
      armyDemandByGood[g] += amt;
    };
    addArmy('arms', batUnits * 1.15 * armyMult);
    addArmy('artillery', batUnits * 0.42 * armyMult);
    addArmy('grain', batUnits * 0.9 * armyMult);
    addArmy('clothes', batUnits * 0.55 * armyMult);

    // Naval Fleet Supply & Upkeep Demand (coal, wood, engines scaled by flotillas)
    const fleetCount = Math.max(0, nation.flotillas ?? 12);
    const navalMult = atWar ? 1.85 : mobilized ? 1.35 : 1.0;
    const usesSteamNavy =
      nation.unlockedTechs.includes('paddle_steamers') || nation.unlockedTechs.includes('steam_ships');
    if (fleetCount > 0) {
      addArmy('wood', fleetCount * 0.45 * navalMult);
      addArmy('coal', fleetCount * (usesSteamNavy ? 0.68 : 0.25) * navalMult);
      if (usesSteamNavy) {
        addArmy('engines', fleetCount * 0.16 * navalMult);
      }
    }

    // Trade routes impact
    for (const tr of nation.tradeRoutes) {
      if (tr.direction === 'import') {
        sell[tr.goodId] += tr.volume;
        importsByGood[tr.goodId] += tr.volume;
      } else {
        buy[tr.goodId] += tr.volume;
        exportsByGood[tr.goodId] += tr.volume;
      }
    }

    // 2. Dynamic Market Prices (gradual weekly stepping toward real supply/demand equilibrium)
    (Object.keys(GOODS) as GoodId[]).forEach((g) => {
      const base = GOODS[g].basePrice;
      const minP = base * 0.25;
      const maxP = base * 1.75;
      const s = sell[g];
      const d = buy[g];
      const ratio = (d - s) / Math.max(s, d, 12);
      const clamped = Math.max(-1, Math.min(1, ratio));
      const shortage = d > 1 && s < d * 0.65;
      const shortageSeverity = shortage
        ? Number(Math.min(0.65, (d * 0.65 - s) / Math.max(1, d * 0.65)).toFixed(2))
        : 0;
      const shortageBoost = shortage ? Math.min(0.25, shortageSeverity * 0.3) : 0;
      const targetPrice = Math.max(minP, Math.min(maxP, base * (1 + 0.75 * clamped + shortageBoost)));

      const existing = nation.market[g];
      const hasExisting = Boolean(existing && Number.isFinite(existing.currentPrice) && existing.currentPrice > 0);
      let nextPrice: number;
      let prevPrice: number;
      let history: number[];

      if (!hasExisting) {
        // Initial week 0: start softly offset from base price so prices visibly move week-by-week
        const initOffset = Math.max(-base * 0.14, Math.min(base * 0.14, (targetPrice - base) * 0.22));
        prevPrice = base;
        nextPrice = Math.max(minP, Math.min(maxP, base + initOffset));
        history = [Number(base.toFixed(1)), Number(nextPrice.toFixed(1))];
      } else if (stepPrices) {
        prevPrice = existing.currentPrice;
        const maxStep = base * 0.12;
        const rawStep = Math.max(-maxStep, Math.min(maxStep, (targetPrice - prevPrice) * 0.22));
        nextPrice = Math.max(minP, Math.min(maxP, prevPrice + rawStep));
        history = Array.isArray(existing.priceHistory) && existing.priceHistory.length > 0
          ? [...existing.priceHistory]
          : [Number(prevPrice.toFixed(1))];
        history.push(Number(nextPrice.toFixed(1)));
        if (history.length > 30) history = history.slice(history.length - 30);
      } else {
        // Non-tick recalculations (e.g. queuing a building or changing a tax): preserve current price
        prevPrice = existing.prevPrice ?? existing.currentPrice;
        nextPrice = existing.currentPrice;
        history = Array.isArray(existing.priceHistory) && existing.priceHistory.length > 0
          ? existing.priceHistory
          : [Number(nextPrice.toFixed(1))];
      }

      const roundedPrice = Number(nextPrice.toFixed(1));
      nation.market[g] = {
        goodId: g,
        sellOrders: Math.round(s),
        buyOrders: Math.round(d),
        currentPrice: roundedPrice,
        prevPrice: Number(prevPrice.toFixed(1)),
        basePrice: base,
        priceDeltaPct: Math.round((roundedPrice / base - 1) * 100),
        imports: Math.round(importsByGood[g]),
        exports: Math.round(exportsByGood[g]),
        popDemand: Math.round(popDemandByGood[g]),
        buildingDemand: Math.round(buildingDemandByGood[g]),
        constructionDemand: Math.round(constructionDemandByGood[g]),
        armyDemand: Math.round(armyDemandByGood[g]),
        shortage,
        shortageSeverity,
        priceHistory: history,
      };
    });

    // 2b. Per-state Local Prices (Market Access Price Impact — MAPI)
    for (const st of ownedStates) {
      const lSell = stateLocalSell[st.id];
      const lBuy = stateLocalBuy[st.id];
      const localPrices: StateData['localPrices'] = {};
      (Object.keys(GOODS) as GoodId[]).forEach((g) => {
        const base = GOODS[g].basePrice;
        const mg = nation.market[g];
        const s = lSell[g];
        const d = lBuy[g];
        const localRatio = Math.max(-1, Math.min(1, (d - s) / Math.max(s, d, 6)));
        const localImbalancePrice = base * (1 + 0.75 * localRatio);
        // High market access blends tightly with national market; low access exposes local shortages
        const mapi = Math.max(0.25, Math.min(1, st.marketAccess));
        const blendedPrice = Math.max(base * 0.25, Math.min(base * 1.75, mapi * mg.currentPrice + (1 - mapi) * localImbalancePrice));
        const localShortage = Boolean(mg.shortage || (d > 4 && s < d * 0.45 && mapi < 0.85));
        localPrices[g] = {
          price: Number(blendedPrice.toFixed(1)),
          nationalPrice: mg.currentPrice,
          deltaPct: Math.round((blendedPrice / base - 1) * 100),
          localSell: Math.round(s),
          localBuy: Math.round(d),
          shortage: localShortage,
        };
      });
      st.localPrices = localPrices;
    }

    // 3. Building Jobs, Shortages, Profits, GDP & Gov Costs
    let nationGDP = 0;
    let govWagesCost = 0;
    let milWagesCost = 0;
    let constructionGoodsCost = 0;
    let subsidiesCost = 0;
    let capitalistDividends = 0;

    const govWageMult = [0.7, 0.85, 1.0, 1.2, 1.45][nation.govWagesLevel - 1];
    const milWageMult = [0.7, 0.85, 1.0, 1.2, 1.45][nation.milWagesLevel - 1];
    const standingArmyTechMult = nation.unlockedTechs.includes('standing_army') ? 1.15 : 1.0;

    for (const st of ownedStates) {
      let stateGDP = st.population * 0.012; // Subsistence baseline
      for (const b of st.buildings) {
        const def = BUILDINGS[b.typeId];
        if (!def) continue;
        const pm = def.methods[b.activeMethodIndex] || def.methods[0];
        const jobsPerLevel =
          (pm.workforce.laborers || 0) +
          (pm.workforce.machinists || 0) +
          (pm.workforce.engineers || 0) +
          (pm.workforce.clerks || 0) +
          (pm.workforce.academics || 0) +
          (pm.workforce.soldiers || 0) +
          (b.typeId === 'farm' ? 180 : def.category === 'manufacturing' ? 340 : 0);
        const jobsTotal = Math.round(jobsPerLevel * b.level);
        const jobsFilled = Math.round(jobsTotal * b.occupancy);

        // Input shortage penalty reduces building throughput up to 55%
        const inputShortages: GoodId[] = [];
        let maxShortage = 0;
        for (const [g, amt] of Object.entries(pm.inputs)) {
          if (!amt || amt <= 0) continue;
          const mg = nation.market[g as GoodId];
          const lp = st.localPrices?.[g as GoodId];
          if (mg?.shortage || lp?.shortage) {
            inputShortages.push(g as GoodId);
            const sev = mg?.shortageSeverity && mg.shortageSeverity > 0 ? mg.shortageSeverity : 0.25;
            if (sev > maxShortage) maxShortage = sev;
          }
        }
        const shortagePenalty = Number(Math.min(0.55, maxShortage * 0.85).toFixed(2));
        const outputMult = 1 - shortagePenalty;
        const eff = b.level * b.occupancy * st.marketAccess;

        let outVal = 0;
        let inVal = 0;
        for (const [g, amt] of Object.entries(pm.outputs)) {
          const lpPrice = st.localPrices?.[g as GoodId]?.price ?? nation.market[g as GoodId]?.currentPrice ?? GOODS[g as GoodId].basePrice;
          outVal += (amt || 0) * eff * outputMult * lpPrice;
        }
        for (const [g, amt] of Object.entries(pm.inputs)) {
          const lpPrice = st.localPrices?.[g as GoodId]?.price ?? nation.market[g as GoodId]?.currentPrice ?? GOODS[g as GoodId].basePrice;
          inVal += (amt || 0) * eff * lpPrice;
        }

        const wageCost = b.level * (def.isGovernmentFunded ? 72 * (b.typeId === 'barracks' ? milWageMult : govWageMult) : 120);
        const weeklyOutputValue = Math.round(outVal * 12);
        const weeklyInputCost = Math.round(inVal * 12);
        const weeklyWages = Math.round(wageCost);
        const profit = weeklyOutputValue - weeklyInputCost - weeklyWages;

        b.jobsTotal = jobsTotal;
        b.jobsFilled = jobsFilled;
        b.weeklyWages = weeklyWages;
        b.weeklyInputCost = weeklyInputCost;
        b.weeklyOutputValue = weeklyOutputValue;
        b.shortagePenalty = shortagePenalty;
        b.inputShortages = inputShortages;
        b.weeklyProfit = profit;

        if (def.isGovernmentFunded) {
          if (b.typeId === 'barracks') {
            milWagesCost += inVal * 2.2 + wageCost;
          } else if (b.typeId === 'construction_sector') {
            if (nation.constructionQueue.length > 0) {
              constructionGoodsCost += inVal * 3.2 + wageCost * 0.9;
            } else {
              govWagesCost += wageCost * 0.35;
            }
          } else {
            govWagesCost += inVal * 2.1 + wageCost;
          }
        } else {
          stateGDP += Math.max(0, outVal * 42 * outputMult - inVal * 14);
          if (profit > 0) {
            capitalistDividends += profit * 0.35;
          } else if (b.subsidized && nation.laws.economy !== 'laissez_faire') {
            subsidiesCost += Math.abs(profit) * 0.6;
          }
        }
      }
      st.gdp = Math.round(stateGDP);
      nationGDP += stateGDP;
    }

    // Trade route profits & tariffs (with Victoria 3 Tariff Stance + Colonial Affairs institution!)
    const inst = { ...DEFAULT_INSTITUTIONS, ...(nation.institutions || {}) };
    nation.institutions = inst;
    const tariffDef = TARIFF_STANCE_DEFS.find((d) => d.id === (nation.tariffStance || 'balanced')) || TARIFF_STANCE_DEFS[1];
    let tariffTotal = 0;
    const baseTariffRate = nation.laws.trade === 'protectionism' ? 0.25 : nation.laws.trade === 'mercantilism' ? 0.15 : 0.04;
    const tariffRate = baseTariffRate * tariffDef.tariffMult;
    for (const tr of nation.tradeRoutes) {
      const partner = nations[tr.partnerId];
      const partnerPrice = partner?.market[tr.goodId]?.currentPrice ?? GOODS[tr.goodId].basePrice;
      const localPrice = nation.market[tr.goodId]?.currentPrice ?? GOODS[tr.goodId].basePrice;
      const spread = tr.direction === 'import' ? localPrice - partnerPrice : partnerPrice - localPrice;
      tr.weeklyProfit = Math.round(Math.max(25, (spread + 6) * tr.volume * 2.2 * tariffDef.tradeVolumeMult));
      tariffTotal += Math.round(tr.volume * localPrice * tariffRate * 1.45 * (1 + (inst.colonial - 1) * 0.12));
    }

    // Apply national modifier multipliers + Consumption Taxes
    const taxLaw = LAWS[nation.laws.taxation];
    const econLaw = LAWS[nation.laws.economy];
    const taxRateMult = [0.6, 0.8, 1.0, 1.25, 1.55][nation.taxLevel - 1];
    const gdpWithMod = Math.round(nationGDP * Math.max(0.4, 1 + modFx.gdpMult));
    const tradeWithMod = Math.round(tariffTotal * Math.max(0.25, 1 + modFx.tradeMult));
    const baseTaxIncome = Math.round(
      (gdpWithMod * 0.0042 + totalPop * 0.00072) *
        taxLaw.taxEfficiency *
        econLaw.taxEfficiency *
        taxRateMult *
        Math.max(0.4, 1 + modFx.taxMult)
    );
    const activeConsumptionTaxes = nation.consumptionTaxes || [];
    const consumptionTaxRevenue = activeConsumptionTaxes.reduce((sum, gid) => {
      const def = CONSUMPTION_TAX_GOODS.find((c) => c.goodId === gid);
      return sum + (def ? Math.round(gdpWithMod * def.revenueFactor) : 0);
    }, 0);
    const taxIncome = baseTaxIncome + consumptionTaxRevenue;
    // Authentic Victoria 3: Gold mines directly boost national minting revenue!
    const goldMintingBonus = Math.round(sell.gold * 42);
    const baseMintingIncome = Math.round(gdpWithMod * 0.00085 + 520);
    const mintingIncome = baseMintingIncome + goldMintingBonus;

    nation.gdp = gdpWithMod;
    nation.population = totalPop;
    nation.radicals = totalRadicals;
    nation.loyalists = totalLoyalists;
    nation.battalions = totalBattalions;
    // Real market-driven military supply fulfillment (%)
    const supplyGoods: GoodId[] = ['arms', 'artillery', 'grain', 'clothes'];
    const supplyRatios = supplyGoods.map((g) => {
      const m = nation.market[g];
      if (!m || m.buyOrders <= 0) return 1;
      return Math.max(0.45, Math.min(1, m.sellOrders / Math.max(1, m.buyOrders * 0.85)));
    });
    const activeMob = nation.mobilizationOptions || [];
    const mobDefs = MOBILIZATION_DEFS.filter((m) => activeMob.includes(m.id));
    const mobCostTotal = mobDefs.reduce((acc, m) => acc + m.weeklyCostPerBat * Math.max(1, totalBattalions), 0);
    const mobOff = mobDefs.reduce((acc, m) => acc + m.offenseBonus, 0);
    const mobDef = mobDefs.reduce((acc, m) => acc + m.defenseBonus, 0);
    const mobSupply = mobDefs.reduce((acc, m) => acc + m.supplyBonus, 0);
    const rawSupplyPct =
      (supplyRatios.reduce((a, b) => a + b, 0) / supplyRatios.length) * 100 + mobSupply;
    const supplyPct = Math.round(Math.max(40, Math.min(100, rawSupplyPct)));
    nation.armySupplyPct = supplyPct;

    const genBonusPct = (nation.commanders || [])
      .filter((c) => c.role === 'general')
      .reduce((mx, c) => Math.max(mx, c.bonusPct), 0);
    const techOffBonus =
      (nation.unlockedTechs.includes('general_staff') ? 8 : 0) +
      (nation.unlockedTechs.includes('rifling') ? 9 : 0) +
      (nation.unlockedTechs.includes('standing_army') ? 5 : 0);
    const techDefBonus =
      (nation.unlockedTechs.includes('trench_works') ? 10 : 0) +
      (nation.unlockedTechs.includes('general_staff') ? 6 : 0) +
      (nation.unlockedTechs.includes('standing_army') ? 5 : 0);
    const supplyMult = 0.65 + (supplyPct / 100) * 0.35;
    nation.armyOffense = Math.max(
      10,
      Math.round((20 + techOffBonus + mobOff + (milWageMult - 1) * 14 + genBonusPct * 0.5) * supplyMult)
    );
    nation.armyDefense = Math.max(
      10,
      Math.round((22 + techDefBonus + mobDef + (milWageMult - 1) * 12 + genBonusPct * 0.35) * supplyMult)
    );
    nation.armyPower = Math.max(
      10,
      Math.round(
        totalBattalionPower *
          milWageMult *
          standingArmyTechMult *
          supplyMult *
          (1 + genBonusPct / 100) *
          (1 + (mobOff + mobDef) * 0.012) *
          Math.max(0.4, 1 + modFx.armyMult)
      )
    );
    const fleetCostTotal = Math.round((nation.flotillas ?? 12) * 38 * milWageMult);
    nation.fleetPower = computeFleetStrength(nation);
    nation.weeklyInnovation = computeWeeklyInnovation(nation, ownedStates);

    nation.baseTaxIncome = baseTaxIncome;
    nation.consumptionTaxIncome = consumptionTaxRevenue;
    nation.taxIncome = taxIncome;
    nation.tariffIncome = tradeWithMod;
    nation.baseMintingIncome = baseMintingIncome;
    nation.goldMintingIncome = goldMintingBonus;
    nation.mintingIncome = mintingIncome;
    nation.weeklyIncome = taxIncome + tradeWithMod + mintingIncome;

    const totalMilCost = milWagesCost + mobCostTotal + fleetCostTotal;
    nation.govWagesExpense = Math.round(govWagesCost);
    nation.milWagesExpense = Math.round(totalMilCost);
    nation.constructionExpense = Math.round(constructionGoodsCost);
    nation.subsidiesExpense = Math.round(subsidiesCost);
    const baseOperatingExpenses = Math.round(govWagesCost + totalMilCost + constructionGoodsCost + subsidiesCost);
    const prelimCredit = computeCreditInfo(nation, nation.weeklyIncome - baseOperatingExpenses);
    const interestExp = prelimCredit.totalDebt > 0
      ? Math.round(prelimCredit.totalDebt * prelimCredit.weeklyRate)
      : 0;
    nation.weeklyInterestExpense = interestExp;
    nation.weeklyExpenses = baseOperatingExpenses + interestExp;

    // Capacities (Bureaucracy & Authority genuinely consumed by institutions, decrees, consumption taxes & IG bolster/suppress!)
    const govLaw = LAWS[nation.laws.governance];
    const laborLaw = LAWS[nation.laws.labor];
    const eduLaw = LAWS[nation.laws.education];
    const uniLevels = ownedStates.reduce(
      (acc, st) => acc + st.buildings.filter((b) => b.typeId === 'university').reduce((s, b) => s + b.level, 0),
      0
    );
    const institutionBurCost = INSTITUTION_DEFS.reduce(
      (sum, d) => sum + Math.max(0, (inst[d.id] || 1) - 1) * d.bureaucracyPerLevel,
      0
    );
    const lawBurCost =
      govLaw.bureaucracyCost +
      econLaw.bureaucracyCost +
      taxLaw.bureaucracyCost +
      laborLaw.bureaucracyCost +
      eduLaw.bureaucracyCost;
    const grossBureaucracy = 80 + ownedStates.length * 18 + uniLevels * 15 + modFx.bureaucracyBonus;
    nation.bureaucracyUsed = Math.round(lawBurCost + institutionBurCost);
    nation.bureaucracy = Math.round(grossBureaucracy - nation.bureaucracyUsed);

    const decreeAuthCost = ownedStates.reduce(
      (sum, st) =>
        sum +
        (st.decrees || []).reduce((ds, did) => ds + (DECREE_DEFS.find((x) => x.id === did)?.authorityCost || 60), 0),
      0
    );
    const taxAuthCost = activeConsumptionTaxes.reduce(
      (sum, gid) => sum + (CONSUMPTION_TAX_GOODS.find((x) => x.goodId === gid)?.authorityCost || 90),
      0
    );
    const igAuthCost = nation.interestGroups.reduce(
      (sum, ig) => sum + (ig.stance && ig.stance !== 'none' ? IG_STANCE_AUTHORITY_COST : 0),
      0
    );
    const grossAuthority = 180 + govLaw.authorityMod + econLaw.authorityMod + laborLaw.authorityMod + modFx.authorityBonus;
    nation.authorityUsed = Math.round(decreeAuthCost + taxAuthCost + igAuthCost);
    nation.authority = Math.round(grossAuthority - nation.authorityUsed);
    nation.legitimacy = computeLegitimacy(nation);

    const techGdpMult =
      1 +
      (nation.unlockedTechs.includes('electrical_generation') ? 0.18 : 0) +
      (nation.unlockedTechs.includes('open_hearth_steel') ? 0.1 : 0) +
      (nation.unlockedTechs.includes('nitroglycerin') ? 0.08 : 0);
    const techAuthBonus = nation.unlockedTechs.includes('nationalism') ? 85 : 0;
    const techPrestigeBonus =
      (nation.unlockedTechs.includes('romanticism') ? 30 : 0) +
      (nation.unlockedTechs.includes('ironclads') ? 40 : 0);
    const centralBankCreditMult = nation.unlockedTechs.includes('central_banking') ? 1.55 : 1.0;

    // Exact population-weighted averages computed directly from the pop groups
    const nationPops = computeNationPops(nation.id, states, nation);
    const popGroupTotal = Math.max(1, nationPops.reduce((acc, p) => acc + p.count, 0));
    const popWeightedSol = nationPops.reduce((acc, p) => acc + p.sol * p.count, 0) / popGroupTotal;
    const popWeightedLit = nationPops.reduce((acc, p) => acc + p.literacy * p.count, 0) / popGroupTotal;
    nation.sol = Number(popWeightedSol.toFixed(1));
    nation.literacy = Number(popWeightedLit.toFixed(1));

    // Phase 3: Link IG clout smoothly to real pop professions & update ideologies/movements/legitimacy
    recalcInterestGroupClout(nation, nationPops, stepPrices ? 0.035 : 0.0);
    nation.legitimacy = computeLegitimacy(nation);
    nation.legitimacyTier = getLegitimacyInfo(nation.legitimacy).tier;
    const movResult = computePoliticalMovements(nation);
    nation.politicalMovements = movResult.movements;
    nation.revolutionRisk = movResult.revolutionRisk;

    nation.authority = Math.round(nation.authority + techAuthBonus);
    nation.gdp = Math.round(nation.gdp * techGdpMult);
    nation.prestige = Math.max(
      10,
      Math.round(
        nation.gdp / 12000 +
          nation.armyPower * 0.25 +
          nation.unlockedTechs.length * 15 +
          40 +
          (inst.colonial - 1) * 28 +
          techPrestigeBonus +
          modFx.prestigeBonus
      )
    );
    nation.maxDebt = Math.max(300_000, Math.round(nation.gdp * 0.65 * centralBankCreditMult));

    // 4. Advanced Economic Telemetry Metrics
    const goodVals = Object.values(nation.market);
    const weightedInflation =
      goodVals.reduce((acc, g) => acc + g.currentPrice / Math.max(1, g.basePrice), 0) /
      Math.max(1, goodVals.length);
    const inflationIndex = Number((weightedInflation * 100).toFixed(1));
    const avgVolatility =
      goodVals.reduce((acc, g) => acc + Math.abs(g.priceDeltaPct), 0) /
      Math.max(1, goodVals.length);
    const exportVal = nation.tradeRoutes
      .filter((tr) => tr.direction === 'export')
      .reduce((acc, tr) => acc + tr.volume * (nation.market[tr.goodId]?.currentPrice || 15), 0);
    const importVal = nation.tradeRoutes
      .filter((tr) => tr.direction === 'import')
      .reduce((acc, tr) => acc + tr.volume * (nation.market[tr.goodId]?.currentPrice || 15), 0);
    const tradeBalance = Math.round((exportVal - importVal) * 2.2);

    const avgMarketAccessPct = Math.round(
      (ownedStates.reduce((acc, s) => acc + s.marketAccess, 0) / Math.max(1, ownedStates.length)) * 100
    );
    const allBuildings = ownedStates.flatMap((s) => s.buildings);
    const avgOccupancyPct = Math.round(
      (allBuildings.reduce((acc, b) => acc + b.occupancy, 0) / Math.max(1, allBuildings.length)) * 100
    );
    const mfgLevels = allBuildings
      .filter((b) => BUILDINGS[b.typeId]?.category === 'manufacturing')
      .reduce((acc, b) => acc + b.level, 0);
    const totalLevels = allBuildings.reduce((acc, b) => acc + b.level, 0);
    const industrialSharePct = Math.round((mfgLevels / Math.max(1, totalLevels)) * 100);
    const finalCredit = computeCreditInfo(nation);
    const totalDebt = finalCredit.totalDebt;
    const debtToGdpPct =
      totalDebt > 0 ? Number(finalCredit.usedCreditPct.toFixed(1)) : 0;
    const weeklyInterest = totalDebt > 0 ? Math.round(totalDebt * finalCredit.weeklyRate) : 0;
    nation.weeklyInterestExpense = weeklyInterest;
    const taxEfficiencyPct = Math.round(
      Math.min(130, taxLaw.taxEfficiency * econLaw.taxEfficiency * Math.max(0.5, 1 + modFx.taxMult) * 100)
    );
    const investmentPoolWeekly = Math.round(Math.max(0, gdpWithMod * 0.00055 * econLaw.investmentPoolRatio));
    const histGdp = nation.econHistory?.gdp || [gdpWithMod];
    const baseGdp = histGdp[0] || gdpWithMod;
    const gdpGrowthPct = Number((((gdpWithMod - baseGdp) / Math.max(1, baseGdp)) * 100).toFixed(2));
    const wealthGapIndex = Number(
      Math.max(1.2, Math.min(4.8, 2.2 + (nation.laws.economy === 'laissez_faire' ? 0.8 : -0.2) + industrialSharePct * 0.015)).toFixed(2)
    );

    nation.econMetrics = {
      inflationIndex,
      gdpPerCapita: Number((gdpWithMod / Math.max(1, totalPop)).toFixed(2)),
      gdpGrowthPct,
      tradeBalance,
      taxEfficiencyPct,
      debtToGdpPct,
      weeklyInterest,
      avgMarketAccessPct,
      avgOccupancyPct,
      industrialSharePct,
      wealthGapIndex,
      investmentPoolWeekly,
      volatilityPct: Number(avgVolatility.toFixed(1)),
    };

    if (!nation.econHistory) {
      nation.econHistory = {
        gdp: [gdpWithMod],
        treasury: [nation.treasury],
        sol: [nation.sol],
        inflation: [inflationIndex],
      };
    }

    // Investment Pool trickle helper stored during tick
    void capitalistDividends;
    void totalConstructionCap;
  }

  // Compute dynamic global world rank (#1..N) across all nations from live prestige & GDP
  const ranked = Object.values(nations).sort((a, b) => b.prestige - a.prestige || b.gdp - a.gdp);
  ranked.forEach((n, idx) => {
    n.worldRank = idx + 1;
  });
}

export function applyWeeklyTick(prev: GameState): GameState {
  // Deep clone mutable portions
  const nations: Record<string, NationData> = structuredClone(prev.nations);
  const states: Record<string, StateData> = structuredClone(prev.states);
  let diplomaticPlays = structuredClone(prev.diplomaticPlays);
  const journalEntries = structuredClone(prev.journalEntries);
  const achievements = structuredClone(prev.achievements || []);
  const notifications = [...prev.notifications];
  let newlyUnlockedTech = prev.newlyUnlockedTech ?? null;
  let justUnlockedTech = false;
  const nextWeek = prev.currentWeek + 1;
  const dateLabel = formatGameDate(nextWeek, prev.language);

  // Only run a pre-tick economy pass on tick 1 (or if an old save lacked initialized metrics);
  // every subsequent tick already ended with recalcAllEconomies(..., { stepPrices: true }).
  if (nextWeek <= 1) {
    recalcAllEconomies(nations, states, { stepPrices: false, diplomaticPlays });
  }

  const statesByOwner = new Map<string, StateData[]>();
  for (const st of Object.values(states)) {
    const arr = statesByOwner.get(st.ownerId);
    if (arr) arr.push(st);
    else statesByOwner.set(st.ownerId, [st]);
  }

  // Process each nation weekly updates
  for (const nation of Object.values(nations)) {
    const ownedStates = statesByOwner.get(nation.id);
    if (!ownedStates || ownedStates.length === 0) continue;

    // 1. Treasury & Investment Pool (interest is already inside nation.weeklyExpenses via weeklyInterestExpense)
    nation.loanBalance = Math.max(0, nation.loanBalance || 0);
    const netBalance = nation.weeklyIncome - nation.weeklyExpenses;
    nation.treasury += netBalance;

    // AI Fiscal Stabilizer: prevent runaway £100M+ idle cash hoards & prevent deep negative overdrafts
    const goldReserveCap = Math.max(250000, (nation.maxDebt || 300000) * 1.15);
    if (nation.id !== prev.playerNationId) {
      if (nation.treasury < -15000 && nextWeek % 4 === 0) {
        if (nation.treasury < -120000 && nation.taxLevel < 5) nation.taxLevel = 5;
        else if (nation.taxLevel < 4) nation.taxLevel = (nation.taxLevel + 1) as TaxLevel;
        if (nation.govWagesLevel > 2) nation.govWagesLevel = (nation.govWagesLevel - 1) as TaxLevel;
      } else if (nation.treasury > goldReserveCap * 0.7 && netBalance > 0 && nextWeek % 12 === 0 && nation.taxLevel > 2) {
        nation.taxLevel = (nation.taxLevel - 1) as TaxLevel;
      }
      // If AI falls deeply negative, issue debt automatically up to credit cap & clamp emergency bankruptcy bailout
      if (nation.treasury < 0) {
        const deficitNeeded = Math.abs(nation.treasury);
        const room = Math.max(0, (nation.maxDebt || 250000) - nation.loanBalance);
        const borrowed = Math.min(deficitNeeded, room);
        if (borrowed > 0) {
          nation.loanBalance += borrowed;
          nation.treasury += borrowed;
        } else if (nation.treasury < -(nation.maxDebt || 250000) * 0.5) {
          // Sovereign restructuring prevents infinite negative spirals
          nation.treasury = Math.round(-(nation.maxDebt || 250000) * 0.25);
          nation.prestige = Math.max(10, nation.prestige - 5);
        }
      }
      // Pay down loans quickly when treasury is healthy
      if (nation.loanBalance > 0 && nation.treasury > 45000) {
        const repay = Math.min(nation.loanBalance, Math.round((nation.treasury - 35000) * 0.35));
        nation.loanBalance -= repay;
        nation.treasury -= repay;
      }
      // Funnel excess gold reserves into private investment pool so cash powers GDP growth
      if (nation.treasury > goldReserveCap) {
        const excess = Math.round((nation.treasury - goldReserveCap) * 0.35);
        nation.treasury -= excess;
        nation.investmentPool += Math.round(excess * 0.6);
      }
    }

    const econLaw = LAWS[nation.laws.economy];
    const poolGain = Math.round(Math.max(0, nation.gdp * 0.00055 * econLaw.investmentPoolRatio));
    nation.investmentPool = Math.min(goldReserveCap, nation.investmentPool + poolGain);

    // Private Investment Pool Auto-Construction
    if (nation.investmentPool >= 28000 && nation.constructionQueue.filter((c) => c.isPrivate).length < 1) {
      const targetState = ownedStates[Math.floor(Math.random() * ownedStates.length)];
      const candidates: BuildingTypeId[] = [
        'textile', 'tooling', 'coal_mine', 'iron_mine', 'sulfur_mine', 'lead_mine', 'gold_mine', 'oil_rig', 'steel_mill', 'furniture_workshop',
      ];
      const chosenType = candidates.find((t) => {
        const def = BUILDINGS[t];
        const req = def.requiresResourceCap;
        if (req) {
          const cap = getStateDepositCap(targetState, req);
          const cur = targetState.buildings.find((b) => b.typeId === t)?.level || 0;
          return cap > 0 && cur < cap;
        }
        return true;
      }) || 'textile';

      const cost = BUILDINGS[chosenType].cost;
      nation.investmentPool -= 25000;
      nation.constructionQueue.push({
        id: `priv_${nextWeek}_${nation.id}`,
        stateId: targetState.id,
        buildingTypeId: chosenType,
        progress: 0,
        totalCost: cost,
        isPrivate: true,
      });
    }

    // 2. Construction Queue Progress (scaled by national modifier constructionMult!)
    const modFx = sumModifierEffects(nation.modifiers);
    const rawConstructionPoints = ownedStates.reduce((acc, st) => {
      const cs = st.buildings.find((b) => b.typeId === 'construction_sector');
      if (!cs) return acc;
      const pm = BUILDINGS.construction_sector.methods[cs.activeMethodIndex] || BUILDINGS.construction_sector.methods[0];
      return acc + (pm.constructionBonus || 8) * cs.level;
    }, 6);
    const constructionPoints = Math.max(3, rawConstructionPoints * (1 + modFx.constructionMult));

    if (nation.constructionQueue.length > 0) {
      const activeItem = nation.constructionQueue[0];
      activeItem.progress += constructionPoints;
      if (activeItem.progress >= activeItem.totalCost) {
        const st = states[activeItem.stateId];
        if (st && st.ownerId === nation.id) {
          const existing = st.buildings.find((b) => b.typeId === activeItem.buildingTypeId);
          if (existing) {
            existing.level += 1;
          } else {
            st.buildings.push({
              typeId: activeItem.buildingTypeId,
              level: 1,
              activeMethodIndex: 0,
              occupancy: 0.92,
              subsidized: BUILDINGS[activeItem.buildingTypeId].isGovernmentFunded ?? false,
              weeklyProfit: 0,
            });
          }
          if (nation.id === prev.playerNationId) {
            const bDef = BUILDINGS[activeItem.buildingTypeId];
            notifications.unshift({
              id: `notif_build_${nextWeek}_${Math.random()}`,
              week: nextWeek,
              dateLabel,
              textAr: `اكتمل بناء ${bDef.nameAr} في ${st.nameAr}`,
              textEn: `Completed ${bDef.nameEn} in ${st.nameEn}`,
              type: 'economy',
            });
          }
        }
        nation.constructionQueue.shift();
      }
    }

    // 3. Pop Growth, Literacy, SoL & Radicalism (with national modifiers, institutions, consumption taxes & state decrees!)
    const eduLaw = LAWS[nation.laws.education];
    const laborLaw = LAWS[nation.laws.labor];
    const inst = { ...DEFAULT_INSTITUTIONS, ...(nation.institutions || {}) };
    const grainCheap = nation.market.grain.priceDeltaPct <= 10;
    const taxPenalty = (nation.taxLevel - 3) * 0.04;
    const consumptionSolDrag = (nation.consumptionTaxes || []).reduce((sum, gid) => {
      const def = CONSUMPTION_TAX_GOODS.find((c) => c.goodId === gid);
      return sum + (def ? def.solPenalty * 0.04 : 0);
    }, 0);
    // Balanced literacy gain (~0.5–1.5%/yr max with diminishing returns above 42% so 1886 lands ~30–78%)
    const baseLitGain = (eduLaw.literacyWeeklyGain + (inst.education - 1) * 0.015) * 0.28 * Math.max(0.4, 1 + modFx.literacyMult);
    const policeRadFactor = Math.max(0.45, 1 - (inst.police - 1) * 0.14);
    const diffProfile = getDifficultyProfile(nation.id);
    const radMult = Math.max(0.35, (1 + modFx.radicalMult) * policeRadFactor * diffProfile.radicalGrowthMult);

    for (const st of ownedStates) {
      const decrees = st.decrees || [];
      const growthBoost = (decrees.includes('greener_grass') ? 1.4 : 1) * (1 + (inst.health - 1) * 0.09);
      // Realistic Victorian population growth (~0.85–1.3%/yr → ~1.5x–1.9x over 50 years)
      const growthRate = 0.00016 * (st.sol > 9 ? 1.12 : 0.88) * growthBoost;
      st.population = Math.round(st.population * (1 + growthRate));

      const litDiminish = Math.max(0.12, 1 - Math.max(0, st.literacy - 42) / 60);
      const litGain = (baseLitGain + (decrees.includes('social_mobility') ? 0.015 : 0)) * litDiminish;
      st.literacy = Number(Math.min(92, Math.max(8, st.literacy + litGain)).toFixed(2));

      const stapleShortageDrag =
        (nation.market.grain?.shortage ? 0.025 : 0) +
        (nation.market.clothes?.shortage ? 0.015 : 0) +
        (nation.market.furniture?.shortage ? 0.01 : 0);

      // Pops move between jobs as buildings grow, earn profit, get subsidized, or suffer shortages
      for (const b of st.buildings) {
        const def = BUILDINGS[b.typeId];
        if (!def) continue;
        const prevJobs = b.jobsFilled ?? Math.round((b.jobsTotal ?? 0) * b.occupancy);
        let targetOcc = 1.0;
        if (def.isGovernmentFunded || b.subsidized) {
          targetOcc = 1.0;
        } else if (b.weeklyProfit < 0) {
          const lossRatio = Math.min(0.6, Math.abs(b.weeklyProfit) / Math.max(200, b.level * 500));
          targetOcc = Math.max(0.35, 0.92 - lossRatio);
        } else if ((b.shortagePenalty || 0) > 0.2) {
          targetOcc = Math.max(0.55, 1 - (b.shortagePenalty || 0) * 0.65);
        }
        const deltaOcc = Math.max(-0.04, Math.min(0.04, (targetOcc - b.occupancy) * 0.25));
        b.occupancy = Number(Math.max(0.25, Math.min(1.0, b.occupancy + deltaOcc)).toFixed(3));
        const newJobs = Math.round((b.jobsTotal ?? 0) * b.occupancy);
        b.weeklyJobDelta = newJobs - prevJobs;
      }

      const solDrift =
        (grainCheap ? 0.012 : -0.015) -
        stapleShortageDrag -
        taxPenalty * 0.2 -
        consumptionSolDrag +
        (laborLaw.id === 'regulatory_bodies' ? 0.008 : 0) +
        (inst.health - 1) * 0.004 +
        (inst.welfare - 1) * 0.006 +
        (decrees.includes('emergency_relief') ? 0.018 : 0);
      st.sol = Number(Math.max(4.5, Math.min(22, st.sol + solDrift)).toFixed(2));

      const stateRadMult = radMult * (decrees.includes('violent_suppression') ? 0.65 : 1);
      if (nation.taxLevel >= 4 || !grainCheap) {
        st.radicals = Math.min(
          Math.round(st.population * 0.4),
          st.radicals + Math.round(st.population * 0.0008 * stateRadMult)
        );
      } else if (nation.taxLevel <= 2 && grainCheap) {
        st.loyalists = Math.min(
          Math.round(st.population * 0.45),
          st.loyalists + Math.round(st.population * 0.0007 * (1 + (inst.welfare - 1) * 0.15))
        );
        st.radicals = Math.max(0, st.radicals - Math.round(st.population * 0.0005));
      }
      if (decrees.includes('emergency_relief')) {
        st.radicals = Math.max(0, st.radicals - Math.round(st.population * 0.00045));
      }
      if (inst.welfare > 1) {
        st.loyalists = Math.min(
          Math.round(st.population * 0.48),
          st.loyalists + Math.round(st.population * 0.00018 * (inst.welfare - 1))
        );
      }

      // Phase 3: Legitimacy tier loyalist/radical drift
      const legInfoSt = getLegitimacyInfo(nation.legitimacy);
      if (legInfoSt.loyalistDrift > 0) {
        st.loyalists = Math.min(
          Math.round(st.population * 0.5),
          st.loyalists + Math.round(st.population * legInfoSt.loyalistDrift)
        );
      }
      if (legInfoSt.radicalDrift > 0) {
        st.radicals = Math.min(
          Math.round(st.population * 0.48),
          st.radicals + Math.round(st.population * legInfoSt.radicalDrift * stateRadMult)
        );
      } else if (legInfoSt.radicalDrift < 0) {
        st.radicals = Math.max(0, st.radicals + Math.round(st.population * legInfoSt.radicalDrift));
      }
    }

    // Weekly IG Bolster / Suppress Clout Drift (normalized back to 100%)
    if (nation.interestGroups.some((g) => g.stance === 'bolster' || g.stance === 'suppress')) {
      nation.interestGroups.forEach((ig) => {
        if (ig.stance === 'bolster') ig.clout = Math.min(60, ig.clout + 0.35);
        else if (ig.stance === 'suppress') ig.clout = Math.max(2, ig.clout - 0.35);
      });
      const sumClout = nation.interestGroups.reduce((s, g) => s + g.clout, 0) || 100;
      nation.interestGroups.forEach((ig) => {
        ig.clout = Number(((ig.clout / sumClout) * 100).toFixed(1));
      });
    }

    // 4. Tech Research (single source of truth matching UI + automatic Research Queue)
    const weeklyInnov = computeWeeklyInnovation(nation, ownedStates);
    nation.weeklyInnovation = weeklyInnov;
    if (nation.activeTechId) {
      nation.techProgress += weeklyInnov;

      const techNode = TECH_TREE.find((t) => t.id === nation.activeTechId);
      if (techNode && nation.techProgress >= techNode.cost) {
        if (!nation.unlockedTechs.includes(techNode.id)) {
          nation.unlockedTechs.push(techNode.id);
        }
        nation.techProgress = 0;
        nation.activeTechId = null;

        // Pop next eligible technology from the Research Queue
        if (Array.isArray(nation.queuedTechIds) && nation.queuedTechIds.length > 0) {
          nation.queuedTechIds = nation.queuedTechIds.filter((qid) => !nation.unlockedTechs.includes(qid));
          const qIdx = nation.queuedTechIds.findIndex((qid) => {
            const qDef = TECH_TREE.find((t) => t.id === qid);
            return Boolean(qDef && qDef.prerequisites.every((p) => nation.unlockedTechs.includes(p)));
          });
          if (qIdx >= 0) {
            nation.activeTechId = nation.queuedTechIds.splice(qIdx, 1)[0];
          }
        }

        if (nation.id === prev.playerNationId) {
          newlyUnlockedTech = { techId: techNode.id, week: nextWeek };
          justUnlockedTech = true;
          notifications.unshift({
            id: `notif_tech_${nextWeek}`,
            week: nextWeek,
            dateLabel,
            textAr: `تم اكتشاف تقنية: ${techNode.nameAr}`,
            textEn: `Technology Researched: ${techNode.nameEn}`,
            type: 'tech',
          });
        } else if (!nation.activeTechId) {
          // AI automatically picks next available tech
          const nextAiTech = TECH_TREE.find(
            (t) => !nation.unlockedTechs.includes(t.id) && t.prerequisites.every((p) => nation.unlockedTechs.includes(p))
          );
          if (nextAiTech) nation.activeTechId = nextAiTech.id;
        }
      }
    } else if (Array.isArray(nation.queuedTechIds) && nation.queuedTechIds.length > 0) {
      nation.queuedTechIds = nation.queuedTechIds.filter((qid) => !nation.unlockedTechs.includes(qid));
      const qIdx = nation.queuedTechIds.findIndex((qid) => {
        const qDef = TECH_TREE.find((t) => t.id === qid);
        return Boolean(qDef && qDef.prerequisites.every((p) => nation.unlockedTechs.includes(p)));
      });
      if (qIdx >= 0) {
        nation.activeTechId = nation.queuedTechIds.splice(qIdx, 1)[0];
      }
    } else if (nation.id !== prev.playerNationId) {
      const nextAiTech = TECH_TREE.find(
        (t) => !nation.unlockedTechs.includes(t.id) && t.prerequisites.every((p) => nation.unlockedTechs.includes(p))
      );
      if (nextAiTech) nation.activeTechId = nextAiTech.id;
    }

    // 4b. Subject Liberty Desire drift based on relative strength & relations
    if (nation.overlordId && nations[nation.overlordId]) {
      const overlord = nations[nation.overlordId];
      const relScore = nation.relations[overlord.id]?.score ?? 0;
      const armyRatio = nation.armyPower / Math.max(1, overlord.armyPower);
      const gdpRatio = nation.gdp / Math.max(1, overlord.gdp);
      const ldDelta =
        (armyRatio > 0.7 ? 0.35 : armyRatio < 0.35 ? -0.18 : 0.05) +
        (gdpRatio > 0.6 ? 0.2 : 0) +
        (relScore < 0 ? 0.2 : relScore > 30 ? -0.25 : 0);
      nation.libertyDesire = Number(Math.max(5, Math.min(100, (nation.libertyDesire ?? 50) + ldDelta)).toFixed(1));
    }

    // 5. Law Enactment Cycle (with Legitimacy Tier speed & Success / Advance / Debate / Stall checkpoints)
    if (nation.activeEnactment) {
      const en = nation.activeEnactment;
      en.weeksElapsed += 1;
      const legInfo = getLegitimacyInfo(nation.legitimacy);
      const tickGain = (9 + (nation.legitimacy / 100) * 6) * legInfo.speedMult;
      en.progress += tickGain;

      if (en.progress >= 100) {
        const roll = Math.random() * 100;
        const debateChance = en.debateChance ?? Math.max(8, 100 - en.successChance - en.stallChance);
        if (roll <= en.successChance) {
          if (en.phase < 3) {
            en.phase = (en.phase + 1) as 1 | 2 | 3;
            en.progress = 0;
            en.lastOutcome = 'success';
          } else {
            // Law Enacted!
            const lawDef = LAWS[en.lawId];
            nation.laws[lawDef.category] = lawDef.id;
            nation.activeEnactment = null;
            for (const ig of nation.interestGroups) {
              const delta = lawDef.igApproval[ig.id] || 0;
              ig.approval = Math.max(-10, Math.min(10, ig.approval + delta));
            }
            if (nation.id === prev.playerNationId) {
              notifications.unshift({
                id: `notif_law_${nextWeek}`,
                week: nextWeek,
                dateLabel,
                textAr: `تم إقرار قانون: ${lawDef.nameAr}`,
                textEn: `Law Enacted: ${lawDef.nameEn}`,
                type: 'politics',
              });
            }
          }
        } else if (roll <= en.successChance + en.stallChance) {
          en.progress = 32;
          en.successChance = Math.max(12, en.successChance - 6);
          en.lastOutcome = 'stall';
        } else if (roll <= en.successChance + en.stallChance + debateChance * 0.55) {
          en.progress = 24;
          en.successChance = Math.min(90, en.successChance + 11);
          en.lastOutcome = 'debate';
        } else {
          en.progress = 42;
          en.successChance = Math.min(90, en.successChance + 15);
          en.lastOutcome = 'advance';
        }
      }
    }

    // 5b. Revolution Risk Crisis Check (real political setback when risk reaches 100%)
    if ((nation.revolutionRisk ?? 0) >= 100 && nextWeek % 4 === 0) {
      nation.legitimacy = Math.max(10, nation.legitimacy - 15);
      nation.revolutionRisk = 65;
      ownedStates.forEach((st) => {
        st.radicals = Math.max(0, Math.round(st.radicals * 0.85));
      });
      if (nation.activeEnactment) {
        nation.activeEnactment.progress = Math.max(0, nation.activeEnactment.progress - 35);
        nation.activeEnactment.lastOutcome = 'stall';
      }
      if (nation.id === prev.playerNationId) {
        notifications.unshift({
          id: `notif_rev_${nextWeek}`,
          week: nextWeek,
          dateLabel,
          textAr: 'أزمة سياسية حادة! تراجعت الشرعية واضطررنا لتقديم تنازلات للمتشددين.',
          textEn: 'Political crisis erupted! Legitimacy dropped after emergency concessions to radicals.',
          type: 'politics',
        });
      }
    }

    // 5c. Autonomous AI Government Reforms & Law Enactment (every ~12–16 weeks per AI nation)
    if (nation.id !== prev.playerNationId) {
      const seedOffset = nation.id.charCodeAt(0) % 7;
      if ((nextWeek + seedOffset) % 14 === 0) {
        // Reform cabinet if legitimacy is low
        if (nation.legitimacy < 60) {
          const outIG = nation.interestGroups
            .filter((g) => !g.inGovernment)
            .sort((a, b) => b.clout - a.clout)[0];
          const weakInIG = nation.interestGroups
            .filter((g) => g.inGovernment)
            .sort((a, b) => a.approval * 2 + a.clout - (b.approval * 2 + b.clout))[0];
          if (outIG) {
            outIG.inGovernment = true;
            if (weakInIG && nation.interestGroups.filter((g) => g.inGovernment).length > 3) {
              weakInIG.inGovernment = false;
            }
            nation.legitimacy = computeLegitimacy(nation);
          }
        }
        // Start enacting a coalition-supported modernizing law if none active
        if (!nation.activeEnactment) {
          const REGRESSIVE_BLOCK: Partial<Record<LawId, LawId[]>> = {
            presidential_republic: ['monarchy'],
            parliamentary_republic: ['monarchy', 'presidential_republic'],
            interventionism: ['traditionalism'],
            laissez_faire: ['traditionalism'],
            free_trade: ['mercantilism', 'protectionism'],
            tenant_farmers: ['serfdom'],
            regulatory_bodies: ['serfdom', 'tenant_farmers'],
            religious_schools: ['no_schools'],
            public_schools: ['no_schools', 'religious_schools'],
            per_capita_tax: ['land_tax'],
            proportional_tax: ['land_tax', 'per_capita_tax'],
            graduated_tax: ['land_tax', 'per_capita_tax', 'proportional_tax'],
          };
          const MODERN_BONUS: Partial<Record<LawId, number>> = {
            public_schools: 20,
            religious_schools: 10,
            tenant_farmers: 16,
            regulatory_bodies: 18,
            interventionism: 14,
            laissez_faire: 14,
            free_trade: 12,
            per_capita_tax: 12,
            proportional_tax: 16,
            graduated_tax: 14,
          };
          const possibleLaws = Object.values(LAWS).filter((l) => {
            const cur = nation.laws[l.category];
            if (cur === l.id) return false;
            if ((REGRESSIVE_BLOCK[cur] || []).includes(l.id)) return false;
            if (l.requiredTech && !nation.unlockedTechs.includes(l.requiredTech)) return false;
            const odds = computeLawEnactmentOdds(nation, l.id);
            return odds.supportClout >= odds.opposeClout && odds.successChance >= 32;
          });
          if (possibleLaws.length > 0) {
            possibleLaws.sort(
              (a, b) =>
                computeLawEnactmentOdds(nation, b.id).successChance +
                (MODERN_BONUS[b.id] || 0) -
                (computeLawEnactmentOdds(nation, a.id).successChance + (MODERN_BONUS[a.id] || 0))
            );
            const chosen = possibleLaws[0];
            const odds = computeLawEnactmentOdds(nation, chosen.id);
            nation.activeEnactment = {
              lawId: chosen.id,
              phase: 1,
              progress: 0,
              successChance: odds.successChance,
              debateChance: odds.debateChance,
              stallChance: odds.stallChance,
              weeksElapsed: 0,
              lastOutcome: null,
            };
          }
        }
      }
    }

    // 6. Active AI Nation Industrialization (scales up when treasury is flush, respects mineral deposit caps!)
    const aiQueueCap = nation.treasury > 150000 ? 2 : 1;
    if (
      nation.id !== prev.playerNationId &&
      nextWeek % 6 === 0 &&
      nation.constructionQueue.length < aiQueueCap &&
      nation.treasury > 35000
    ) {
      const st = ownedStates[Math.floor(Math.random() * ownedStates.length)];
      const aiChoices: BuildingTypeId[] = [
        'coal_mine', 'iron_mine', 'sulfur_mine', 'lead_mine', 'gold_mine', 'oil_rig',
        'steel_mill', 'textile', 'tooling', 'farm', 'furniture_workshop', 'university', 'construction_sector',
      ];
      if (nation.unlockedTechs.includes('railways')) aiChoices.push('railway');
      const validChoices = aiChoices.filter((bt) => {
        const def = BUILDINGS[bt];
        if (!def) return false;
        const req = def.requiresResourceCap;
        if (req) {
          const cap = getStateDepositCap(st, req);
          const cur = st.buildings.find((b) => b.typeId === bt)?.level || 0;
          return cap > 0 && cur < cap;
        }
        return true;
      });
      if (validChoices.length > 0) {
        const pick = validChoices[Math.floor(Math.random() * validChoices.length)];
        nation.constructionQueue.push({
          id: `ai_${nextWeek}_${nation.id}_${nation.constructionQueue.length}`,
          stateId: st.id,
          buildingTypeId: pick,
          progress: 0,
          totalCost: BUILDINGS[pick].cost,
          isPrivate: false,
        });
      }
    }

    // 6b. Autonomous AI Trade, Diplomacy & Strategic War Goals
    if (nation.id !== prev.playerNationId) {
      const aiSeed = nation.id.charCodeAt(0) + nation.id.charCodeAt(nation.id.length - 1);
      // AI Trade: open an import route for its worst shortage good if < 3 routes
      if ((nextWeek + aiSeed) % 12 === 0 && nation.tradeRoutes.length < 3) {
        const worstGood = (Object.keys(GOODS) as GoodId[])
          .filter((g) => {
            const m = nation.market[g];
            return m && m.buyOrders > 8 && m.sellOrders < m.buyOrders * 0.72 && !nation.tradeRoutes.some((r) => r.goodId === g);
          })
          .sort((a, b) => (nation.market[b]?.priceDeltaPct || 0) - (nation.market[a]?.priceDeltaPct || 0))[0];
        if (worstGood) {
          const partner = Object.values(nations).find(
            (n) =>
              n.id !== nation.id &&
              (n.market[worstGood]?.sellOrders || 0) > (n.market[worstGood]?.buyOrders || 0) &&
              !nation.relations[n.id]?.embargo
          );
          if (partner) {
            nation.tradeRoutes.push({
              id: `ai_tr_${nextWeek}_${nation.id}_${worstGood}`,
              goodId: worstGood,
              partnerId: partner.id,
              direction: 'import',
              level: 1,
              volume: 14,
              weeklyProfit: 180,
            });
          }
        }
      }

      // AI Diplomacy: alliances, trade agreements, rivalries, and diplomatic plays
      if ((nextWeek + aiSeed) % 18 === 0) {
        const others = Object.values(nations).filter((o) => o.id !== nation.id && nation.relations[o.id]);
        // Actively improve relations with friendliest non-rival peer to pursue alliances
        const courtTarget = others
          .filter((o) => {
            const rel = nation.relations[o.id];
            return rel && rel.score >= 10 && rel.score < 70 && rel.pact !== 'rivalry' && !rel.embargo;
          })
          .sort((a, b) => (nation.relations[b.id]?.score || 0) - (nation.relations[a.id]?.score || 0))[0];
        if (courtTarget) {
          nation.relations[courtTarget.id].score = Math.min(100, nation.relations[courtTarget.id].score + 6);
          if (courtTarget.relations[nation.id]) {
            courtTarget.relations[nation.id].score = nation.relations[courtTarget.id].score;
          }
        }
        // Form alliance or trade agreement with friendly peer
        const friend = others.find((o) => {
          const rel = nation.relations[o.id];
          if (!rel || rel.embargo) return false;
          if (rel.pact === 'trade_agreement' && rel.score >= 48) return true;
          return rel.score >= 30 && rel.pact === 'none';
        });
        if (friend) {
          const newPact = nation.relations[friend.id].score >= 48 ? 'alliance' : 'trade_agreement';
          nation.relations[friend.id].pact = newPact;
          if (friend.relations[nation.id]) friend.relations[nation.id].pact = newPact;
        }
        // Declare rivalry on hostile peer
        const foe = others.find((o) => {
          const rel = nation.relations[o.id];
          return rel && rel.score <= -25 && rel.pact === 'none';
        });
        if (foe) {
          nation.relations[foe.id].pact = 'rivalry';
          if (foe.relations[nation.id]) foe.relations[nation.id].pact = 'rivalry';
        }
        // Launch opportunistic Diplomatic Play if strong, low infamy, and few global plays
        if (
          diplomaticPlays.length < 3 &&
          nation.infamy < 40 &&
          nation.treasury > 35000 &&
          !diplomaticPlays.some((dp) => dp.initiatorId === nation.id || dp.targetId === nation.id)
        ) {
          const rivalTarget = others.find((o) => {
            const rel = nation.relations[o.id];
            if (!rel || rel.truceUntilWeek > nextWeek) return false;
            if (rel.pact === 'alliance' || rel.pact === 'defensive_pact') return false;
            return rel.score <= -18 && nation.armyPower > o.armyPower * 1.15;
          });
          if (rivalTarget) {
            const targetState = Object.values(states).find(
              (st) => st.ownerId === rivalTarget.id && !st.isCapital
            );
            const wargoal: DiplomaticPlay['wargoal'] = targetState ? 'conquer_state' : 'humiliate';
            diplomaticPlays.push({
              id: `ai_dp_${nextWeek}_${nation.id}_${rivalTarget.id}`,
              initiatorId: nation.id,
              targetId: rivalTarget.id,
              targetStateId: targetState?.id,
              wargoal,
              escalation: 25,
              phase: 'maneuvering',
              initiatorWarSupport: 100,
              targetWarSupport: 100,
              frontProgress: 0,
              mobilizedInitiator: false,
              mobilizedTarget: false,
              weeksActive: 0,
              frontOrderInitiator: 'advance',
              frontOrderTarget: 'defend',
              activeBattle: null,
              battlesWonInitiator: 0,
              battlesWonTarget: 0,
              navalControl: 0,
              navalStrengthInitiator: computeFleetStrength(nation),
              navalStrengthTarget: computeFleetStrength(rivalTarget),
              navalBlockadeActive: null,
              navalBattlesWonInitiator: 0,
              navalBattlesWonTarget: 0,
              initiatorSupporters: [],
              targetSupporters: [],
              secondaryDemands: [],
            });
            nation.infamy += wargoal === 'conquer_state' ? 12 : 6;
            if (rivalTarget.id === prev.playerNationId) {
              notifications.unshift({
                id: `notif_aidp_${nextWeek}_${nation.id}`,
                week: nextWeek,
                dateLabel,
                textAr: `أطلقت ${nation.nameAr} أزمة دبلوماسية ضد دولتك!`,
                textEn: `${nation.nameEn} launched a Diplomatic Play against you!`,
                type: 'diplomacy',
              });
            }
          }
        }
      }
    }
  }

  // 7. Diplomatic Plays & Active Wars
  const resolvedPlayIds: string[] = [];
  for (const play of diplomaticPlays) {
    play.weeksActive += 1;
    const initNation = nations[play.initiatorId];
    const targNation = nations[play.targetId];
    if (!initNation || !targNation) {
      resolvedPlayIds.push(play.id);
      continue;
    }

    if (play.phase === 'maneuvering') {
      const targetDiff = getDifficultyProfile(play.targetId);
      const escGain = Math.round(8 * targetDiff.aiAggressionMult);
      play.escalation = Math.min(100, play.escalation + escGain);
      if (play.escalation >= 50 && !play.mobilizedTarget) {
        play.mobilizedTarget = true;
      }
      if (play.escalation >= 100) {
        play.phase = 'war';
        play.mobilizedInitiator = true;
        play.mobilizedTarget = true;
        play.warGoalControlledBy = 'target';
        if (play.initiatorId === prev.playerNationId || play.targetId === prev.playerNationId) {
          notifications.unshift({
            id: `notif_war_${nextWeek}_${play.id}`,
            week: nextWeek,
            dateLabel,
            textAr: `اندلعت الحرب بين ${initNation.nameAr} و${targNation.nameAr}!`,
            textEn: `War erupted between ${initNation.nameEn} and ${targNation.nameEn}!`,
            type: 'diplomacy',
          });
        }
      }
    } else if (play.phase === 'war') {
      // Ensure an active battle exists on the front line (authentic Victoria 3 battle flow!)
      if (!play.activeBattle) {
        play.activeBattle = createBattleForPlay(play, nations, states, nextWeek);
      }

      const initDiff = getDifficultyProfile(play.initiatorId);
      const targDiff = getDifficultyProfile(play.targetId);
      const initSwayBonus = play.swayedInitiator ? 1.18 : 1.0;
      const targSwayBonus = play.swayedTarget ? 1.18 : 1.0;

      const initPower =
        initNation.armyPower *
        (play.mobilizedInitiator ? 1.15 : 0.7) *
        initSwayBonus *
        (0.85 + Math.random() * 0.3);
      const targPower =
        targNation.armyPower *
        (play.mobilizedTarget ? 1.15 : 0.7) *
        targSwayBonus *
        (0.85 + Math.random() * 0.3);
      const powerDiff = (initPower - targPower) / Math.max(100, initPower + targPower);
      const techBonus =
        (initNation.unlockedTechs.includes('general_staff') ? 1.2 : 1.0) +
        (initNation.unlockedTechs.includes('ironclads') ? 0.1 : 0);

      // Advance the active tactical battle round
      const outcome = stepBattleRound(play.activeBattle, play, nextWeek);
      if (outcome !== 'ongoing') {
        const winnerNameAr = outcome === 'attacker_win' ? initNation.nameAr : targNation.nameAr;
        const winnerNameEn = outcome === 'attacker_win' ? initNation.nameEn : targNation.nameEn;
        if (play.initiatorId === prev.playerNationId || play.targetId === prev.playerNationId) {
          notifications.unshift({
            id: `notif_bat_${nextWeek}_${play.id}`,
            week: nextWeek,
            dateLabel,
            textAr: `انتهت معركة ${play.activeBattle.stateNameAr} بانتصار ${winnerNameAr}!`,
            textEn: `Battle in ${play.activeBattle.stateNameEn} ended: ${winnerNameEn} victorious!`,
            type: 'diplomacy',
          });
        }
        play.activeBattle = null;
      }

      play.frontProgress = Math.max(-100, Math.min(100, play.frontProgress + powerDiff * 14 * techBonus));
      // War goal control tracks who holds the contested objective
      if (play.frontProgress >= 22) play.warGoalControlledBy = 'initiator';
      else if (play.frontProgress <= -18) play.warGoalControlledBy = 'target';
      else play.warGoalControlledBy = 'contested';

      // Real naval strength & weekly sea clash determining coastal blockade!
      const initFleet = computeFleetStrength(initNation);
      const targFleet = computeFleetStrength(targNation);
      play.navalStrengthInitiator = initFleet;
      play.navalStrengthTarget = targFleet;
      const navalDiff = (initFleet - targFleet) / Math.max(10, initFleet + targFleet);
      const prevNaval = play.navalControl ?? 0;
      const nextNaval = Math.max(-100, Math.min(100, prevNaval + navalDiff * 18 + (Math.random() - 0.5) * 8));
      play.navalControl = Number(nextNaval.toFixed(1));
      if (nextNaval >= 25) {
        play.navalBlockadeActive = 'initiator';
        play.navalBattlesWonInitiator = (play.navalBattlesWonInitiator || 0) + (Math.random() < 0.25 ? 1 : 0);
        targNation.treasury -= 1500;
      } else if (nextNaval <= -25) {
        play.navalBlockadeActive = 'target';
        play.navalBattlesWonTarget = (play.navalBattlesWonTarget || 0) + (Math.random() < 0.25 ? 1 : 0);
        initNation.treasury -= 1500;
      } else {
        play.navalBlockadeActive = null;
      }

      // Victoria 3 War Support ticking: occupation %, war goal control, naval blockade, casualties/battles, debt, radicalism, and 1836 difficulty
      const initDebtDrag = initNation.treasury < 0 ? 1.4 : 0;
      const targDebtDrag = targNation.treasury < 0 ? 1.4 : 0;
      const initRadDrag = Math.min(2.2, (initNation.radicals / Math.max(1, initNation.population)) * 12);
      const targRadDrag = Math.min(2.2, (targNation.radicals / Math.max(1, targNation.population)) * 12);
      const targBlockade =
        (play.navalBlockadeActive === 'initiator' ? 1.8 : 0) +
        (initNation.unlockedTechs.includes('ironclads') ? 0.9 : 0);
      const initBlockade =
        (play.navalBlockadeActive === 'target' ? 1.8 : 0) +
        (targNation.unlockedTechs.includes('ironclads') ? 0.9 : 0);

      const targDecay =
        ((play.frontProgress > 0 ? 3.2 + play.frontProgress * 0.065 : 1.0) +
          (play.warGoalControlledBy === 'initiator' ? 2.4 : 0) +
          targDebtDrag +
          targRadDrag +
          targBlockade) *
        targDiff.warExhaustionMult;
      const initDecay =
        ((play.frontProgress < 0 ? 3.2 + Math.abs(play.frontProgress) * 0.065 : 1.0) +
          (play.warGoalControlledBy === 'target' ? 1.8 : 0) +
          initDebtDrag +
          initRadDrag +
          initBlockade) *
        initDiff.warExhaustionMult;

      play.targetWarSupport = Number(Math.max(-100, play.targetWarSupport - targDecay).toFixed(1));
      play.initiatorWarSupport = Number(Math.max(-100, play.initiatorWarSupport - initDecay).toFixed(1));

      const applyTruce = (a: NationData, b: NationData, weeks = 260) => {
        if (a.relations[b.id]) a.relations[b.id].truceUntilWeek = nextWeek + weeks;
        if (b.relations[a.id]) b.relations[a.id].truceUntilWeek = nextWeek + weeks;
      };

      // Auto-enforce War Goal when War Support hits -100 (7-year decisive truce)
      if (play.targetWarSupport <= -100) {
        if (play.wargoal === 'conquer_state' && play.targetStateId && states[play.targetStateId]) {
          states[play.targetStateId].ownerId = play.initiatorId;
          states[play.targetStateId].isCapital = false;
        } else if (play.wargoal === 'open_market') {
          targNation.laws.trade = 'free_trade';
          initNation.prestige += 45;
        } else if (play.wargoal === 'humiliate') {
          initNation.prestige += 65;
          targNation.prestige = Math.max(20, targNation.prestige - 50);
        }
        // Enforce any secondary demands added by the initiator
        for (const sd of play.secondaryDemands || []) {
          if (sd.side === 'initiator') {
            if (sd.wargoal === 'conquer_state' && sd.targetStateId && states[sd.targetStateId]) {
              states[sd.targetStateId].ownerId = play.initiatorId;
            } else if (sd.wargoal === 'open_market') {
              targNation.laws.trade = 'free_trade';
            } else if (sd.wargoal === 'humiliate') {
              initNation.prestige += 25;
              targNation.prestige = Math.max(15, targNation.prestige - 20);
            }
          }
        }
        applyTruce(initNation, targNation, 364);
        notifications.unshift({
          id: `notif_peace_${nextWeek}_${play.id}`,
          week: nextWeek,
          dateLabel,
          textAr: `انتصار حاسم لـ${initNation.nameAr} ضد ${targNation.nameAr} وتوقيع معاهدة سلام (هدنة 7 سنوات)!`,
          textEn: `Decisive victory for ${initNation.nameEn} over ${targNation.nameEn}! Peace & 7-year truce signed.`,
          type: 'diplomacy',
        });
        resolvedPlayIds.push(play.id);
      } else if (play.initiatorWarSupport <= -100) {
        targNation.prestige += 45;
        initNation.prestige = Math.max(15, initNation.prestige - 25);
        applyTruce(initNation, targNation, 364);
        notifications.unshift({
          id: `notif_peace_def_${nextWeek}_${play.id}`,
          week: nextWeek,
          dateLabel,
          textAr: `استسلمت ${initNation.nameAr} لصالح ${targNation.nameAr} (هدنة 7 سنوات).`,
          textEn: `${initNation.nameEn} capitulated to ${targNation.nameEn} (7-year truce).`,
          type: 'diplomacy',
        });
        resolvedPlayIds.push(play.id);
      }
    }
  }
  diplomaticPlays = diplomaticPlays.filter((p) => !resolvedPlayIds.includes(p.id));

  // 8. Journal Entries evaluation for player
  const playerNation = nations[prev.playerNationId];
  const playerStates = Object.values(states).filter((s) => s.ownerId === prev.playerNationId);
  if (playerNation) {
    for (const je of journalEntries) {
      if (je.completed) continue;
      if (je.id === 'je_industrialize') {
        const hasHeavyIndustry = playerStates.some((s) =>
          s.buildings.some((b) => b.typeId === 'steel_mill' || b.typeId === 'motor_works')
        );
        je.progress = Math.min(100, (hasHeavyIndustry ? 50 : 15) + Math.min(50, Math.round(playerNation.gdp / 60000)));
        if (hasHeavyIndustry && playerNation.gdp > 1800000) {
          je.completed = true;
          je.progress = 100;
          playerNation.prestige += 50;
          playerNation.investmentPool += 25000;
        }
      } else if (je.id === 'je_railways') {
        const hasTech = playerNation.unlockedTechs.includes('railways');
        const hasRail = playerStates.some((s) => s.buildings.some((b) => b.typeId === 'railway'));
        je.progress = (hasTech ? 50 : 0) + (hasRail ? 50 : 0);
        if (hasTech && hasRail) {
          je.completed = true;
          je.progress = 100;
          playerNation.prestige += 40;
        }
      } else if (je.id === 'je_education') {
        const isPublic = playerNation.laws.education === 'public_schools';
        je.progress = Math.min(100, Math.round((playerNation.literacy / 45) * 100));
        if (playerNation.literacy >= 45 || isPublic) {
          je.completed = true;
          je.progress = 100;
          playerNation.prestige += 25;
        }
      }
    }
  }

  // 8b. Achievements Evaluation (including curing Sick Man of Europe, Serfdom, Sakoku, etc.!)
  if (playerNation) {
    const hasRail = playerStates.some((s) => s.buildings.some((b) => b.typeId === 'railway' && b.level > 0));
    const hasSteel = playerStates.some((s) => s.buildings.some((b) => b.typeId === 'steel_mill' && b.level > 0));
    const hasToolOrMotor = playerStates.some((s) =>
      s.buildings.some((b) => (b.typeId === 'tooling' || b.typeId === 'motor_works') && b.level > 0)
    );
    const hasUni = playerStates.some((s) => s.buildings.some((b) => b.typeId === 'university' && b.level > 0));
    const hasPact = Object.values(playerNation.relations).some(
      (r) => r.pact === 'trade_agreement' || r.pact === 'defensive_pact' || r.pact === 'alliance'
    );

    const completeAch = (ach: (typeof achievements)[number], extra?: () => void) => {
      ach.completed = true;
      ach.progress = 100;
      extra?.();
      notifications.unshift({
        id: `notif_ach_${nextWeek}_${ach.id}`,
        week: nextWeek,
        dateLabel,
        textAr: `🏆 إنجاز محقق: ${ach.titleAr}`,
        textEn: `🏆 Achievement Unlocked: ${ach.titleEn}`,
        type: 'politics',
      });
    };

    for (const ach of achievements) {
      if (ach.completed) continue;
      switch (ach.id) {
        case 'ach_tur_tanzimat': {
          const litPct = Math.min(100, (playerNation.literacy / 35) * 100);
          ach.progress = Math.round(Math.min(100, (hasSteel || hasUni ? 50 : 15) + litPct * 0.5));
          if (playerNation.literacy >= 35 || ((hasSteel || hasUni) && playerNation.laws.economy !== 'traditionalism')) {
            completeAch(ach, () => {
              playerNation.modifiers = [
                ...(playerNation.modifiers || []).filter((m) => m.id !== 'sick_man_of_europe'),
                structuredClone(REFORMED_MODIFIERS.tanzimat_reborn),
              ];
              playerNation.treasury += 80000;
            });
          }
          break;
        }
        case 'ach_egy_sovereign': {
          ach.progress = Math.round(
            Math.min(100, Math.max((playerNation.gdp / 1_800_000) * 100, (playerNation.armyPower / 140) * 100))
          );
          if (playerNation.gdp >= 1_800_000 || playerNation.armyPower >= 140) {
            completeAch(ach, () => {
              playerNation.modifiers = [
                ...(playerNation.modifiers || []).filter((m) => m.id !== 'ottoman_suzerainty'),
                structuredClone(REFORMED_MODIFIERS.sovereign_egypt),
              ];
              playerNation.treasury += 100000;
            });
          }
          break;
        }
        case 'ach_gbr_golden':
          ach.progress = Math.round(
            Math.min(100, (Math.min(1, playerNation.gdp / 6_000_000) * 50) + (Math.min(1, playerNation.literacy / 60) * 50))
          );
          if (playerNation.gdp >= 6_000_000 && playerNation.literacy >= 60) {
            completeAch(ach, () => {
              playerNation.treasury += 150000;
              playerNation.prestige += 120;
            });
          }
          break;
        case 'ach_pru_iron_blood':
          ach.progress = Math.round(
            Math.min(100, (Math.min(1, playerNation.armyPower / 220) * 65) + (hasSteel ? 35 : 0))
          );
          if (playerNation.armyPower >= 220 && hasSteel) {
            completeAch(ach, () => {
              playerNation.modifiers = [
                ...(playerNation.modifiers || []),
                structuredClone(REFORMED_MODIFIERS.german_empire_spirit),
              ];
              playerNation.treasury += 90000;
            });
          }
          break;
        case 'ach_fra_belle_epoque':
          ach.progress = Math.round(
            Math.min(100, (Math.min(1, playerNation.sol / 12.5) * 50) + (Math.min(1, playerNation.unlockedTechs.length / 6) * 50))
          );
          if (playerNation.sol >= 12.5 && playerNation.unlockedTechs.length >= 6) {
            completeAch(ach, () => {
              playerNation.treasury += 110000;
              playerNation.prestige += 90;
            });
          }
          break;
        case 'ach_aus_danube':
          ach.progress = Math.round(
            Math.min(100, (Math.min(1, playerNation.gdp / 2_800_000) * 65) + (hasRail ? 35 : 0))
          );
          if (playerNation.gdp >= 2_800_000 && hasRail) {
            completeAch(ach, () => {
              playerNation.treasury += 95000;
              playerNation.prestige += 80;
            });
          }
          break;
        case 'ach_rus_emancipate':
          ach.progress = playerNation.laws.labor !== 'serfdom' ? 100 : playerNation.activeEnactment?.lawId === 'tenant_farmers' ? 60 : 10;
          if (playerNation.laws.labor !== 'serfdom') {
            completeAch(ach, () => {
              playerNation.modifiers = [
                ...(playerNation.modifiers || []).filter((m) => m.id !== 'serfdom_burden'),
                structuredClone(REFORMED_MODIFIERS.emancipated_russia),
              ];
              playerNation.treasury += 100000;
            });
          }
          break;
        case 'ach_usa_transcontinental':
          ach.progress = Math.round(
            Math.min(
              100,
              (playerNation.unlockedTechs.includes('railways') ? 45 : 0) + Math.min(55, (playerNation.gdp / 3_500_000) * 55)
            )
          );
          if (playerNation.unlockedTechs.includes('railways') && playerNation.gdp >= 3_500_000) {
            completeAch(ach, () => {
              playerNation.treasury += 130000;
              playerNation.prestige += 100;
            });
          }
          break;
        case 'ach_jap_meiji':
          ach.progress = Math.round(
            Math.min(100, (Math.min(1, playerNation.unlockedTechs.length / 5) * 65) + (hasSteel ? 35 : 0))
          );
          if (playerNation.unlockedTechs.length >= 5 || hasSteel) {
            completeAch(ach, () => {
              playerNation.modifiers = [
                ...(playerNation.modifiers || []).filter((m) => m.id !== 'sakoku_isolation'),
                structuredClone(REFORMED_MODIFIERS.meiji_restoration),
              ];
              playerNation.treasury += 90000;
            });
          }
          break;
        case 'ach_first_railway':
          ach.progress = hasRail ? 100 : playerNation.unlockedTechs.includes('railways') ? 50 : 10;
          if (hasRail) completeAch(ach, () => { playerNation.treasury += 35000; playerNation.prestige += 40; });
          break;
        case 'ach_gdp_2m':
          ach.progress = Math.round(Math.min(100, (playerNation.gdp / 2_500_000) * 100));
          if (playerNation.gdp >= 2_500_000) completeAch(ach, () => { playerNation.treasury += 50000; playerNation.prestige += 45; });
          break;
        case 'ach_gdp_5m':
          ach.progress = Math.round(Math.min(100, (playerNation.gdp / 5_000_000) * 100));
          if (playerNation.gdp >= 5_000_000) completeAch(ach, () => { playerNation.treasury += 120000; playerNation.prestige += 95; });
          break;
        case 'ach_treasury_300k':
          ach.progress = Math.round(Math.max(0, Math.min(100, (playerNation.treasury / 300_000) * 100)));
          if (playerNation.treasury >= 300_000) completeAch(ach, () => { playerNation.prestige += 35; });
          break;
        case 'ach_treasury_1m':
          ach.progress = Math.round(Math.max(0, Math.min(100, (playerNation.treasury / 1_000_000) * 100)));
          if (playerNation.treasury >= 1_000_000) completeAch(ach, () => { playerNation.prestige += 80; });
          break;
        case 'ach_heavy_industry':
          ach.progress = (hasSteel ? 50 : 0) + (hasToolOrMotor ? 50 : 0);
          if (hasSteel && hasToolOrMotor) completeAch(ach, () => { playerNation.treasury += 45000; playerNation.prestige += 40; });
          break;
        case 'ach_literacy_45':
          ach.progress = Math.round(Math.min(100, (playerNation.literacy / 45) * 100));
          if (playerNation.literacy >= 45) completeAch(ach, () => { playerNation.treasury += 25000; playerNation.prestige += 35; });
          break;
        case 'ach_literacy_65':
          ach.progress = Math.round(Math.min(100, (playerNation.literacy / 65) * 100));
          if (playerNation.literacy >= 65) completeAch(ach, () => { playerNation.treasury += 60000; playerNation.prestige += 70; });
          break;
        case 'ach_sol_12':
          ach.progress = Math.round(Math.min(100, (playerNation.sol / 12.0) * 100));
          if (playerNation.sol >= 12.0) completeAch(ach, () => { playerNation.prestige += 55; });
          break;
        case 'ach_tech_5':
          ach.progress = Math.round(Math.min(100, (playerNation.unlockedTechs.length / 5) * 100));
          if (playerNation.unlockedTechs.length >= 5) completeAch(ach, () => { playerNation.treasury += 40000; playerNation.prestige += 45; });
          break;
        case 'ach_army_180':
          ach.progress = Math.round(Math.min(100, (playerNation.armyPower / 180) * 100));
          if (playerNation.armyPower >= 180) completeAch(ach, () => { playerNation.prestige += 60; });
          break;
        case 'ach_diplomat':
          ach.progress = hasPact ? 100 : 10;
          if (hasPact) completeAch(ach, () => { playerNation.treasury += 30000; playerNation.prestige += 45; });
          break;
        case 'ach_trade_network':
          ach.progress = Math.round(Math.min(100, (playerNation.tradeRoutes.length / 3) * 100));
          if (playerNation.tradeRoutes.length >= 3) completeAch(ach, () => { playerNation.treasury += 40000; playerNation.prestige += 40; });
          break;
      }
    }
  }

  // 9. Historical / Dynamic Event Triggers
  let activeEvent = prev.activeEvent;
  const triggeredEventIds = [...prev.triggeredEventIds];
  if (!activeEvent) {
    const nextEvent = EVENT_DEFINITIONS.find(
      (ev) =>
        nextWeek >= ev.minWeek &&
        !triggeredEventIds.includes(ev.id) &&
        (!ev.nationId || ev.nationId === prev.playerNationId)
    );
    if (nextEvent) {
      activeEvent = {
        id: nextEvent.id,
        titleAr: nextEvent.titleAr,
        titleEn: nextEvent.titleEn,
        descAr: nextEvent.descAr,
        descEn: nextEvent.descEn,
        imageUrl: nextEvent.imageUrl,
        choices: nextEvent.choices,
      };
      triggeredEventIds.push(nextEvent.id);
    }
  }

  // Final economy pass: STEP prices gradually from updated buildings, pops, construction & wars!
  recalcAllEconomies(nations, states, { stepPrices: true, diplomaticPlays });

  // Append rolling sparkline history (every 2 weeks, capped at 24 points for crisp, lightweight charts)
  if (nextWeek % 2 === 0 || nextWeek <= 2) {
    for (const nation of Object.values(nations)) {
      const h = nation.econHistory || { gdp: [], treasury: [], sol: [], inflation: [] };
      const pushCap = (arr: number[], val: number) => {
        arr.push(val);
        if (arr.length > 24) arr.shift();
      };
      pushCap(h.gdp, nation.gdp);
      pushCap(h.treasury, nation.treasury);
      pushCap(h.sol, nation.sol);
      pushCap(h.inflation, nation.econMetrics?.inflationIndex ?? 100);
      nation.econHistory = h;
    }
  }

  // Check 1936 Game End (week 5200)
  const gameOver = nextWeek >= 5200;

  return {
    ...prev,
    currentWeek: nextWeek,
    isPaused: activeEvent || justUnlockedTech ? true : prev.isPaused,
    nations,
    states,
    diplomaticPlays,
    journalEntries,
    achievements,
    activeEvent,
    newlyUnlockedTech,
    triggeredEventIds,
    notifications: notifications.slice(0, 35),
    gameOver,
  };
}

export function resolveEventChoice(state: GameState, eventId: string, choiceId: string): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  const p = nations[state.playerNationId];
  if (!p) return { ...state, activeEvent: null };

  if (eventId === 'ev_industrial_boom') {
    if (choiceId === 'support_industry') {
      p.investmentPool += 25000;
      p.prestige += 30;
      const ind = p.interestGroups.find((ig) => ig.id === 'industrialists');
      if (ind) ind.approval = Math.min(10, ind.approval + 3);
    } else {
      const pb = p.interestGroups.find((ig) => ig.id === 'petite_bourgeoisie');
      if (pb) pb.approval = Math.min(10, pb.approval + 2);
      Object.values(states)
        .filter((s) => s.ownerId === p.id)
        .forEach((s) => {
          s.radicals = Math.max(0, Math.round(s.radicals * 0.8));
        });
    }
  } else if (eventId === 'ev_parliament_crisis') {
    if (choiceId === 'side_reformers') {
      const intel = p.interestGroups.find((ig) => ig.id === 'intelligentsia');
      const land = p.interestGroups.find((ig) => ig.id === 'landowners');
      if (intel) intel.approval = Math.min(10, intel.approval + 3);
      if (land) land.approval = Math.max(-10, land.approval - 2);
      if (p.activeEnactment) {
        p.activeEnactment.successChance = Math.min(95, p.activeEnactment.successChance + 12);
      }
    } else {
      const land = p.interestGroups.find((ig) => ig.id === 'landowners');
      if (land) land.approval = Math.min(10, land.approval + 3);
      p.authority += 25;
      p.treasury += 15000;
    }
  } else if (eventId === 'ev_diplomatic_congress') {
    if (choiceId === 'commercial_charter') {
      p.prestige += 40;
      p.treasury += 30000;
      Object.values(p.relations).forEach((rel) => {
        rel.score = Math.min(100, rel.score + 12);
      });
    } else {
      p.prestige += 60;
      p.infamy += 5;
      const af = p.interestGroups.find((ig) => ig.id === 'armed_forces');
      if (af) af.approval = Math.min(10, af.approval + 3);
    }
  } else {
    // Helper shortcuts for nation-specific events
    const bumpIG = (id: string, delta: number) => {
      const ig = p.interestGroups.find((g) => g.id === id);
      if (ig) ig.approval = Math.max(-10, Math.min(10, ig.approval + delta));
    };
    const cutRadicals = (factor: number) => {
      Object.values(states)
        .filter((s) => s.ownerId === p.id)
        .forEach((s) => {
          s.radicals = Math.max(0, Math.round(s.radicals * factor));
        });
    };
    const boostLaw = (delta: number) => {
      if (p.activeEnactment) {
        p.activeEnactment.successChance = Math.min(95, p.activeEnactment.successChance + delta);
      }
    };
    const boostSol = (delta: number) => {
      Object.values(states)
        .filter((s) => s.ownerId === p.id)
        .forEach((s) => {
          s.sol = Number((s.sol + delta).toFixed(1));
        });
    };
    const boostRel = (targetIds: string[], delta: number) => {
      targetIds.forEach((tid) => {
        if (p.relations[tid]) p.relations[tid].score = Math.min(100, p.relations[tid].score + delta);
      });
    };

    switch (choiceId) {
      case 'egy_expand_arsenal':
        p.prestige += 45; p.armyPower += 12; p.investmentPool += 20000; p.treasury -= 15000; break;
      case 'egy_cotton_focus':
        p.treasury += 35000; bumpIG('landowners', 2); break;
      case 'egy_stand_firm':
        p.prestige += 55; bumpIG('armed_forces', 3); p.infamy += 6; break;
      case 'egy_seek_accord':
        p.treasury += 30000; boostRel(['gbr', 'fra'], 18); break;
      case 'tur_proclaim_tanzimat':
        p.literacy = Math.min(98, p.literacy + 3); boostLaw(15); bumpIG('intelligentsia', 3); break;
      case 'tur_keep_order':
        p.authority += 30; bumpIG('devout', 3); p.treasury += 18000; break;
      case 'tur_fortify_straits':
        p.prestige += 40; p.armyPower += 14; p.treasury -= 10000; break;
      case 'tur_british_pact':
        p.treasury += 28000; boostRel(['gbr'], 20); break;
      case 'gbr_repeal_corn':
        p.investmentPool += 40000; cutRadicals(0.75); bumpIG('industrialists', 3); break;
      case 'gbr_protect_lords':
        p.treasury += 30000; bumpIG('landowners', 3); break;
      case 'gbr_grand_fair':
        p.prestige += 75; p.literacy = Math.min(98, p.literacy + 3); p.investmentPool += 25000; break;
      case 'gbr_export_push':
        p.treasury += 50000; boostRel(['fra', 'usa', 'pru'], 12); break;
      case 'fra_build_paris':
        p.prestige += 60; cutRadicals(0.75); boostSol(0.4); break;
      case 'fra_industrial_fund':
        p.investmentPool += 35000; bumpIG('industrialists', 2); break;
      case 'fra_concede_vote':
        boostLaw(15); bumpIG('intelligentsia', 3); cutRadicals(0.78); break;
      case 'fra_hold_throne':
        p.authority += 30; bumpIG('armed_forces', 3); break;
      case 'pru_unify_market':
        p.prestige += 50; p.investmentPool += 30000; p.treasury += 25000; break;
      case 'pru_military_staff':
        p.armyPower += 16; bumpIG('armed_forces', 3); break;
      case 'pru_adopt_krupp':
        p.armyPower += 22; p.prestige += 40; p.treasury -= 15000; break;
      case 'pru_export_steel':
        p.treasury += 40000; p.investmentPool += 20000; break;
      case 'aus_fund_danube':
        p.investmentPool += 30000; p.prestige += 30; cutRadicals(0.8); break;
      case 'aus_tax_tolls':
        p.treasury += 35000; bumpIG('landowners', 2); break;
      case 'aus_compromise':
        cutRadicals(0.65); boostLaw(12); bumpIG('intelligentsia', 3); break;
      case 'aus_imperial_firm':
        p.authority += 35; p.armyPower += 12; bumpIG('armed_forces', 3); break;
      case 'rus_favor_reform':
        p.literacy = Math.min(98, p.literacy + 4); boostLaw(15); cutRadicals(0.8); break;
      case 'rus_back_nobles':
        p.treasury += 40000; bumpIG('landowners', 3); break;
      case 'rus_build_line':
        p.prestige += 45; p.investmentPool += 30000; p.armyPower += 12; break;
      case 'rus_save_gold':
        p.treasury += 30000; p.authority += 25; break;
      case 'usa_gold_boom':
        p.treasury += 50000; p.investmentPool += 25000; p.prestige += 35; break;
      case 'usa_frontier_edu':
        p.literacy = Math.min(98, p.literacy + 4); cutRadicals(0.82); break;
      case 'usa_telegraph_net':
        p.prestige += 50; p.literacy = Math.min(98, p.literacy + 3); bumpIG('industrialists', 3); break;
      case 'usa_open_tariffs':
        p.treasury += 35000; boostRel(['gbr', 'fra', 'jap'], 12); break;
      case 'jap_open_modernize':
        p.literacy = Math.min(98, p.literacy + 5); p.investmentPool += 25000; p.prestige += 40; break;
      case 'jap_fortify_bay':
        p.armyPower += 15; bumpIG('armed_forces', 3); break;
      case 'jap_meiji_leap':
        p.prestige += 60; p.investmentPool += 30000; p.literacy = Math.min(98, p.literacy + 4); break;
      case 'jap_merchant_guilds':
        p.treasury += 40000; bumpIG('industrialists', 2); break;
    }
  }

  recalcAllEconomies(nations, states);
  return {
    ...state,
    nations,
    states,
    activeEvent: null,
  };
}

export function computeLawEnactmentOdds(nation: NationData, lawId: LawId): {
  successChance: number;
  debateChance: number;
  stallChance: number;
  supportClout: number;
  opposeClout: number;
  difficultyMod: number;
} {
  const lawDef = LAWS[lawId];
  let supportClout = 0;
  let opposeClout = 0;
  for (const ig of nation.interestGroups) {
    const stance = lawDef.igApproval[ig.id] || 0;
    if (stance > 0) supportClout += ig.clout * (ig.inGovernment ? 1.4 : 0.8);
    if (stance < 0) opposeClout += ig.clout * (ig.inGovernment ? 1.2 : 0.9);
  }
  const diff = getDifficultyProfile(nation.id);
  let successChance = Math.max(
    10,
    Math.min(82, Math.round(28 + supportClout * 0.88 - opposeClout * 0.4 + nation.legitimacy * 0.14 + diff.enactmentFriction))
  );
  let stallChance = Math.max(
    6,
    Math.min(58, Math.round(16 + opposeClout * 0.58 - Math.min(0, diff.enactmentFriction) * 0.4))
  );
  // Guarantee debateChance >= 8 and success + debate + stall = 100
  if (successChance + stallChance > 92) {
    const excess = successChance + stallChance - 92;
    const stallTrim = Math.min(excess, Math.max(0, stallChance - 6));
    stallChance -= stallTrim;
    successChance = Math.max(10, successChance - (excess - stallTrim));
  }
  const debateChance = Math.max(8, 100 - successChance - stallChance);
  return {
    successChance,
    debateChance,
    stallChance,
    supportClout: Number(supportClout.toFixed(1)),
    opposeClout: Number(opposeClout.toFixed(1)),
    difficultyMod: diff.enactmentFriction,
  };
}

export function startLawEnactment(state: GameState, lawId: LawId): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  const lawDef = LAWS[lawId];
  if (!p || !lawDef) return state;

  const odds = computeLawEnactmentOdds(p, lawId);

  p.activeEnactment = {
    lawId,
    phase: 1,
    progress: 0,
    successChance: odds.successChance,
    debateChance: odds.debateChance,
    stallChance: odds.stallChance,
    weeksElapsed: 0,
    lastOutcome: null,
  };

  return { ...state, nations };
}

export function suppressPoliticalMovement(state: GameState, movementId: string): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p || !p.politicalMovements) return state;
  const mov = p.politicalMovements.find((m) => m.id === movementId);
  if (!mov) return state;
  for (const ig of p.interestGroups) {
    if (mov.supportingIgIds.includes(ig.id)) {
      ig.stance = 'suppress';
      ig.approval = Math.max(-10, ig.approval - 1);
    }
  }
  recalcAllEconomies(nations, state.states, { stepPrices: false, diplomaticPlays: state.diplomaticPlays });
  return { ...state, nations };
}

export function launchDiplomaticPlay(
  state: GameState,
  targetNationId: string,
  wargoal: 'conquer_state' | 'open_market' | 'humiliate',
  targetStateId?: string
): GameState {
  const existing = state.diplomaticPlays.find(
    (dp) =>
      (dp.initiatorId === state.playerNationId && dp.targetId === targetNationId) ||
      (dp.targetId === state.playerNationId && dp.initiatorId === targetNationId)
  );
  if (existing) return state;

  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  const targ = nations[targetNationId];
  let brokeTruce = false;
  if (p) {
    const rel = p.relations[targetNationId];
    if (rel && rel.truceUntilWeek > state.currentWeek) {
      brokeTruce = true;
      p.infamy += 28;
      p.prestige = Math.max(10, p.prestige - 25);
      rel.truceUntilWeek = 0;
      if (targ?.relations[p.id]) targ.relations[p.id].truceUntilWeek = 0;
    }
    p.infamy += wargoal === 'conquer_state' ? 14 : 6;
    if (rel) {
      rel.score = Math.max(-100, rel.score - (brokeTruce ? 50 : 35));
    }
  }

  const newPlay: DiplomaticPlay = {
    id: `dp_${state.currentWeek}_${targetNationId}`,
    initiatorId: state.playerNationId,
    targetId: targetNationId,
    targetStateId,
    wargoal,
    escalation: 25,
    phase: 'maneuvering',
    initiatorWarSupport: 100,
    targetWarSupport: 100,
    frontProgress: 0,
    mobilizedInitiator: false,
    mobilizedTarget: false,
    weeksActive: 0,
    frontOrderInitiator: 'advance',
    frontOrderTarget: 'defend',
    activeBattle: null,
    battlesWonInitiator: 0,
    battlesWonTarget: 0,
    navalControl: 0,
    navalStrengthInitiator: p ? computeFleetStrength(p) : 12,
    navalStrengthTarget: targ ? computeFleetStrength(targ) : 12,
    navalBlockadeActive: null,
    navalBattlesWonInitiator: 0,
    navalBattlesWonTarget: 0,
  };

  return {
    ...state,
    nations,
    diplomaticPlays: [...state.diplomaticPlays, newPlay],
    notifications: brokeTruce
      ? [
          {
            id: `notif_truce_break_${state.currentWeek}_${targetNationId}`,
            week: state.currentWeek,
            dateLabel: formatGameDate(state.currentWeek, state.language),
            textAr: `خرقتَ الهدنة مع ${targ?.nameAr || targetNationId}! (+28 سمعة سيئة، -25 هيبة).`,
            textEn: `Truce broken with ${targ?.nameEn || targetNationId}! (+28 Infamy, -25 Prestige).`,
            type: 'diplomacy' as const,
          },
          ...state.notifications,
        ].slice(0, 35)
      : state.notifications,
  };
}

/** Immediately escalate a diplomatic crisis into open war and spawn an active Battle view! */
export function escalatePlayToWar(state: GameState, playId: string): GameState {
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  dp.escalation = 100;
  dp.phase = 'war';
  dp.mobilizedInitiator = true;
  dp.mobilizedTarget = true;
  if (!dp.activeBattle) {
    dp.activeBattle = createBattleForPlay(dp, state.nations, state.states, state.currentWeek);
  }
  return { ...state, diplomaticPlays };
}

/** Change tactical order on a war front (Advance / Defend / Stand Fast) */
export function setPlayFrontOrder(state: GameState, playId: string, order: FrontOrder): GameState {
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  if (dp.initiatorId === state.playerNationId) {
    dp.frontOrderInitiator = order;
  } else {
    dp.frontOrderTarget = order;
  }
  if (dp.activeBattle) {
    if (dp.activeBattle.attackerId === state.playerNationId) {
      dp.activeBattle.attackerOffense = Math.max(
        15,
        dp.activeBattle.attackerOffense + (order === 'advance' ? 4 : order === 'defend' ? -2 : 0)
      );
    } else {
      dp.activeBattle.defenderDefense = Math.max(
        15,
        dp.activeBattle.defenderDefense + (order === 'defend' ? 4 : order === 'advance' ? -2 : 0)
      );
    }
  }
  return { ...state, diplomaticPlays };
}

/** Spend treasury to send fresh battalions & morale directly into an ongoing battle */
export function reinforcePlayBattle(state: GameState, playId: string): GameState {
  const nations = structuredClone(state.nations);
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  const player = nations[state.playerNationId];
  if (!dp || !player) return state;
  if (!dp.activeBattle) {
    dp.activeBattle = createBattleForPlay(dp, nations, state.states, state.currentWeek);
  }
  const b = dp.activeBattle;
  player.treasury -= 18000;
  if (b.attackerId === player.id) {
    b.attackerCurrent += 5;
    b.attackerUnits.infantry += 3;
    b.attackerUnits.artillery += 1;
    b.attackerUnits.cavalry += 1;
    b.attackerMorale = Math.min(100, b.attackerMorale + 20);
    b.progress = Math.min(95, b.progress + 10);
    b.log.unshift({
      id: `log_reinf_${Date.now()}`,
      week: state.currentWeek,
      textAr: `وصلت تعزيزات جديدة (+5 كتائب) إلى ${b.attackerGeneralAr}!`,
      textEn: `Fresh reinforcements (+5 battalions) arrived for ${b.attackerGeneralEn}!`,
      tone: 'attacker',
    });
  } else {
    b.defenderCurrent += 5;
    b.defenderUnits.infantry += 3;
    b.defenderUnits.artillery += 1;
    b.defenderUnits.cavalry += 1;
    b.defenderMorale = Math.min(100, b.defenderMorale + 20);
    b.progress = Math.max(-95, b.progress - 10);
    b.log.unshift({
      id: `log_reinf_${Date.now()}`,
      week: state.currentWeek,
      textAr: `وصلت تعزيزات جديدة (+5 كتائب) إلى ${b.defenderGeneralAr}!`,
      textEn: `Fresh reinforcements (+5 battalions) arrived for ${b.defenderGeneralEn}!`,
      tone: 'defender',
    });
  }
  return { ...state, nations, diplomaticPlays };
}

/** Execute an immediate decisive skirmish volley in an active battle */
export function triggerBattleVolley(state: GameState, playId: string): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  let diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  if (dp.phase !== 'war') {
    dp.phase = 'war';
    dp.escalation = 100;
    dp.mobilizedInitiator = true;
    dp.mobilizedTarget = true;
  }
  if (!dp.activeBattle) {
    dp.activeBattle = createBattleForPlay(dp, nations, states, state.currentWeek);
  }
  const outcome = stepBattleRound(dp.activeBattle, dp, state.currentWeek);
  if (outcome !== 'ongoing') {
    dp.activeBattle = null;
  }
  return { ...state, nations, states, diplomaticPlays };
}

/** Toggle a Victoria 3 State Decree on a player-owned province */
export function toggleStateDecree(state: GameState, stateId: string, decreeId: DecreeId): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  const st = states[stateId];
  if (!st || st.ownerId !== state.playerNationId) return state;
  const list = st.decrees ? [...st.decrees] : [];
  if (list.includes(decreeId)) {
    st.decrees = list.filter((d) => d !== decreeId);
  } else {
    st.decrees = [...list, decreeId];
  }
  recalcAllEconomies(nations, states);
  return { ...state, nations, states };
}

/** Raise or lower a Victoria 3 Government Institution (Level 1..5) */
export function adjustInstitutionLevel(state: GameState, instId: InstitutionId, delta: 1 | -1): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  const inst = { ...DEFAULT_INSTITUTIONS, ...(p.institutions || {}) };
  inst[instId] = Math.max(1, Math.min(5, (inst[instId] || 1) + delta));
  p.institutions = inst;
  recalcAllEconomies(nations, state.states);
  return { ...state, nations };
}

/** Toggle a Victoria 3 Authority-funded Consumption Tax on a staple/luxury good */
export function toggleConsumptionTax(state: GameState, goodId: GoodId): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  const cur = p.consumptionTaxes ? [...p.consumptionTaxes] : [];
  p.consumptionTaxes = cur.includes(goodId) ? cur.filter((g) => g !== goodId) : [...cur, goodId];
  recalcAllEconomies(nations, state.states);
  return { ...state, nations };
}

/** Switch Market-Wide Tariff Policy (Protect Domestic / Balanced / Encourage Exports) */
export function setTariffStance(state: GameState, stance: TariffStance): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  p.tariffStance = stance;
  recalcAllEconomies(nations, state.states);
  return { ...state, nations };
}

/** Bolster or Suppress an Interest Group using Authority */
export function setInterestGroupStance(
  state: GameState,
  igId: InterestGroupId,
  stance: 'none' | 'bolster' | 'suppress'
): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  const ig = p?.interestGroups.find((g) => g.id === igId);
  if (!p || !ig) return state;
  ig.stance = ig.stance === stance ? 'none' : stance;
  recalcAllEconomies(nations, state.states);
  return { ...state, nations };
}

/** Calculate realistic naval fleet combat strength from dynamic flotillas, admirals & naval techs */
export function computeFleetStrength(nation: NationData): number {
  const baseFlotillas = nation.flotillas ?? PLAYABLE_NATION_META[nation.id]?.flotillas ?? 12;
  const admBonusPct = (nation.commanders || [])
    .filter((c) => c.role === 'admiral')
    .reduce((mx, c) => Math.max(mx, c.bonusPct), 0);
  const techMult =
    1 +
    (nation.unlockedTechs.includes('paddle_steamers') ? 0.25 : 0) +
    (nation.unlockedTechs.includes('steam_ships') ? 0.35 : 0) +
    (nation.unlockedTechs.includes('ironclads') ? 0.55 : 0) +
    (nation.unlockedTechs.includes('bessemer_process') ? 0.15 : 0);
  return Math.max(6, Math.round(baseFlotillas * techMult * (1 + admBonusPct / 100)));
}

/** Human-readable truce duration remaining (years & months) */
export function formatTruceRemaining(weeksLeft: number, lang: Language): string {
  const clamped = Math.max(1, Math.round(weeksLeft));
  const years = Math.floor(clamped / 52);
  const months = Math.floor((clamped % 52) / 4.33);
  if (lang === 'ar') {
    if (years > 0 && months > 0) return `${years} س و ${months} ش`;
    if (years > 0) return `${years} س`;
    return `${Math.max(1, months)} ش`;
  }
  if (years > 0 && months > 0) return `${years}y ${months}m`;
  if (years > 0) return `${years}y`;
  return `${Math.max(1, months)}m`;
}

/** Calculate authentic Victoria 3 Peace Acceptance likelihood (0..100%) for the opposing power */
export function computePeaceAcceptance(
  play: DiplomaticPlay,
  playerNationId: string,
  nations: Record<string, NationData>,
  mode: 'enforce' | 'white' = 'enforce'
): number {
  const isInitiator = play.initiatorId === playerNationId;
  const enemySupport = isInitiator ? play.targetWarSupport : play.initiatorWarSupport;
  const ourSupport = isInitiator ? play.initiatorWarSupport : play.targetWarSupport;
  const enemyId = isInitiator ? play.targetId : play.initiatorId;
  const enemy = nations[enemyId];
  const ourProgress = isInitiator ? play.frontProgress : -play.frontProgress;
  const enemyWins = isInitiator ? (play.battlesWonTarget || 0) : (play.battlesWonInitiator || 0);
  const ourWins = isInitiator ? (play.battlesWonInitiator || 0) : (play.battlesWonTarget || 0);
  const holdsGoal =
    (isInitiator && play.warGoalControlledBy === 'initiator') ||
    (!isInitiator && play.warGoalControlledBy === 'target');
  const blockadeBonus =
    (isInitiator && play.navalBlockadeActive === 'initiator') ||
    (!isInitiator && play.navalBlockadeActive === 'target')
      ? 14
      : (isInitiator && play.navalBlockadeActive === 'target') ||
        (!isInitiator && play.navalBlockadeActive === 'initiator')
      ? -12
      : 0;
  const whiteBonus = mode === 'white' ? 22 : 0;
  const debtPenalty = enemy && enemy.treasury < 0 ? 18 : 0;
  const raw =
    48 +
    (ourSupport - enemySupport) * 0.42 +
    ourProgress * 0.35 +
    (ourWins - enemyWins) * 7 +
    (holdsGoal ? 16 : -10) +
    blockadeBonus +
    whiteBonus +
    debtPenalty -
    enemySupport * 0.3;
  return Math.max(2, Math.min(100, Math.round(raw)));
}

/** Sway an international backer or apply diplomatic leverage during a Play or War */
export function swayDiplomaticPlay(state: GameState, playId: string): GameState {
  const nations = structuredClone(state.nations);
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  const player = nations[state.playerNationId];
  if (!dp || !player) return state;
  const isInitiator = dp.initiatorId === player.id;
  if (isInitiator && dp.swayedInitiator) return state;
  if (!isInitiator && dp.swayedTarget) return state;

  player.treasury -= 20000;
  player.prestige += 12;
  if (isInitiator) {
    dp.swayedInitiator = true;
    dp.initiatorWarSupport = Math.min(100, dp.initiatorWarSupport + 18);
    dp.targetWarSupport = Math.max(-100, dp.targetWarSupport - 12);
    dp.frontProgress = Math.min(100, dp.frontProgress + 8);
  } else {
    dp.swayedTarget = true;
    dp.targetWarSupport = Math.min(100, dp.targetWarSupport + 18);
    dp.initiatorWarSupport = Math.max(-100, dp.initiatorWarSupport - 12);
    dp.frontProgress = Math.max(-100, dp.frontProgress - 8);
  }

  return {
    ...state,
    nations,
    diplomaticPlays,
    notifications: [
      {
        id: `notif_sway_${state.currentWeek}_${playId}`,
        week: state.currentWeek,
        dateLabel: formatGameDate(state.currentWeek, state.language),
        textAr: `نجحت ${player.nameAr} في كسب تأييد دبلوماسي دولي وتعزيز دعم الحرب!`,
        textEn: `${player.nameEn} swayed foreign backing, boosting War Support and leverage!`,
        type: 'diplomacy' as const,
      },
      ...state.notifications,
    ].slice(0, 35),
  };
}

/** Back down from a maneuvering diplomatic play to avoid war (with 5-year truce) */
export function backDownPlay(state: GameState, playId: string): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  const dp = state.diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  const initNation = nations[dp.initiatorId];
  const targNation = nations[dp.targetId];
  if (initNation && targNation) {
    if (initNation.relations[targNation.id]) initNation.relations[targNation.id].truceUntilWeek = state.currentWeek + 260;
    if (targNation.relations[initNation.id]) targNation.relations[initNation.id].truceUntilWeek = state.currentWeek + 260;
  }
  const backingOut = nations[state.playerNationId];
  if (backingOut) {
    backingOut.prestige = Math.max(10, backingOut.prestige - 25);
  }
  recalcAllEconomies(nations, states);
  return {
    ...state,
    nations,
    states,
    diplomaticPlays: state.diplomaticPlays.filter((p) => p.id !== playId),
    notifications: [
      {
        id: `notif_backdown_${state.currentWeek}_${playId}`,
        week: state.currentWeek,
        dateLabel: formatGameDate(state.currentWeek, state.language),
        textAr: 'تم التراجع الدبلوماسي وتفادي الحرب مقابل فقدان جزء من الهيبة (هدنة 5 سنوات).',
        textEn: 'Backed down from the Diplomatic Play to avoid war (5-year truce signed).',
        type: 'diplomacy' as const,
      },
      ...state.notifications,
    ].slice(0, 35),
  };
}

/** Propose Peace in an active war based on Victoria 3 War Score acceptance % (White Peace = 3y truce, Enforce = 5y truce) */
export function proposePeace(
  state: GameState,
  playId: string,
  mode: 'white' | 'enforce' = 'enforce'
): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  const acceptance = computePeaceAcceptance(dp, state.playerNationId, nations, mode);
  const initNation = nations[dp.initiatorId];
  const targNation = nations[dp.targetId];
  const isInitiator = dp.initiatorId === state.playerNationId;
  const threshold = mode === 'white' ? 50 : 55;
  const truceWeeks = mode === 'white' ? 156 : 260;
  const truceYears = mode === 'white' ? 3 : 5;

  if (acceptance >= threshold) {
    if (initNation && targNation) {
      if (mode === 'enforce' && isInitiator && dp.frontProgress >= 18) {
        if (dp.wargoal === 'conquer_state' && dp.targetStateId && states[dp.targetStateId]) {
          states[dp.targetStateId].ownerId = dp.initiatorId;
          states[dp.targetStateId].isCapital = false;
        } else if (dp.wargoal === 'open_market') {
          targNation.laws.trade = 'free_trade';
          initNation.prestige += 40;
        } else if (dp.wargoal === 'humiliate') {
          initNation.prestige += 55;
          targNation.prestige = Math.max(15, targNation.prestige - 45);
        }
      } else {
        // White peace
        if (initNation) initNation.prestige += 10;
        if (targNation) targNation.prestige += 10;
      }
      if (initNation.relations[targNation.id]) initNation.relations[targNation.id].truceUntilWeek = state.currentWeek + truceWeeks;
      if (targNation.relations[initNation.id]) targNation.relations[initNation.id].truceUntilWeek = state.currentWeek + truceWeeks;
    }
    recalcAllEconomies(nations, states);
    return {
      ...state,
      nations,
      states,
      diplomaticPlays: diplomaticPlays.filter((p) => p.id !== playId),
      notifications: [
        {
          id: `notif_peace_ok_${state.currentWeek}_${playId}`,
          week: state.currentWeek,
          dateLabel: formatGameDate(state.currentWeek, state.language),
          textAr:
            mode === 'white'
              ? `تم توقيع سلام أبيض بنسبة قبول ${acceptance}% (هدنة ${truceYears} سنوات)!`
              : `قَبِل الخصم معاهدة السلام بنسبة قبول ${acceptance}% (هدنة ${truceYears} سنوات)!`,
          textEn:
            mode === 'white'
              ? `White Peace accepted (${acceptance}% acceptance) — ${truceYears}-year truce signed!`
              : `Peace treaty accepted (${acceptance}% acceptance) — ${truceYears}-year truce signed!`,
          type: 'diplomacy' as const,
        },
        ...state.notifications,
      ].slice(0, 35),
    };
  }

  // Peace rejected
  dp.lastPeaceRejectWeek = state.currentWeek;
  return {
    ...state,
    diplomaticPlays,
    notifications: [
      {
        id: `notif_peace_no_${state.currentWeek}_${playId}`,
        week: state.currentWeek,
        dateLabel: formatGameDate(state.currentWeek, state.language),
        textAr: `رفض الخصم عرض السلام (نسبة القبول ${acceptance}% — واصل التقدم أو أحكم الحصار البحري).`,
        textEn: `Enemy rejected the peace offer (${acceptance}% acceptance — press the front or naval blockade).`,
        type: 'diplomacy' as const,
      },
      ...state.notifications,
    ].slice(0, 35),
  };
}

/** Capitulate immediately in an unwinnable war (ends bleeding with a 5-year truce) */
export function capitulateWar(state: GameState, playId: string): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  const dp = state.diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  const initNation = nations[dp.initiatorId];
  const targNation = nations[dp.targetId];
  const isTarget = dp.targetId === state.playerNationId;

  if (initNation && targNation) {
    if (isTarget) {
      if (dp.wargoal === 'conquer_state' && dp.targetStateId && states[dp.targetStateId]) {
        states[dp.targetStateId].ownerId = dp.initiatorId;
        states[dp.targetStateId].isCapital = false;
      } else if (dp.wargoal === 'open_market') {
        targNation.laws.trade = 'free_trade';
      } else if (dp.wargoal === 'humiliate') {
        targNation.prestige = Math.max(15, targNation.prestige - 45);
        initNation.prestige += 55;
      }
    } else {
      initNation.prestige = Math.max(15, initNation.prestige - 35);
      targNation.prestige += 35;
    }
    if (initNation.relations[targNation.id]) initNation.relations[targNation.id].truceUntilWeek = state.currentWeek + 260;
    if (targNation.relations[initNation.id]) targNation.relations[initNation.id].truceUntilWeek = state.currentWeek + 260;
  }
  recalcAllEconomies(nations, states);
  return {
    ...state,
    nations,
    states,
    diplomaticPlays: state.diplomaticPlays.filter((p) => p.id !== playId),
    notifications: [
      {
        id: `notif_cap_${state.currentWeek}_${playId}`,
        week: state.currentWeek,
        dateLabel: formatGameDate(state.currentWeek, state.language),
        textAr: 'تم الاستسلام وإيقاف نزيف الحرب وتوقيع هدنة لمدة 5 سنوات.',
        textEn: 'Capitulated to stop war losses and signed a 5-year truce.',
        type: 'diplomacy' as const,
      },
      ...state.notifications,
    ].slice(0, 35),
  };
}

// ── PHASE 4: Technology Queue, Mobilization, Recruitment, Commanders, Diplomacy Depth ──

export function queueTech(state: GameState, techId: string): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  if (p.unlockedTechs.includes(techId) || p.activeTechId === techId) return state;
  const q = Array.isArray(p.queuedTechIds) ? [...p.queuedTechIds] : [];
  if (!q.includes(techId)) q.push(techId);
  p.queuedTechIds = q;
  return { ...state, nations };
}

export function removeQueuedTech(state: GameState, techId: string): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  p.queuedTechIds = (p.queuedTechIds || []).filter((id) => id !== techId);
  return { ...state, nations };
}

export function toggleMobilizationOption(state: GameState, optionId: string): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  const cur = Array.isArray(p.mobilizationOptions) ? [...p.mobilizationOptions] : [];
  p.mobilizationOptions = cur.includes(optionId) ? cur.filter((id) => id !== optionId) : [...cur, optionId];
  recalcAllEconomies(nations, state.states, { stepPrices: false, diplomaticPlays: state.diplomaticPlays });
  return { ...state, nations };
}

export function recruitUnit(state: GameState, kind: 'battalion' | 'flotilla'): GameState {
  const nations = structuredClone(state.nations);
  const states = structuredClone(state.states);
  const p = nations[state.playerNationId];
  if (!p) return state;
  const cost = kind === 'battalion' ? 18000 : 22000;
  if (p.treasury < cost) return state;
  p.treasury -= cost;

  if (kind === 'flotilla') {
    p.flotillas = (p.flotillas ?? PLAYABLE_NATION_META[p.id]?.flotillas ?? 12) + 4;
  } else {
    const owned = Object.values(states).filter((s) => s.ownerId === p.id);
    const cap = owned.find((s) => s.isCapital) || owned[0];
    if (!cap) return state;
    const barracks = cap.buildings.find((b) => b.typeId === 'barracks');
    if (barracks) {
      barracks.level += 1;
    } else {
      cap.buildings.push({
        typeId: 'barracks',
        level: 1,
        activeMethodIndex: 0,
        occupancy: 1,
        subsidized: true,
        weeklyProfit: 0,
      });
    }
  }
  recalcAllEconomies(nations, states, { stepPrices: false, diplomaticPlays: state.diplomaticPlays });
  return {
    ...state,
    nations,
    states,
    notifications: [
      {
        id: `notif_rec_${state.currentWeek}_${kind}_${Math.random()}`,
        week: state.currentWeek,
        dateLabel: formatGameDate(state.currentWeek, state.language),
        textAr: kind === 'flotilla' ? 'تم تدشين 4 أساطيل بحرية جديدة!' : 'تم تجنيد 4 كتائب مشاة جديدة في العاصمة!',
        textEn: kind === 'flotilla' ? 'Launched 4 new naval flotillas!' : 'Recruited 4 new infantry battalions in the capital!',
        type: 'diplomacy' as const,
      },
      ...state.notifications,
    ].slice(0, 35),
  };
}

export function recruitCommander(state: GameState, role: 'general' | 'admiral'): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p) return state;
  const cost = 12000;
  if (p.treasury < cost) return state;
  p.treasury -= cost;
  const list = Array.isArray(p.commanders) ? [...p.commanders] : createDefaultCommanders(p.id);
  const pool = role === 'general' ? NATION_GENERALS[p.id] || [] : NATION_ADMIRALS[p.id] || [];
  const pick = pool[list.length % Math.max(1, pool.length)] || {
    ar: role === 'general' ? 'قائد ميداني' : 'أمير بحر',
    en: role === 'general' ? 'Field Commander' : 'Fleet Admiral',
  };
  const bonusPct = 8 + (list.length % 4) * 3;
  list.push({
    id: `cmd_${role}_${state.currentWeek}_${list.length}`,
    nameAr: pick.ar,
    nameEn: pick.en,
    role,
    traitAr: role === 'general' ? 'خبير تكتيك' : 'خبير ملاحة وحصار',
    traitEn: role === 'general' ? 'Tactical Master' : 'Naval Tactician',
    bonusPct,
  });
  p.commanders = list;
  recalcAllEconomies(nations, state.states, { stepPrices: false, diplomaticPlays: state.diplomaticPlays });
  return { ...state, nations };
}

export function setRivalry(state: GameState, targetNationId: string): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  const t = nations[targetNationId];
  if (!p || !t || !p.relations[targetNationId]) return state;
  const rel = p.relations[targetNationId];
  const removing = rel.pact === 'rivalry';
  rel.pact = removing ? 'none' : 'rivalry';
  rel.score = removing ? Math.min(100, rel.score + 10) : Math.max(-100, rel.score - 25);
  if (t.relations[p.id]) {
    t.relations[p.id].pact = removing ? 'none' : 'rivalry';
    t.relations[p.id].score = rel.score;
  }
  recalcAllEconomies(nations, state.states, { stepPrices: false, diplomaticPlays: state.diplomaticPlays });
  return { ...state, nations };
}

export function toggleEmbargo(state: GameState, targetNationId: string): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  const t = nations[targetNationId];
  if (!p || !t || !p.relations[targetNationId]) return state;
  const rel = p.relations[targetNationId];
  rel.embargo = !rel.embargo;
  if (rel.embargo) {
    rel.score = Math.max(-100, rel.score - 18);
    p.tradeRoutes = p.tradeRoutes.filter((tr) => tr.partnerId !== targetNationId);
  }
  if (t.relations[p.id]) t.relations[p.id].embargo = rel.embargo;
  recalcAllEconomies(nations, state.states, { stepPrices: false, diplomaticPlays: state.diplomaticPlays });
  return { ...state, nations };
}

export function declareIndependence(state: GameState): GameState {
  const nations = structuredClone(state.nations);
  const p = nations[state.playerNationId];
  if (!p || !p.overlordId) return state;
  const overlordId = p.overlordId;
  const overlord = nations[overlordId];
  p.overlordId = null;
  p.libertyDesire = 0;
  if (p.relations[overlordId]) {
    p.relations[overlordId].subjectStatus = 'none';
    p.relations[overlordId].score = Math.max(-100, p.relations[overlordId].score - 45);
  }
  if (overlord?.relations[p.id]) {
    overlord.relations[p.id].subjectStatus = 'none';
    overlord.relations[p.id].score = Math.max(-100, overlord.relations[p.id].score - 45);
  }
  p.prestige += 35;
  p.infamy += 10;
  const newPlay: DiplomaticPlay = {
    id: `dp_indep_${state.currentWeek}_${p.id}`,
    initiatorId: p.id,
    targetId: overlordId,
    wargoal: 'humiliate',
    escalation: 45,
    phase: 'maneuvering',
    initiatorWarSupport: 100,
    targetWarSupport: 100,
    frontProgress: 0,
    mobilizedInitiator: true,
    mobilizedTarget: false,
    weeksActive: 0,
    frontOrderInitiator: 'advance',
    frontOrderTarget: 'defend',
    activeBattle: null,
    battlesWonInitiator: 0,
    battlesWonTarget: 0,
    navalControl: 0,
    navalStrengthInitiator: computeFleetStrength(p),
    navalStrengthTarget: overlord ? computeFleetStrength(overlord) : 12,
    navalBlockadeActive: null,
    navalBattlesWonInitiator: 0,
    navalBattlesWonTarget: 0,
    initiatorSupporters: [],
    targetSupporters: [],
    secondaryDemands: [],
  };
  recalcAllEconomies(nations, state.states, { stepPrices: false, diplomaticPlays: [...state.diplomaticPlays, newPlay] });
  return {
    ...state,
    nations,
    diplomaticPlays: [...state.diplomaticPlays, newPlay],
    notifications: [
      {
        id: `notif_indep_${state.currentWeek}`,
        week: state.currentWeek,
        dateLabel: formatGameDate(state.currentWeek, state.language),
        textAr: `أعلنت ${p.nameAr} استقلالها الكامل عن ${overlord?.nameAr || overlordId}!`,
        textEn: `${p.nameEn} declared full independence from ${overlord?.nameEn || overlordId}!`,
        type: 'diplomacy' as const,
      },
      ...state.notifications,
    ].slice(0, 35),
  };
}

export function addSecondaryDemand(
  state: GameState,
  playId: string,
  wargoal: 'conquer_state' | 'open_market' | 'humiliate',
  targetStateId?: string
): GameState {
  const nations = structuredClone(state.nations);
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  const p = nations[state.playerNationId];
  if (!dp || !p) return state;
  const side: 'initiator' | 'target' = dp.initiatorId === p.id ? 'initiator' : 'target';
  const list = Array.isArray(dp.secondaryDemands) ? dp.secondaryDemands : [];
  if (list.some((d) => d.side === side && d.wargoal === wargoal && d.targetStateId === targetStateId)) {
    return state;
  }
  list.push({ side, wargoal, targetStateId });
  dp.secondaryDemands = list;
  p.infamy += wargoal === 'conquer_state' ? 8 : 3;
  return { ...state, nations, diplomaticPlays };
}

export function supportPlaySide(
  state: GameState,
  playId: string,
  side: 'initiator' | 'target',
  supporterId: string
): GameState {
  const diplomaticPlays = structuredClone(state.diplomaticPlays);
  const dp = diplomaticPlays.find((p) => p.id === playId);
  if (!dp) return state;
  dp.initiatorSupporters = (dp.initiatorSupporters || []).filter((id) => id !== supporterId);
  dp.targetSupporters = (dp.targetSupporters || []).filter((id) => id !== supporterId);
  if (side === 'initiator') dp.initiatorSupporters.push(supporterId);
  else dp.targetSupporters.push(supporterId);
  return { ...state, diplomaticPlays };
}


