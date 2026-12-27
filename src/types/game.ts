export type Language = 'en' | 'ar' | 'zh' | 'es';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface NationalModifierEffects {
  gdpMult?: number; // e.g. 0.15 = +15%, -0.18 = -18%
  taxMult?: number;
  armyMult?: number;
  bureaucracyBonus?: number;
  authorityBonus?: number;
  prestigeBonus?: number;
  constructionMult?: number;
  literacyMult?: number;
  tradeMult?: number;
  radicalMult?: number;
}

export interface NationalModifier {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  category: 'positive' | 'negative' | 'neutral';
  icon: string;
  effects: NationalModifierEffects;
}

export interface Achievement {
  id: string;
  category: 'nation' | 'economy' | 'society' | 'military' | 'diplomacy';
  nationId?: string; // If set, specific to this country
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: string;
  progress: number; // 0 to 100
  completed: boolean;
  rewardTextAr: string;
  rewardTextEn: string;
}

export type GoodId =
  | 'grain'
  | 'wood'
  | 'coal'
  | 'iron'
  | 'sulfur'
  | 'lead'
  | 'gold'
  | 'oil'
  | 'tools'
  | 'steel'
  | 'engines'
  | 'clothes'
  | 'furniture'
  | 'paper'
  | 'arms'
  | 'artillery';

export type GoodCategory = 'staple' | 'industrial' | 'luxury_military';

export interface GoodDef {
  id: GoodId;
  nameAr: string;
  nameEn: string;
  category: GoodCategory;
  basePrice: number;
  symbol: string;
}

export type BuildingTypeId =
  | 'farm'
  | 'logging'
  | 'coal_mine'
  | 'iron_mine'
  | 'sulfur_mine'
  | 'lead_mine'
  | 'gold_mine'
  | 'oil_rig'
  | 'tooling'
  | 'steel_mill'
  | 'motor_works'
  | 'textile'
  | 'furniture_workshop'
  | 'paper_mill'
  | 'arms_factory'
  | 'artillery_foundry'
  | 'construction_sector'
  | 'university'
  | 'barracks'
  | 'railway';

export interface ProductionMethod {
  id: string;
  nameAr: string;
  nameEn: string;
  requiredTech?: string;
  inputs: Partial<Record<GoodId, number>>;
  outputs: Partial<Record<GoodId, number>>;
  constructionBonus?: number;
  innovationBonus?: number;
  battalionPower?: number;
  infrastructureBonus?: number;
  workforce: {
    laborers: number;
    machinists: number;
    engineers: number;
    clerks?: number;
    academics?: number;
    soldiers?: number;
  };
}

export interface BuildingDef {
  id: BuildingTypeId;
  nameAr: string;
  nameEn: string;
  category: 'resource' | 'manufacturing' | 'government' | 'infrastructure';
  cost: number; // construction points
  isGovernmentFunded?: boolean;
  requiresResourceCap?: 'coal' | 'iron' | 'sulfur' | 'lead' | 'gold' | 'oil' | 'wood' | 'arable';
  methods: ProductionMethod[];
}

export interface StateBuilding {
  typeId: BuildingTypeId;
  level: number;
  activeMethodIndex: number;
  occupancy: number; // 0.0 to 1.0
  subsidized: boolean;
  weeklyProfit: number;
  // Phase 2 optional telemetry (derived dynamically so old saves stay valid)
  jobsTotal?: number;
  jobsFilled?: number;
  weeklyWages?: number;
  weeklyInputCost?: number;
  weeklyOutputValue?: number;
  shortagePenalty?: number; // 0.0 to 0.55 throughput reduction from input shortages
  inputShortages?: GoodId[];
  weeklyJobDelta?: number; // net jobs gained/lost this tick
}

export type PopProfession =
  | 'peasants'
  | 'laborers'
  | 'farmers'
  | 'machinists'
  | 'engineers'
  | 'clerks'
  | 'shopkeepers'
  | 'capitalists'
  | 'aristocrats'
  | 'soldiers'
  | 'clergymen'
  | 'bureaucrats';

export interface PopDistribution {
  profession: PopProfession;
  count: number;
  sol: number;
  literacy: number;
  // Phase 2 optional pop details
  avgWage?: number; // annualised/index £ per pop unit scale
  weeklyNeeds?: number; // goods basket cost affected by market prices & shortages
  culture?: string;
  religion?: string;
  jobDelta?: number; // weekly shift as buildings hire or downsize
  shortageImpact?: number; // SoL drag from scarce staples
}

export interface LocalGoodPrice {
  price: number;
  nationalPrice: number;
  deltaPct: number;
  localSell: number;
  localBuy: number;
  shortage: boolean;
}

