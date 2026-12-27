import { DecreeId, GoodId, InstitutionId, TariffStance } from '../types/game';

export interface DecreeDef {
  id: DecreeId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  icon: string;
  authorityCost: number;
  effectAr: string;
  effectEn: string;
}

export const DECREE_DEFS: DecreeDef[] = [
  {
    id: 'road_maintenance',
    nameAr: 'صيانة الطرق والمواصلات',
    nameEn: 'Road Maintenance',
    descAr: 'تحسين البنية التحتية والوصول إلى السوق الإقليمي.',
    descEn: 'Boosts local infrastructure and market access.',
    icon: '🛣️',
    authorityCost: 60,
    effectAr: '+15% وصول للسوق · +20 بنية',
    effectEn: '+15% Market Access · +20 Infra',
  },
  {
    id: 'encourage_manufacturing',
    nameAr: 'تشجيع الصناعة',
    nameEn: 'Encourage Manufacturing',
    descAr: 'دعم المصانع والورش لرفع الإنتاج الصناعي.',
    descEn: 'Subsidizes tools and boosts factory output.',
    icon: '🏭',
    authorityCost: 75,
    effectAr: '+20% إنتاجية المصانع',
    effectEn: '+20% Factory Output',
  },
  {
    id: 'encourage_agriculture',
    nameAr: 'تشجيع الزراعة',
    nameEn: 'Encourage Agriculture',
    descAr: 'تحفيز المزارع وتوسيع المحاصيل الأساسية.',
    descEn: 'Expands harvests and rural productivity.',
    icon: '🌾',
    authorityCost: 65,
    effectAr: '+22% إنتاج الحبوب والمزارع',
    effectEn: '+22% Farm Output',
  },
  {
    id: 'social_mobility',
    nameAr: 'الحراك الاجتماعي',
    nameEn: 'Promote Social Mobility',
    descAr: 'تأهيل العمال ورفع نسبة التعليم ومحو الأمية.',
    descEn: 'Accelerates education and workforce qualifications.',
    icon: '🎓',
    authorityCost: 70,
    effectAr: '+تعليم أسرع للسكان',
    effectEn: '+Faster Literacy Gain',
  },
  {
    id: 'emergency_relief',
    nameAr: 'الإغاثة الطارئة',
    nameEn: 'Emergency Relief',
    descAr: 'توزيع المؤن لرفع مستوى المعيشة وتهدئة الغضب.',
    descEn: 'Raises Standard of Living and calms unrest.',
    icon: '🧺',
    authorityCost: 80,
    effectAr: '+معيشة · -متشددون',
    effectEn: '+SoL · -Radicals',
  },
  {
    id: 'violent_suppression',
    nameAr: 'القمع الأمني',
    nameEn: 'Violent Suppression',
    descAr: 'نشر قوات الأمن لخفض الاضطرابات بالقوة.',
    descEn: 'Deploys security forces to curb radicalism.',
    icon: '🛡️',
    authorityCost: 90,
    effectAr: '-35% نمو المتشددين',
    effectEn: '-35% Radical Growth',
  },
  {
    id: 'greener_grass',
    nameAr: 'حملة الهجرة والاستيطان',
    nameEn: 'Greener Grass Campaign',
    descAr: 'جذب العمال والمهاجرين للعمل في هذا الإقليم.',
    descEn: 'Attracts migrants and accelerates population growth.',
    icon: '🌱',
    authorityCost: 60,
    effectAr: '+نمو سكاني سريع',
    effectEn: '+Migration & Pop Growth',
  },
];

export interface InstitutionDef {
  id: InstitutionId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  icon: string;
  bureaucracyPerLevel: number;
  effectPerLevelAr: string;
  effectPerLevelEn: string;
}