export interface StateData {
  id: string;
  nameAr: string;
  nameEn: string;
  ownerId: string;
  isCapital?: boolean;
  svgPath: string;
  labelX: number;
  labelY: number;
  population: number;
  arableLand: number;
  maxCoal: number;
  maxIron: number;
  maxWood: number;
  maxSulfur?: number;
  maxLead?: number;
  maxGold?: number;
  maxOil?: number;
  infrastructureBase: number;
  infrastructureUsed: number;
  marketAccess: number; // 0.25 to 1.0
  gdp: number;
  sol: number;
  literacy: number;
  radicals: number;
  loyalists: number;
  buildings: StateBuilding[];
  decrees?: DecreeId[];
  localPrices?: Partial<Record<GoodId, LocalGoodPrice>>;
}

export type DecreeId =
  | 'road_maintenance'
  | 'encourage_manufacturing'
  | 'encourage_agriculture'
  | 'social_mobility'
  | 'violent_suppression'
  | 'emergency_relief'
  | 'greener_grass';

export type InstitutionId = 'education' | 'police' | 'health' | 'welfare' | 'colonial';

export type TariffStance = 'protect' | 'balanced' | 'export';

export type InterestGroupId =
  | 'landowners'
  | 'industrialists'
  | 'intelligentsia'
  | 'devout'
  | 'armed_forces'
  | 'rural_folk'
  | 'trade_unions'
  | 'petite_bourgeoisie';

export interface InterestGroupState {
  id: InterestGroupId;
  clout: number; // 0 to 100 %
  approval: number; // -10 to +10
  inGovernment: boolean;
  leaderAr: string;
  leaderEn: string;
  stance?: 'none' | 'bolster' | 'suppress';
  // Phase 3 optional metadata derived from professions & ideology
  ideologyAr?: string;
  ideologyEn?: string;
  linkedProfessions?: PopProfession[];
  baseClout?: number;
}

export type LegitimacyTier =
  | 'righteous'
  | 'legitimate'
  | 'contested'
  | 'unacceptable'
  | 'illegitimate';

export interface PoliticalMovement {
  id: string;
  lawId: LawId;
  supportPct: number;
  radicalism: number; // 0 to 100
  direction: 'enact' | 'preserve';
  cloutShare: number;
  titleAr: string;
  titleEn: string;
  supportingIgIds: InterestGroupId[];
}

export type LawCategoryId =
  | 'governance'
  | 'economy'
  | 'trade'
  | 'taxation'
  | 'labor'
  | 'education';

export type LawId =
  | 'monarchy'
  | 'presidential_republic'
  | 'parliamentary_republic'
  | 'traditionalism'
  | 'interventionism'
  | 'laissez_faire'
  | 'command_economy'
  | 'mercantilism'
  | 'protectionism'
  | 'free_trade'
  | 'land_tax'
  | 'per_capita_tax'
  | 'proportional_tax'
  | 'graduated_tax'
  | 'serfdom'
  | 'tenant_farmers'
  | 'regulatory_bodies'
  | 'no_schools'
  | 'religious_schools'
  | 'public_schools';

export interface LawDef {
  id: LawId;
  category: LawCategoryId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  requiredTech?: string;
  authorityMod: number;
  taxEfficiency: number;
  investmentPoolRatio: number;
  literacyWeeklyGain: number;
  bureaucracyCost: number;
  igApproval: Partial<Record<InterestGroupId, number>>;
}

export interface LawEnactment {
  lawId: LawId;
  phase: 1 | 2 | 3;
  progress: number; // 0 to 100
  successChance: number;
  debateChance?: number;
  stallChance: number;
  weeksElapsed: number;
  lastOutcome?: 'success' | 'advance' | 'debate' | 'stall' | null;
}

export type TechBranch = 'production' | 'military' | 'society';

export interface TechNode {
  id: string;
  branch: TechBranch;
  tier: 1 | 2 | 3 | 4;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  prerequisites: string[];
}

export interface MarketGoodState {
  goodId: GoodId;
  sellOrders: number;
  buyOrders: number;
  currentPrice: number;
  basePrice: number;
  priceDeltaPct: number; // -75 to +75
  // Phase 2 optional market breakdown
  imports?: number;
  exports?: number;
  shortage?: boolean;
  shortageSeverity?: number; // 0..0.65
  // Phase 2 price-dynamics fix: gradual history & real demand channels
  prevPrice?: number;
  priceHistory?: number[];
  popDemand?: number;
  buildingDemand?: number;
  constructionDemand?: number;
  armyDemand?: number;
}

export interface TradeRoute {
  id: string;
  goodId: GoodId;
  partnerId: string;
  direction: 'import' | 'export';
  level: number;
  volume: number;
  weeklyProfit: number;
}

export interface ConstructionItem {
  id: string;
  stateId: string;
  buildingTypeId: BuildingTypeId;
  progress: number;
  totalCost: number;
  isPrivate: boolean;
}

export interface DiplomaticRelation {
  targetNationId: string;
  score: number; // -100 to +100
  pact: 'none' | 'trade_agreement' | 'defensive_pact' | 'alliance' | 'rivalry';
  truceUntilWeek: number;
  subjectStatus?: 'none' | 'subject' | 'overlord';
  embargo?: boolean;
}

export interface CommanderProfile {
  id: string;
  nameAr: string;
  nameEn: string;
  role: 'general' | 'admiral';
  traitAr: string;
  traitEn: string;
  bonusPct: number;
}

export type FrontOrder = 'advance' | 'defend' | 'stand_fast';

export interface BattleLogEntry {
  id: string;
  week: number;
  textAr: string;
  textEn: string;
  tone: 'attacker' | 'defender' | 'neutral';
}

export interface BattleUnitComposition {
  infantry: number;
  artillery: number;
  cavalry: number;
}

export interface ActiveBattle {
  id: string;
  stateId: string;
  stateNameAr: string;
  stateNameEn: string;
  frontNameAr: string;
  frontNameEn: string;
  terrainAr: string;
  terrainEn: string;
  terrainKind: 'plains' | 'hills' | 'mountains' | 'desert' | 'coastal' | 'urban';
  startedWeek: number;
  attackerId: string;
  defenderId: string;
  attackerGeneralAr: string;
  attackerGeneralEn: string;
  defenderGeneralAr: string;
  defenderGeneralEn: string;
  attackerOffense: number;
  defenderDefense: number;
  attackerPips: number; // 0..3 combat advantage pips
  defenderPips: number; // 0..3 combat advantage pips
  attackerStart: number;
  defenderStart: number;
  attackerCurrent: number;
  defenderCurrent: number;
  attackerDead: number;
  attackerWounded: number;
  defenderDead: number;
  defenderWounded: number;
  attackerUnits: BattleUnitComposition;
  defenderUnits: BattleUnitComposition;
  attackerMorale: number; // 0..100
  defenderMorale: number; // 0..100
  progress: number; // -100 (defender wins) to +100 (attacker wins)
  modifiersAr: string[];
  modifiersEn: string[];
  log: BattleLogEntry[];
}

export interface DiplomaticPlay {
  id: string;
  initiatorId: string;
  targetId: string;
  targetStateId?: string;
  wargoal: 'conquer_state' | 'open_market' | 'humiliate';
  escalation: number; // 0 to 100
  phase: 'maneuvering' | 'war';
  initiatorWarSupport: number; // -100 to 100
  targetWarSupport: number; // -100 to 100
  frontProgress: number; // -100 (target winning) to +100 (initiator winning)
  mobilizedInitiator: boolean;
  mobilizedTarget: boolean;
  weeksActive: number;
  frontOrderInitiator?: FrontOrder;
  frontOrderTarget?: FrontOrder;
  activeBattle?: ActiveBattle | null;
  battlesWonInitiator?: number;
  battlesWonTarget?: number;
  swayedInitiator?: boolean;
  swayedTarget?: boolean;
  warGoalControlledBy?: 'initiator' | 'target' | 'contested';
  lastPeaceRejectWeek?: number;
  navalControl?: number; // -100 (target controls seas) to +100 (initiator controls seas)
  navalStrengthInitiator?: number;
  navalStrengthTarget?: number;
  navalBlockadeActive?: 'initiator' | 'target' | null;
  navalBattlesWonInitiator?: number;
  navalBattlesWonTarget?: number;
  // Phase 4: Diplomatic play sides & secondary demands
  initiatorSupporters?: string[];
  targetSupporters?: string[];
  secondaryDemands?: Array<{
    side: 'initiator' | 'target';
    wargoal: 'conquer_state' | 'open_market' | 'humiliate';
    targetStateId?: string;
  }>;
}

export type TaxLevel = 1 | 2 | 3 | 4 | 5; // 1=Very Low, 3=Medium, 5=Very High