export const INSTITUTION_DEFS: InstitutionDef[] = [
  {
    id: 'education',
    nameAr: 'نظام التعليم العام',
    nameEn: 'Education System',
    descAr: 'مدارس ومناهج ترفع معدل القراءة والابتكار.',
    descEn: 'Public schools raising literacy and innovation.',
    icon: '📚',
    bureaucracyPerLevel: 35,
    effectPerLevelAr: '+تعليم أسبوعي وتقنية',
    effectPerLevelEn: '+Literacy & Research',
  },
  {
    id: 'police',
    nameAr: 'إنفاذ القانون والشرطة',
    nameEn: 'Law Enforcement',
    descAr: 'حفظ النظام وتقليص المتشددين في المدن.',
    descEn: 'Reduces turmoil and radical conversion.',
    icon: '⚖️',
    bureaucracyPerLevel: 30,
    effectPerLevelAr: '-متشددون أسبوعياً',
    effectPerLevelEn: '-Radicals / week',
  },
  {
    id: 'health',
    nameAr: 'النظام الصحي',
    nameEn: 'Health System',
    descAr: 'مستشفيات وصحة عامة ترفع النمو والمعيشة.',
    descEn: 'Hospitals improving mortality and living standards.',
    icon: '🏥',
    bureaucracyPerLevel: 35,
    effectPerLevelAr: '+نمو سكاني ومعيشة',
    effectPerLevelEn: '+Pop Growth & SoL',
  },
  {
    id: 'welfare',
    nameAr: 'الضمان الاجتماعي',
    nameEn: 'Social Security',
    descAr: 'رعاية الطبقات العاملة وكسب ولائها للحكومة.',
    descEn: 'Supports poor strata and boosts loyalists.',
    icon: '🤝',
    bureaucracyPerLevel: 40,
    effectPerLevelAr: '+ولاء · +معيشة',
    effectPerLevelEn: '+Loyalists · +SoL',
  },
  {
    id: 'colonial',
    nameAr: 'الشؤون الاستعمارية والتجارية',
    nameEn: 'Colonial Affairs',
    descAr: 'توسيع النفوذ البحري والمكانة الدولية.',
    descEn: 'Expands overseas trade reach and prestige.',
    icon: '🧭',
    bureaucracyPerLevel: 35,
    effectPerLevelAr: '+هيبة وعائد تجارة',
    effectPerLevelEn: '+Prestige & Tariffs',
  },
];

export interface ConsumptionTaxDef {
  goodId: GoodId;
  authorityCost: number;
  revenueFactor: number; // share of GDP/demand baseline
  solPenalty: number;
}

export const CONSUMPTION_TAX_GOODS: ConsumptionTaxDef[] = [
  { goodId: 'clothes', authorityCost: 100, revenueFactor: 0.0022, solPenalty: 0.12 },
  { goodId: 'furniture', authorityCost: 100, revenueFactor: 0.0019, solPenalty: 0.1 },
  { goodId: 'paper', authorityCost: 80, revenueFactor: 0.0014, solPenalty: 0.05 },
  { goodId: 'grain', authorityCost: 140, revenueFactor: 0.0034, solPenalty: 0.35 },
  { goodId: 'coal', authorityCost: 90, revenueFactor: 0.0017, solPenalty: 0.08 },
];

export interface TariffStanceDef {
  id: TariffStance;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  tariffMult: number;
  tradeVolumeMult: number;
}

export const TARIFF_STANCE_DEFS: TariffStanceDef[] = [
  {
    id: 'protect',
    nameAr: 'حماية الصناعة المحلية',
    nameEn: 'Protect Domestic',
    descAr: 'رسوم مرتفعة على الواردات ترفع دخل الخزينة وتقلص حجم التبادل.',
    descEn: 'High import duties boost treasury revenue with smaller volume.',
    tariffMult: 1.55,
    tradeVolumeMult: 0.85,
  },
  {
    id: 'balanced',
    nameAr: 'تعريفة متوازنة',
    nameEn: 'Balanced Duties',
    descAr: 'توازن معتدل بين إيرادات الجمارك وتدفق البضائع.',
    descEn: 'Balanced revenue and trade flow across your market.',
    tariffMult: 1.0,
    tradeVolumeMult: 1.0,
  },
  {
    id: 'export',
    nameAr: 'تحفيز التجارة والتصدير',
    nameEn: 'Encourage Exports',
    descAr: 'رسوم مخفضة تزيد الأرباح التجارية وحجم السوق.',
    descEn: 'Low duties expand trade volume and merchant profits.',
    tariffMult: 0.55,
    tradeVolumeMult: 1.32,
  },
];