export interface NationData {
  id: string;
  nameAr: string;
  nameEn: string;
  flagColors: [string, string, string];
  mapColor: string;
  rankTitleAr: string;
  rankTitleEn: string;
  prestige: number;
  treasury: number;
  maxDebt: number;
  investmentPool: number;
  weeklyIncome: number;
  weeklyExpenses: number;
  taxIncome: number;
  baseTaxIncome?: number;
  consumptionTaxIncome?: number;
  tariffIncome: number;
  mintingIncome: number;
  baseMintingIncome?: number;
  goldMintingIncome?: number;
  govWagesExpense: number;
  milWagesExpense: number;
  constructionExpense: number;
  subsidiesExpense: number;
  loanBalance?: number;
  weeklyInterestExpense?: number;
  taxLevel: TaxLevel;
  govWagesLevel: TaxLevel;
  milWagesLevel: TaxLevel;
  bureaucracy: number;
  authority: number;
  influence: number;
  infamy: number;
  legitimacy: number;
  gdp: number;
  population: number;
  sol: number;
  literacy: number;
  radicals: number;
  loyalists: number;
  battalions: number;
  armyPower: number;
  laws: Record<LawCategoryId, LawId>;
  activeEnactment: LawEnactment | null;
  interestGroups: InterestGroupState[];
  unlockedTechs: string[];
  activeTechId: string | null;
  techProgress: number;
  market: Record<GoodId, MarketGoodState>;
  tradeRoutes: TradeRoute[];
  constructionQueue: ConstructionItem[];
  relations: Record<string, DiplomaticRelation>;
  modifiers?: NationalModifier[];
  difficultyAr?: string;
  difficultyEn?: string;
  summaryAr?: string;
  summaryEn?: string;
  // Advanced Economic Telemetry & Rolling History
  econMetrics?: {
    inflationIndex: number; // 100.0 = 1836 base
    gdpPerCapita: number;
    gdpGrowthPct: number;
    tradeBalance: number;
    taxEfficiencyPct: number;
    debtToGdpPct: number;
    weeklyInterest: number;
    avgMarketAccessPct: number;
    avgOccupancyPct: number;
    industrialSharePct: number;
    wealthGapIndex: number;
    investmentPoolWeekly: number;
    volatilityPct: number;
  };
  econHistory?: {
    gdp: number[];
    treasury: number[];
    sol: number[];
    inflation: number[];
  };
  // Authentic Victoria 3 governance levers
  institutions?: Record<InstitutionId, number>; // Level 1..5
  consumptionTaxes?: GoodId[]; // Authority-costing excise taxes on goods
  tariffStance?: TariffStance;
  authorityUsed?: number;
  bureaucracyUsed?: number;
  // Phase 3 politics state
  legitimacyTier?: LegitimacyTier;
  politicalMovements?: PoliticalMovement[];
  revolutionRisk?: number; // 0..100
  // Phase 4 dynamic military, naval, tech queue, rank & subjects
  worldRank?: number;
  weeklyInnovation?: number;
  flotillas?: number;
  fleetPower?: number;
  armyOffense?: number;
  armyDefense?: number;
  armySupplyPct?: number;
  mobilizationOptions?: string[];
  queuedTechIds?: string[];
  commanders?: CommanderProfile[];
  overlordId?: string | null;
  libertyDesire?: number; // 0..100
}

export interface JournalEntry {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  progress: number; // 0 to 100
  completed: boolean;
  rewardTextAr: string;
  rewardTextEn: string;
}

export interface EventChoice {
  id: string;
  labelAr: string;
  labelEn: string;
  effectTextAr: string;
  effectTextEn: string;
  apply: (nation: NationData) => void;
}

export interface ActiveEvent {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  imageUrl: string;
  choices: {
    id: string;
    labelAr: string;
    labelEn: string;
    effectTextAr: string;
    effectTextEn: string;
  }[];
}

export type MapMode = 'political' | 'gdp' | 'sol' | 'population' | 'diplomatic';

export type ActiveTab =
  | 'overview'
  | 'politics'
  | 'budget'
  | 'buildings'
  | 'market'
  | 'pops'
  | 'technology'
  | 'diplomacy';

export interface NotificationLog {
  id: string;
  week: number;
  dateLabel: string;
  textAr: string;
  textEn: string;
  type: 'economy' | 'politics' | 'diplomacy' | 'tech';
}

export interface GameState {
  screen: 'title' | 'playing';
  language: Language;
  playerNationId: string;
  currentWeek: number; // 0 = Jan 1, 1836
  currentDay?: number; // 0..6 day offset within the current week
  isPaused: boolean;
  speed: 1 | 2 | 3 | 4 | 5;
  mapMode: MapMode;
  activeTab: ActiveTab;
  selectedStateId: string | null;
  nations: Record<string, NationData>;
  states: Record<string, StateData>;
  diplomaticPlays: DiplomaticPlay[];
  journalEntries: JournalEntry[];
  achievements: Achievement[];
  graphicsQuality: GraphicsQuality;
  activeEvent: ActiveEvent | null;
  newlyUnlockedTech?: { techId: string; week: number } | null;
  triggeredEventIds: string[];
  notifications: NotificationLog[];
  audioMuted: boolean;
  gameOver: boolean;
}