export const DEFAULT_INSTITUTIONS: Record<InstitutionId, number> = {
  education: 1,
  police: 1,
  health: 1,
  welfare: 1,
  colonial: 1,
};

export const IG_STANCE_AUTHORITY_COST = 120;

export interface NationDifficultyProfile {
  tier: 'hegemon' | 'great_power' | 'major_power' | 'regional' | 'hard_challenge';
  stars: 1 | 2 | 3 | 4 | 5;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  interestMult: number; // Debt interest burden multiplier
  warExhaustionMult: number; // War support decay speed multiplier
  enactmentFriction: number; // Flat % penalty/bonus to law enactment chance
  aiAggressionMult: number; // Diplomatic play pressure / war escalation multiplier
  radicalGrowthMult: number; // Turmoil sensitivity multiplier
  badgeClass: string;
}

export const NATION_DIFFICULTY_PROFILES: Record<string, NationDifficultyProfile> = {
  gbr: {
    tier: 'hegemon',
    stars: 1,
    labelAr: 'سهل · مهيمن عالمي',
    labelEn: 'Easy · World Hegemon',
    descAr: 'اقتصاد صناعي متفوق، فوائد دين منخفضة، وهيبة دولية تردع الخصوم.',
    descEn: 'Dominant industry, cheap credit, and unmatched imperial deterrence.',
    interestMult: 0.72,
    warExhaustionMult: 0.78,
    enactmentFriction: 6,
    aiAggressionMult: 0.75,
    radicalGrowthMult: 0.85,
    badgeClass: 'bg-emerald-950/75 text-emerald-300 border-emerald-500/45',
  },
  fra: {
    tier: 'great_power',
    stars: 2,
    labelAr: 'متوسط سهل · قوة عظمى',
    labelEn: 'Moderate · Great Power',
    descAr: 'قاعدة صناعية وعسكرية قوية مع بعض الاحتقان السياسي الداخلي.',
    descEn: 'Strong army and finances tempered by lively domestic factions.',
    interestMult: 0.85,
    warExhaustionMult: 0.88,
    enactmentFriction: 2,
    aiAggressionMult: 0.88,
    radicalGrowthMult: 1.0,
    badgeClass: 'bg-sky-950/75 text-sky-300 border-sky-500/45',
  },
  usa: {
    tier: 'major_power',
    stars: 2,
    labelAr: 'متوسط · قوة صاعدة',
    labelEn: 'Moderate · Rising Power',
    descAr: 'ثروات هائلة واستقرار جغرافي مع توترات حول الضرائب والنظام الداخلي.',
    descEn: 'Abundant land and growth balanced by regional political friction.',
    interestMult: 0.88,
    warExhaustionMult: 0.85,
    enactmentFriction: 3,
    aiAggressionMult: 0.85,
    radicalGrowthMult: 0.95,
    badgeClass: 'bg-sky-950/75 text-sky-300 border-sky-500/45',
  },
  pru: {
    tier: 'great_power',
    stars: 3,
    labelAr: 'متوازن · قوة عسكرية',
    labelEn: 'Balanced · Iron Kingdom',
    descAr: 'جيش متفوق وصناعة صاعدة وسط جيران أقوياء وتنافس أوروبي شديد.',
    descEn: 'Disciplined army and rising industry surrounded by major rivals.',
    interestMult: 1.0,
    warExhaustionMult: 0.92,
    enactmentFriction: -2,
    aiAggressionMult: 1.08,
    radicalGrowthMult: 1.05,
    badgeClass: 'bg-amber-950/75 text-amber-300 border-amber-500/45',
  },
  rus: {
    tier: 'great_power',
    stars: 3,
    labelAr: 'متوازن صعب · إمبراطورية شاسعة',
    labelEn: 'Challenging · Vast Empire',
    descAr: 'عدد سكاني ضخم لكن البنية التحتية ضعيفة ومقاومة الإصلاح عالية.',
    descEn: 'Immense manpower slowed by serfdom, low literacy, and noble resistance.',
    interestMult: 1.15,
    warExhaustionMult: 1.05,
    enactmentFriction: -8,
    aiAggressionMult: 1.05,
    radicalGrowthMult: 1.12,
    badgeClass: 'bg-amber-950/75 text-amber-300 border-amber-500/45',
  },
  aus: {
    tier: 'great_power',
    stars: 3,
    labelAr: 'صعب نسبياً · إمبراطورية متعددة',
    labelEn: 'Hard · Multi-Ethnic Empire',
    descAr: 'ثروة جيدة لكن القوميات المتعددة والمحافظين يعرقلون القوانين الجديدة.',
    descEn: 'Strong core facing fierce nationalist unrest and conservative inertia.',
    interestMult: 1.12,
    warExhaustionMult: 1.1,
    enactmentFriction: -7,
    aiAggressionMult: 1.12,
    radicalGrowthMult: 1.2,
    badgeClass: 'bg-orange-950/75 text-orange-300 border-orange-500/45',
  },
  tur: {
    tier: 'regional',
    stars: 4,
    labelAr: 'صعب · الرجل المريض',
    labelEn: 'Very Hard · Sick Man',
    descAr: 'فوائد دين مرتفعة، تهديدات خارجية متكررة، وحاجة عاجلة لإصلاح التنظيمات.',
    descEn: 'Steep borrowing rates, restless provinces, and urgent reform pressure.',
    interestMult: 1.38,
    warExhaustionMult: 1.28,
    enactmentFriction: -12,
    aiAggressionMult: 1.28,
    radicalGrowthMult: 1.32,
    badgeClass: 'bg-rose-950/75 text-rose-300 border-rose-500/45',
  },
  egy: {
    tier: 'regional',
    stars: 4,
    labelAr: 'صعب · نهضة محاصرة',
    labelEn: 'Very Hard · Besieged Revival',
    descAr: 'إصلاحات صناعية واعدة لكنك تحت ضغط القوى العظمى وشح الفحم والحديد.',
    descEn: 'Ambitious industry threatened by rival empires and scarce minerals.',
    interestMult: 1.32,
    warExhaustionMult: 1.24,
    enactmentFriction: -10,
    aiAggressionMult: 1.32,
    radicalGrowthMult: 1.22,
    badgeClass: 'bg-rose-950/75 text-rose-300 border-rose-500/45',
  },
  jap: {
    tier: 'hard_challenge',
    stars: 5,
    labelAr: 'خبير · عزلة الإقطاعي',
    labelEn: 'Expert · Feudal Isolation',
    descAr: 'انطلاق من الصفر الصناعي تحت ضغط التجارة الغربية ومقاومة الساموراي.',
    descEn: 'Late industrialization, intense foreign threats, and shogunate resistance.',
    interestMult: 1.45,
    warExhaustionMult: 1.32,
    enactmentFriction: -14,
    aiAggressionMult: 1.35,
    radicalGrowthMult: 1.25,
    badgeClass: 'bg-red-950/85 text-red-200 border-red-400/50',
  },
};

export function getDifficultyProfile(nationId: string): NationDifficultyProfile {
  return NATION_DIFFICULTY_PROFILES[nationId] ?? NATION_DIFFICULTY_PROFILES.pru;
}

