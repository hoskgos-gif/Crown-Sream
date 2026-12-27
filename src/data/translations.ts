import {
  BuildingTypeId,
  DecreeId,
  GoodId,
  InstitutionId,
  InterestGroupId,
  Language,
  LawCategoryId,
  LawId,
  TariffStance,
} from '../types/game';
import { pickText } from './i18n';

export type LocalizedEntry = { en: string; ar: string; es: string; zh: string };

export const GOOD_NAMES: Record<GoodId, LocalizedEntry> = {
  grain: { en: 'Grain', ar: 'الحبوب', es: 'Grano', zh: '粮食' },
  wood: { en: 'Wood', ar: 'الأخشاب', es: 'Madera', zh: '木材' },
  coal: { en: 'Coal', ar: 'الفحم', es: 'Carbón', zh: '煤炭' },
  iron: { en: 'Iron', ar: 'الحديد', es: 'Hierro', zh: '铁' },
  sulfur: { en: 'Sulfur', ar: 'الكبريت', es: 'Azufre', zh: '硫磺' },
  lead: { en: 'Lead', ar: 'الرصاص', es: 'Plomo', zh: '铅' },
  gold: { en: 'Gold', ar: 'الذهب', es: 'Oro', zh: '黄金' },
  oil: { en: 'Oil', ar: 'النفط', es: 'Petróleo', zh: '石油' },
  tools: { en: 'Tools', ar: 'الأدوات', es: 'Herramientas', zh: '工具' },
  steel: { en: 'Steel', ar: 'الصلب', es: 'Acero', zh: '钢' },
  engines: { en: 'Engines', ar: 'المحركات', es: 'Motores', zh: '蒸汽机' },
  clothes: { en: 'Clothes', ar: 'الملابس', es: 'Ropa', zh: '服装' },
  furniture: { en: 'Furniture', ar: 'الأثاث', es: 'Muebles', zh: '家具' },
  paper: { en: 'Paper', ar: 'الورق', es: 'Papel', zh: '纸张' },
  arms: { en: 'Small Arms', ar: 'الأسلحة الخفيفة', es: 'Armas Ligeras', zh: '轻武器' },
  artillery: { en: 'Artillery', ar: 'المدفعية', es: 'Artillería', zh: '火炮' },
};

export const BUILDING_NAMES: Record<BuildingTypeId, LocalizedEntry> = {
  farm: { en: 'Wheat Farms', ar: 'مزارع القمح', es: 'Granjas de Trigo', zh: '小麦农场' },
  logging: { en: 'Logging Camps', ar: 'معسكرات الحطابة', es: 'Aserraderos', zh: '伐木营地' },
  coal_mine: { en: 'Coal Mines', ar: 'مناجم الفحم', es: 'Minas de Carbón', zh: '煤矿' },
  iron_mine: { en: 'Iron Mines', ar: 'مناجم الحديد', es: 'Minas de Hierro', zh: '铁矿' },
  sulfur_mine: { en: 'Sulfur Mines', ar: 'مناجم الكبريت', es: 'Minas de Azufre', zh: '硫磺矿' },
  lead_mine: { en: 'Lead Mines', ar: 'مناجم الرصاص', es: 'Minas de Plomo', zh: '铅矿' },
  gold_mine: { en: 'Gold Mines', ar: 'مناجم الذهب', es: 'Minas de Oro', zh: '金矿' },
  oil_rig: { en: 'Oil Rigs', ar: 'آبار النفط', es: 'Pozos Petroleros', zh: '油井' },
  tooling: { en: 'Tooling Workshops', ar: 'ورش الأدوات', es: 'Talleres de Herramientas', zh: '工具作坊' },
  steel_mill: { en: 'Steel Mills', ar: 'مصانع الصلب', es: 'Acerías', zh: '炼钢厂' },
  motor_works: { en: 'Motor Industries', ar: 'صناعات المحركات', es: 'Fábricas de Motores', zh: '动力机械厂' },
  textile: { en: 'Textile Mills', ar: 'مصانع النسيج', es: 'Fábricas Textiles', zh: '纺织厂' },
  furniture_workshop: { en: 'Furniture Manufactories', ar: 'مصانع الأثاث', es: 'Fábricas de Muebles', zh: '家具厂' },
  paper_mill: { en: 'Paper Mills', ar: 'مصانع الورق', es: 'Papeleras', zh: '造纸厂' },
  arms_factory: { en: 'Arms Industries', ar: 'مصانع الأسلحة', es: 'Fábricas de Armas', zh: '兵工厂' },
  artillery_foundry: { en: 'Artillery Foundries', ar: 'مسابك المدفعية', es: 'Fundiciones de Artillería', zh: '炮厂' },
  construction_sector: { en: 'Construction Sector', ar: 'قطاع البناء', es: 'Sector de Construcción', zh: '建造部门' },
  university: { en: 'Universities', ar: 'الجامعات', es: 'Universidades', zh: '大学' },
  barracks: { en: 'Barracks', ar: 'الثكنات', es: 'Cuarteles', zh: '兵营' },
  railway: { en: 'Railways', ar: 'السكك الحديدية', es: 'Ferrocarriles', zh: '铁路' },
};

export const PM_NAMES: Record<string, LocalizedEntry> = {
  simple_farming: { en: 'Simple Farming', ar: 'زراعة تقليدية', es: 'Agricultura Simple', zh: '粗放耕作' },
  soil_fertilizers: { en: 'Fertilized Plowing', ar: 'حراثة بالأسمدة', es: 'Arado con Fertilizante', zh: '施肥耕作' },
  steam_threshing: { en: 'Steam Threshing', ar: 'درس بالبخار', es: 'Trilla a Vapor', zh: '蒸汽脱粒' },
  hand_sawing: { en: 'Simple Forestry', ar: 'قطع يدوي بسيط', es: 'Silvicultura Simple', zh: '手工伐木' },
  sawmills: { en: 'Sawmills', ar: 'مناشر آلية', es: 'Aserraderos Mecánicos', zh: '机械锯木厂' },
  picks_shovels_coal: { en: 'Picks and Shovels', ar: 'معاول ومجارف', es: 'Picos y Palas', zh: '镐与铁锹' },
  atmospheric_pump_coal: { en: 'Atmospheric Engine Pump', ar: 'مضخة بخار جوية', es: 'Bomba Atmosférica', zh: '大气蒸汽泵' },
  condensing_pump_coal: { en: 'Condensing Engine Pump', ar: 'مضخة بخار تكثيفية', es: 'Bomba de Condensación', zh: '冷凝蒸汽泵' },
  picks_shovels_iron: { en: 'Picks and Shovels', ar: 'معاول ومجارف', es: 'Picos y Palas', zh: '镐与铁锹' },
  atmospheric_pump_iron: { en: 'Atmospheric Engine Pump', ar: 'مضخة بخار جوية', es: 'Bomba Atmosférica', zh: '大气蒸汽泵' },
  condensing_pump_iron: { en: 'Condensing Engine Pump', ar: 'مضخة بخار تكثيفية', es: 'Bomba de Condensación', zh: '冷凝蒸汽泵' },
  picks_shovels_sulfur: { en: 'Picks and Shovels', ar: 'معاول ومجارف', es: 'Picos y Palas', zh: '镐与铁锹' },
  atmospheric_pump_sulfur: { en: 'Atmospheric Engine Pump', ar: 'مضخة بخار جوية', es: 'Bomba Atmosférica', zh: '大气蒸汽泵' },
  nitro_sulfur: { en: 'Nitroglycerin Extraction', ar: 'استخراج بالنيتروغليسرين', es: 'Extracción con Nitroglicerina', zh: '硝化甘油开采' },
  picks_shovels_lead: { en: 'Picks and Shovels', ar: 'معاول ومجارف', es: 'Picos y Palas', zh: '镐与铁锹' },
  atmospheric_pump_lead: { en: 'Atmospheric Engine Pump', ar: 'مضخة بخار جوية', es: 'Bomba Atmosférica', zh: '大气蒸汽泵' },
  condensing_pump_lead: { en: 'Rail-Assisted Deep Shafts', ar: 'مناجم عميقة بالسكك', es: 'Pozos Profundos con Rieles', zh: '轨道深井开采' },
  panning_gold: { en: 'Alluvial Panning', ar: 'غسل الذهب النهري', es: 'Bateo Aluvial', zh: '冲积淘金' },
  quartz_crushing_gold: { en: 'Steam Quartz Crushing', ar: 'تكسير الكوارتز بالبخار', es: 'Trituración a Vapor', zh: '蒸汽碎矿' },
  deep_vein_gold: { en: 'Deep Vein Amalgamation', ar: 'استخلاص العروق العميقة', es: 'Amalgamación Profunda', zh: '深脉混汞法' },
  cable_drilling: { en: 'Cable-Tool Derricks', ar: 'حفر بالكابل', es: 'Torres de Cable', zh: '顿钻井架' },
  steam_derricks: { en: 'Steam-Driven Derricks', ar: 'حفارات بخارية', es: 'Torres a Vapor', zh: '蒸汽井架' },
  rotary_drilling: { en: 'Industrial Rotary Rigs', ar: 'حفر دوّار صناعي', es: 'Perforación Rotativa', zh: '工业旋转钻井' },
  crude_tools: { en: 'Crude Tools', ar: 'أدوات بدائية', es: 'Herramientas Básicas', zh: '粗制工具' },
  pig_iron_tools: { en: 'Pig Iron Tools', ar: 'أدوات الحديد الزهر', es: 'Herramientas de Arrabio', zh: '生铁工具' },
  steel_tools: { en: 'Steel Tools', ar: 'أدوات الصلب', es: 'Herramientas de Acero', zh: '钢制工具' },
  blister_steel: { en: 'Blister Steel', ar: 'صلب النفخ', es: 'Acero Cementado', zh: '渗碳钢' },
  bessemer_steel: { en: 'Bessemer Process', ar: 'عملية بيسمر', es: 'Proceso Bessemer', zh: '贝塞麦炼钢法' },
  early_steam_engines: { en: 'Early Steam Engines', ar: 'محركات بخار مبكرة', es: 'Motores de Vapor Tempranos', zh: '早期蒸汽机' },
  steel_locomotives: { en: 'Rotary Valve Engines', ar: 'محركات صمام دوّار', es: 'Motores de Válvula Rotativa', zh: '旋转阀蒸汽机' },
  handlooms: { en: 'Handlooms', ar: 'أنوال يدوية', es: 'Telares Manuales', zh: '手工织机' },
  mechanized_looms: { en: 'Mechanized Looms', ar: 'أنوال آلية', es: 'Telares Mecánicos', zh: '机械织机' },
  handcrafted_furniture: { en: 'Handcrafted Furniture', ar: 'أثاث حرفي يدوي', es: 'Muebles Artesanales', zh: '手工家具' },
  lathe_furniture: { en: 'Mechanized Lathes', ar: 'مخارط آلية', es: 'Tornos Mecánicos', zh: '机械车床' },
  pulp_pressing: { en: 'Pulp Pressing', ar: 'كبس اللب', es: 'Prensado de Pulpa', zh: '纸浆压制' },
  sulfite_pulping: { en: 'Sulfite Pulping', ar: 'تلبيد بالكبريتيت', es: 'Pulpa al Sulfito', zh: '亚硫酸盐制浆' },
  muskets: { en: 'Muskets', ar: 'بنادق مسكت', es: 'Mosquetes', zh: '滑膛枪' },
  rifles: { en: 'Rifles', ar: 'بنادق محلزنة', es: 'Rifles', zh: '来复枪' },
  cannons: { en: 'Cannons', ar: 'مدافع برونزية', es: 'Cañones', zh: '前装火炮' },
  breech_artillery: { en: 'Breech-Loading Artillery', ar: 'مدافع تحميل خلفي', es: 'Artillería de Retrocarga', zh: '后装火炮' },
  wooden_buildings: { en: 'Wooden Buildings', ar: 'إنشاءات خشبية', es: 'Construcción en Madera', zh: '木质建筑' },
  iron_frame_buildings: { en: 'Iron-Frame Buildings', ar: 'هياكل حديدية', es: 'Estructuras de Hierro', zh: '铁架建筑' },
  steel_frame_buildings: { en: 'Steel-Frame Buildings', ar: 'هياكل فولاذية', es: 'Estructuras de Acero', zh: '钢架建筑' },
  scholastic_education: { en: 'Scholastic Education', ar: 'تعليم تقليدي', es: 'Educación Escolástica', zh: '经院教育' },
  philosophy_department: { en: 'Philosophy & Science Dept.', ar: 'قسم الفلسفة والعلوم', es: 'Depto. de Filosofía y Ciencias', zh: '哲学与科学系' },
  line_infantry: { en: 'Line Infantry', ar: 'مشاة خطيون', es: 'Infantería de Línea', zh: '线列步兵' },
  skirmish_infantry: { en: 'Skirmish Infantry', ar: 'مشاة مناوشة', es: 'Infantería de Escaramuza', zh: '散兵步兵' },
  trench_infantry: { en: 'Trench Infantry', ar: 'مشاة خنادق', es: 'Infantería de Trinchera', zh: '堑壕步兵' },
  experimental_trains: { en: 'Experimental Trains', ar: 'قطارات تجريبية', es: 'Trenes Experimentales', zh: '实验性列车' },
  steel_wagons: { en: 'Steel Railway Network', ar: 'شبكة سكك حديد فولاذية', es: 'Red Ferroviaria de Acero', zh: '钢制铁路网' },
};

export const LAW_CATEGORY_NAMES: Record<LawCategoryId, LocalizedEntry> = {
  governance: { en: 'Governance', ar: 'نظام الحكم', es: 'Gobierno', zh: '政体' },
  economy: { en: 'Economic System', ar: 'النظام الاقتصادي', es: 'Sistema Económico', zh: '经济制度' },
  trade: { en: 'Trade Policy', ar: 'سياسة التجارة', es: 'Política Comercial', zh: '贸易政策' },
  taxation: { en: 'Taxation', ar: 'النظام الضريبي', es: 'Tributación', zh: '税收制度' },
  labor: { en: 'Labor & Land', ar: 'العمل والأرض', es: 'Trabajo y Tierra', zh: '劳工与土地' },
  education: { en: 'Education', ar: 'التعليم', es: 'Educación', zh: '教育制度' },
};

export const LAW_NAMES: Record<LawId, LocalizedEntry> = {
  monarchy: { en: 'Monarchy', ar: 'ملكية', es: 'Monarquía', zh: '君主制' },
  presidential_republic: { en: 'Presidential Republic', ar: 'جمهورية رئاسية', es: 'República Presidencial', zh: '总统共和制' },
  parliamentary_republic: { en: 'Parliamentary Republic', ar: 'جمهورية برلمانية', es: 'República Parlamentaria', zh: '议会共和制' },
  traditionalism: { en: 'Traditionalism', ar: 'تقليدية اقتصادية', es: 'Tradicionalismo', zh: '传统主义' },
  interventionism: { en: 'Interventionism', ar: 'تدخلية حكومية', es: 'Intervencionismo', zh: '干涉主义' },
  laissez_faire: { en: 'Laissez-Faire', ar: 'حرية اقتصادية', es: 'Laissez-Faire', zh: '自由放任' },
  command_economy: { en: 'Command Economy', ar: 'اقتصاد موجه', es: 'Economía Dirigida', zh: '计划经济' },
  mercantilism: { en: 'Mercantilism', ar: 'تجارية وقائية', es: 'Mercantilismo', zh: '重商主义' },
  protectionism: { en: 'Protectionism', ar: 'حمائية جمركية', es: 'Proteccionismo', zh: '保护主义' },
  free_trade: { en: 'Free Trade', ar: 'تجارة حرة', es: 'Libre Comercio', zh: '自由贸易' },
  land_tax: { en: 'Land-Based Taxation', ar: 'ضريبة الأرض', es: 'Impuesto Territorial', zh: '土地税' },
  per_capita_tax: { en: 'Per-Capita Taxation', ar: 'ضريبة الرؤوس', es: 'Impuesto per Cápita', zh: '人头税' },
  proportional_tax: { en: 'Proportional Taxation', ar: 'ضريبة نسبية', es: 'Impuesto Proporcional', zh: '比例税' },
  graduated_tax: { en: 'Graduated Taxation', ar: 'ضريبة تصاعدية', es: 'Impuesto Progresivo', zh: '累进税' },
  serfdom: { en: 'Serfdom', ar: 'القنانة', es: 'Servidumbre', zh: '农奴制' },
  tenant_farmers: { en: 'Tenant Farmers', ar: 'المزارعون المستأجرون', es: 'Aparceros Libres', zh: '佃农制' },
  regulatory_bodies: { en: 'Regulatory Bodies', ar: 'هيئات تنظيم العمل', es: 'Regulación Laboral', zh: '劳工监管机构' },
  no_schools: { en: 'No Schools', ar: 'دون مدارس عامة', es: 'Sin Escuelas', zh: '无公共学校' },
  religious_schools: { en: 'Religious Schools', ar: 'مدارس دينية', es: 'Escuelas Religiosas', zh: '宗教学校' },
  public_schools: { en: 'Public Schools', ar: 'مدارس حكومية', es: 'Escuelas Públicas', zh: '公立学校' },
};

export const LAW_DESCS: Record<LawId, LocalizedEntry> = {
  monarchy: {
    en: '+100 Authority, empowers Landowners and Devout.',
    ar: '+100 سلطة، وتعزز نفوذ ملاك الأراضي والمحافظين.',
    es: '+100 Autoridad; fortalece a Terratenientes y Devotos.',
    zh: '+100 权威，增强地主与教士阶层势力。',
  },
  presidential_republic: {
    en: '+50 Authority, balanced legitimacy for Industrialists.',
    ar: '+50 سلطة، وشرعية متوازنة للصناعيين.',
    es: '+50 Autoridad; legitimidad equilibrada para Industriales.',
    zh: '+50 权威，为工业家提供均衡合法性。',
  },
  parliamentary_republic: {
    en: 'Representative parliament boosting Intelligentsia & Unions.',
    ar: 'برلمان تمثيلي يعزز المثقفين والنقابات العمالية.',
    es: 'Parlamento representativo que impulsa a Intelectuales y Sindicatos.',
    zh: '代议制议会，提升知识分子与工会影响力。',
  },
  traditionalism: {
    en: 'Slow capital accumulation; favored by Landowners.',
    ar: 'تراكم رأسمالي بطيء؛ يفضله ملاك الأراضي.',
    es: 'Acumulación lenta de capital; preferida por Terratenientes.',
    zh: '资本积累缓慢；受地主阶层青睐。',
  },
  interventionism: {
    en: 'Allows industrial subsidies and balanced private investment (+35%).',
    ar: 'يسمح بدعم المصانع مع استثمار خاص متوازن (+35%).',
    es: 'Permite subsidios industriales e inversión privada (+35%).',
    zh: '允许工业补贴与均衡私人投资（+35%）。',
  },
  laissez_faire: {
    en: 'Massive Industrialist growth (+65% Investment Pool), no state subsidies.',
    ar: 'نمو صناعي قوي (+65% صندوق استثمار) دون دعم حكومي.',
    es: 'Fuerte crecimiento industrial (+65% fondo de inversión), sin subsidios.',
    zh: '大幅促进工业投资（+65% 投资池），取消国家补贴。',
  },
  command_economy: {
    en: 'State directs all capital and industrial output.',
    ar: 'توجه الدولة كامل رأس المال والإنتاج الصناعي.',
    es: 'El Estado dirige todo el capital y la producción industrial.',
    zh: '国家直接掌控全部资本与工业产出。',
  },
  mercantilism: {
    en: 'Balanced export/import tariffs for state revenue.',
    ar: 'رسوم متوازنة على الصادرات والواردات لدخل الخزينة.',
    es: 'Aranceles equilibrados para generar ingresos estatales.',
    zh: '均衡进出口关税以增加财政收入。',
  },
  protectionism: {
    en: 'Shields domestic factories with high import tariffs.',
    ar: 'يحمي المصانع المحلية بتعريفات جمركية مرتفعة على الواردات.',
    es: 'Protege las fábricas locales con altos aranceles de importación.',
    zh: '以高额进口关税保护本国工厂。',
  },
  free_trade: {
    en: 'Zero tariffs and boosted international trade volume.',
    ar: 'دون رسوم جمركية مع زيادة حجم التجارة الدولية.',
    es: 'Cero aranceles y mayor volumen de comercio internacional.',
    zh: '零关税并大幅提升国际贸易规模。',
  },
  land_tax: {
    en: 'Taxes peasants heavily; yields poorly as the economy industrializes.',
    ar: 'تثقل كاهل الفلاحين ويضعف عائدها مع التطور الصناعي.',
    es: 'Grava mucho a campesinos; rinde poco al industrializarse.',
    zh: '重税征收农民，工业化后收益下降。',
  },
  per_capita_tax: {
    en: 'Balanced taxation across industrial wage earners.',
    ar: 'ضرائب متوازنة على أصحاب الأجور الصناعية.',
    es: 'Impuestos equilibrados sobre los asalariados industriales.',
    zh: '对工业受薪阶层均衡征税。',
  },
  proportional_tax: {
    en: 'Captures industrial dividends and wages (+20% tax yield).',
    ar: 'تشمل الأرباح الصناعية والأجور (+20% عائد ضريبي).',
    es: 'Grava dividendos industriales y salarios (+20% recaudación).',
    zh: '对工业分红与工资征税（+20% 税收）。',
  },
  graduated_tax: {
    en: 'Highest tax on capital dividends; lowers radicalism among laborers.',
    ar: 'أعلى ضريبة على أرباح رأس المال وتخفض سخط العمال.',
    es: 'Máximo impuesto a dividendos; reduce el radicalismo obrero.',
    zh: '对资本分红征收最高税率，降低工人激进度。',
  },
  serfdom: {
    en: 'Binds peasants to land, slowing industrial hiring and literacy.',
    ar: 'تقيّد الفلاحين بالأرض وتبطئ التوظيف الصناعي والتعليم.',
    es: 'Ata campesinos a la tierra, frenando industria y alfabetización.',
    zh: '将农民束缚于土地，阻碍工业雇佣与识字率提升。',
  },
  tenant_farmers: {
    en: 'Abolishes serfdom, allowing rural pops to enter urban industry.',
    ar: 'تلغي القنانة وتتيح لسكان الريف العمل في مصانع المدن.',
    es: 'Abole la servidumbre y permite migrar a fábricas urbanas.',
    zh: '废除农奴制，允许农村人口进入城市工业。',
  },
  regulatory_bodies: {
    en: 'Improves worker safety, raising Standard of Living and reducing radicals.',
    ar: 'تحسن سلامة العمال وترفع مستوى المعيشة وتخفض المتشددين.',
    es: 'Mejora la seguridad laboral, sube el nivel de vida y calma unrest.',
    zh: '改善工人安全，提高生活水平并减少激进分子。',
  },
  no_schools: {
    en: 'Literacy improves only marginally through private wealth.',
    ar: 'يرتفع التعليم ببطء شديد عبر الثروات الخاصة فقط.',
    es: 'La alfabetización apenas mejora mediante riqueza privada.',
    zh: '识字率仅通过私人财富缓慢提升。',
  },
  religious_schools: {
    en: 'Moderate literacy growth while empowering the Devout.',
    ar: 'نمو معتدل في التعليم مع تعزيز نفوذ المتدينين.',
    es: 'Crecimiento moderado de alfabetización; fortalece a Devotos.',
    zh: '识字率适度增长，同时增强教士阶层势力。',
  },
  public_schools: {
    en: 'Rapid national literacy growth (+0.08%/week), boosting research.',
    ar: 'نمو سريع في محو الأمية (+0.08%/أسبوع) ويعزز البحث العلمي.',
    es: 'Rápida alfabetización (+0.08%/sem.) que acelera la investigación.',
    zh: '全国识字率快速上升（+0.08%/周），促进科研。',
  },
};

export const TECH_NAMES: Record<string, LocalizedEntry> = {
  shaft_mining: { en: 'Shaft Mining', ar: 'التعدين العمودي', es: 'Minería de Pozo', zh: '竖井采矿' },
  intensive_agriculture: { en: 'Intensive Agriculture', ar: 'الزراعة المكثفة', es: 'Agricultura Intensiva', zh: '集约农业' },
  atmospheric_engine: { en: 'Atmospheric Engine', ar: 'المحرك البخاري الجوي', es: 'Motor Atmosférico', zh: '大气蒸汽机' },
  mechanized_workshops: { en: 'Mechanized Workshops', ar: 'الورش الآلية', es: 'Talleres Mecanizados', zh: '机械化工坊' },
  railways: { en: 'Railways', ar: 'السكك الحديدية', es: 'Ferrocarriles', zh: '铁路' },
  bessemer_process: { en: 'Bessemer Process', ar: 'عملية بيسمر للصلب', es: 'Proceso Bessemer', zh: '贝塞麦炼钢法' },
  mechanized_farming: { en: 'Mechanized Farming', ar: 'الزراعة الآلية', es: 'Agricultura Mecanizada', zh: '机械化农业' },
  watertube_boiler: { en: 'Water-Tube Boiler', ar: 'مرجل أنابيب المياه', es: 'Caldera Acuotubular', zh: '水管锅炉' },
  nitroglycerin: { en: 'Nitroglycerin', ar: 'النيتروغليسرين', es: 'Nitroglicerina', zh: '硝化甘油' },
  open_hearth_steel: { en: 'Open Hearth Process', ar: 'فرن الموقد المفتوح', es: 'Acero Siemens-Martin', zh: '平炉炼钢' },
  electrical_generation: { en: 'Electrical Generation', ar: 'توليد الكهرباء', es: 'Generación Eléctrica', zh: '电力发电' },
  standing_army: { en: 'Army Reserves', ar: 'الجيش النظامي والاحتياط', es: 'Reservas del Ejército', zh: '常备军与预备役' },
  percussion_cap: { en: 'Percussion Cap', ar: 'كبسولة الإشعال', es: 'Cápsula Fulminante', zh: '雷管火帽' },
  rifling: { en: 'Rifling', ar: 'حلزنة السبطانات', es: 'Estriado de Cañones', zh: '膛线技术' },
  general_staff: { en: 'General Staff', ar: 'هيئة الأركان العامة', es: 'Estado Mayor', zh: '总参谋部' },
  ironclads: { en: 'Ironclads', ar: 'السفن المدرعة', es: 'Acorazados', zh: '铁甲舰' },
  breech_loading: { en: 'Breech-Loading Artillery', ar: 'مدفعية التحميل الخلفي', es: 'Artillería de Retrocarga', zh: '后装火炮' },
  repeating_rifles: { en: 'Repeaters', ar: 'البنادق المتكررة', es: 'Rifles de Repetición', zh: '连发步枪' },
  stock_exchange: { en: 'Stock Exchange', ar: 'البورصة المالية', es: 'Bolsa de Valores', zh: '证券交易所' },
  democracy: { en: 'Democracy', ar: 'الديمقراطية', es: 'Democracia', zh: '民主制' },
  romanticism: { en: 'Romanticism', ar: 'الرومانسية الثقافية', es: 'Romanticismo', zh: '浪漫主义' },
  empiricism: { en: 'Empiricism', ar: 'التجريبية العلمية', es: 'Empirismo', zh: '经验主义' },
  egalitarianism: { en: 'Egalitarianism', ar: 'المساواة المدنية', es: 'Igualitarismo', zh: '平等主义' },
  nationalism: { en: 'Nationalism', ar: 'القومية الوطنية', es: 'Nacionalismo', zh: '民族主义' },
  dialectics: { en: 'Dialectics', ar: 'الجدلية الفكرية', es: 'Dialéctica', zh: '辩证法' },
  central_banking: { en: 'Central Banking', ar: 'المصارف المركزية', es: 'Banca Central', zh: '中央银行' },
};

export const TECH_DESCS: Record<string, LocalizedEntry> = {
  shaft_mining: { en: 'Unlocks Sawmills, Pig Iron Tools, and deeper shaft techniques.', ar: 'تفتح المناشر الآلية وأدوات الحديد الزهر والتعدين العميق.', es: 'Desbloquea aserraderos, herramientas de arrabio y pozos profundos.', zh: '解锁机械锯木厂、生铁工具与深井采矿。' },
  intensive_agriculture: { en: 'Unlocks Fertilized Plowing in Farms.', ar: 'تفتح الحراثة بالأسمدة في المزارع.', es: 'Desbloquea el arado con fertilizantes en granjas.', zh: '解锁农场施肥耕作方式。' },
  atmospheric_engine: { en: 'Unlocks Steam Pumps, Motor Industries, and Iron-Frame Construction.', ar: 'تفتح المضخات البخارية وصناعة المحركات والهياكل الحديدية.', es: 'Desbloquea bombas de vapor, motores y construcción de hierro.', zh: '解锁蒸汽泵、动力机械厂与铁架建筑。' },
  mechanized_workshops: { en: 'Unlocks Mechanized Looms and Lathes.', ar: 'تفتح الأنوال والمخارط الآلية.', es: 'Desbloquea telares y tornos mecánicos.', zh: '解锁机械织机与车床。' },
  railways: { en: 'Unlocks Railway buildings to boost State Infrastructure.', ar: 'تفتح بناء السكك الحديدية لتعزيز البنية التحتية.', es: 'Desbloquea ferrocarriles para aumentar la infraestructura.', zh: '解锁铁路建筑以提升各省基础设施。' },
  bessemer_process: { en: 'Unlocks Bessemer Steel, Steel Tools, and Steel-Frame Construction.', ar: 'تفتح صلب بيسمر وأدوات الصلب والهياكل الفولاذية.', es: 'Desbloquea acero Bessemer, herramientas y estructuras de acero.', zh: '解锁贝塞麦炼钢、钢制工具与钢架建筑。' },
  mechanized_farming: { en: 'Unlocks Steam Threshing in Wheat Farms.', ar: 'تفتح الدرس بالبخار في مزارع القمح.', es: 'Desbloquea la trilla a vapor en granjas de trigo.', zh: '解锁小麦农场蒸汽脱粒。' },
  watertube_boiler: { en: 'Increases industrial output efficiency and coal savings.', ar: 'ترفع كفاءة المصانع وتوفر استهلاك الفحم.', es: 'Aumenta la eficiencia industrial y ahorra carbón.', zh: '提高工业产出效率并节省煤炭。' },
  nitroglycerin: { en: 'Boosts deep mining and industrial GDP output (+8% GDP).', ar: 'تعزز التعدين العميق والناتج الصناعي (+8% ناتج محلي).', es: 'Impulsa la minería profunda y el PIB (+8%).', zh: '提升深井采矿与工业GDP（+8%）。' },
  open_hearth_steel: { en: 'Pinnacle steel production and booming infrastructure capacity.', ar: 'ذروة إنتاج الصلب وسعة البنية التحتية.', es: 'Cúspide de la producción de acero e infraestructura.', zh: '巅峰炼钢产量与强大基础设施容量。' },
  electrical_generation: { en: 'Electrifies factories and boosts national GDP (+18%).', ar: 'تُدخِل الكهرباء للمصانع وترفع الناتج القومي (+18%).', es: 'Electrifica fábricas y aumenta el PIB nacional (+18%).', zh: '实现工厂电气化并提升全国GDP（+18%）。' },
  standing_army: { en: '+15% Battalion combat effectiveness.', ar: '+15% فعالية قتالية للكتائب.', es: '+15% eficacia de combate de batallones.', zh: '部队战斗力 +15%。' },
  percussion_cap: { en: 'Improves volley reliability and infantry offense.', ar: 'تحسّن دقة الإطلاق وقوة هجوم المشاة.', es: 'Mejora la fiabilidad del fuego y ataque de infantería.', zh: '提高齐射可靠性与步兵进攻力。' },
  rifling: { en: 'Unlocks Skirmish Infantry and Rifle manufacturing.', ar: 'تفتح مشاة المناوشة وتصنيع البنادق المحلزنة.', es: 'Desbloquea infantería de escaramuza y fabricación de rifles.', zh: '解锁散兵步兵与来复枪制造。' },
  general_staff: { en: '+20% frontline advance speed and war exhaustion resilience.', ar: '+20% سرعة تقدم الجبهة ومقاومة إنهاك الحرب.', es: '+20% velocidad de avance y resistencia al desgaste bélico.', zh: '前线推进速度 +20%，增强厌战抵抗力。' },
  ironclads: { en: 'Boosts naval prestige and wartime blockade leverage.', ar: 'تعزز الهيبة البحرية وقدرة الحصار البحري في الحروب.', es: 'Aumenta el prestigio naval y la capacidad de bloqueo.', zh: '提升海军威望与战时封锁能力。' },
  breech_loading: { en: 'Unlocks Trench Infantry and Breech-Loading Artillery.', ar: 'تفتح مشاة الخنادق ومدافع التحميل الخلفي.', es: 'Desbloquea infantería de trinchera y artillería de retrocarga.', zh: '解锁堑壕步兵与后装火炮。' },
  repeating_rifles: { en: 'Devastating firepower that dominates late-century fronts.', ar: 'قوة نارية هائلة تهيمن على جبهات أواخر القرن.', es: 'Potencia de fuego devastadora en frentes tardíos.', zh: '主宰世纪末战场的毁灭性火力。' },
  stock_exchange: { en: 'Unlocks Laissez-Faire, Protectionism, and Free Trade.', ar: 'تفتح الحرية الاقتصادية والحمائية والتجارة الحرة.', es: 'Desbloquea Laissez-Faire, Proteccionismo y Libre Comercio.', zh: '解锁自由放任、保护主义与自由贸易。' },
  democracy: { en: 'Unlocks Presidential Republic governance.', ar: 'تفتح نظام الجمهورية الرئاسية.', es: 'Desbloquea la República Presidencial.', zh: '解锁总统共和制政体。' },
  romanticism: { en: 'Boosts prestige and expands middle-class cultural clout.', ar: 'ترفع الهيبة وتعزز نفوذ الطبقة الوسطى الثقافية.', es: 'Aumenta el prestigio y la influencia cultural.', zh: '提升国家威望与中产阶级文化影响力。' },
  empiricism: { en: 'Unlocks Public Schools, Science Universities, and Labor Regulations.', ar: 'تفتح المدارس الحكومية وجامعات العلوم وتنظيم العمل.', es: 'Desbloquea escuelas públicas, universidades y regulación laboral.', zh: '解锁公立学校、科学大学与劳工监管。' },
  egalitarianism: { en: 'Unlocks Parliamentary Republic and Proportional Taxation.', ar: 'تفتح الجمهورية البرلمانية والضريبة النسبية.', es: 'Desbloquea República Parlamentaria e Impuesto Proporcional.', zh: '解锁议会共和制与比例税。' },
  nationalism: { en: 'Increases Authority, Loyalist conversion, and diplomatic sway.', ar: 'ترفع السلطة وكسب الموالين والنفوذ الدبلوماسي.', es: 'Aumenta autoridad, leales e influencia diplomática.', zh: '提升权威、忠诚派转化与外交影响力。' },
  dialectics: { en: 'Unlocks Command Economy and Graduated Taxation.', ar: 'تفتح الاقتصاد الموجه والضريبة التصاعدية.', es: 'Desbloquea Economía Dirigida e Impuesto Progresivo.', zh: '解锁计划经济与累进税。' },
  central_banking: { en: 'Sharply lowers interest rates and expands national credit limit.', ar: 'تخفض الفوائد بحدة وتوسع سقف الائتمان الوطني.', es: 'Reduce intereses y amplía el límite de crédito nacional.', zh: '大幅降低利率并扩大国家信用上限。' },
};

export const STATE_NAMES: Record<string, LocalizedEntry> = {
  home_counties: { en: 'Home Counties', ar: 'مقاطعات لندن', es: 'Condados de Londres', zh: '伦敦郡' },
  lancashire: { en: 'Lancashire', ar: 'لانكشير', es: 'Lancashire', zh: '兰开夏' },
  scotland: { en: 'Scotland', ar: 'اسكتلندا', es: 'Escocia', zh: '苏格兰' },
  ile_de_france: { en: 'Île-de-France', ar: 'إيل دو فرانس (باريس)', es: 'Isla de Francia', zh: '法兰西岛' },
  normandy_north: { en: 'Normandy & Picardy', ar: 'نورماندي وبيكاردي', es: 'Normandía y Picardía', zh: '诺曼底与皮卡第' },
  rhone_south: { en: 'Rhône & Provence', ar: 'رون وبروفانس', es: 'Ródano y Provenza', zh: '罗讷与普罗旺斯' },
  brandenburg: { en: 'Brandenburg', ar: 'براندنبورغ (برلين)', es: 'Brandeburgo', zh: '勃兰登堡' },
  rhineland: { en: 'Rhineland', ar: 'راينلاند', es: 'Renania', zh: '莱茵兰' },
  silesia: { en: 'Silesia', ar: 'سيليزيا', es: 'Silesia', zh: '西里西亚' },
  austria_proper: { en: 'Austria', ar: 'النمسا (فيينا)', es: 'Austria', zh: '奥地利' },
  bohemia: { en: 'Bohemia', ar: 'بوهيميا (براغ)', es: 'Bohemia', zh: '波希米亚' },
  hungary: { en: 'Hungary', ar: 'المجر', es: 'Hungría', zh: '匈牙利' },
  ingria_petersburg: { en: 'Ingria', ar: 'إنغريا (بطرسبرغ)', es: 'Ingria', zh: '英格里亚' },
  moscow: { en: 'Moscow', ar: 'موسكو', es: 'Moscú', zh: '莫斯科' },
  ukraine: { en: 'Ukraine & Donbas', ar: 'أوكرانيا ودونباس', es: 'Ucrania y Donbás', zh: '乌克兰与顿巴斯' },
  rumelia_istanbul: { en: 'Eastern Thrace', ar: 'تراقيا الشرقية (إسطنبول)', es: 'Tracia Oriental', zh: '东色雷斯' },
  anatolia: { en: 'Anatolia', ar: 'الأناضول', es: 'Anatolia', zh: '安纳托利亚' },
  iraq: { en: 'Iraq', ar: 'العراق (بغداد)', es: 'Irak', zh: '伊拉克' },
  lower_egypt: { en: 'Lower Egypt', ar: 'الوجه البحري (القاهرة)', es: 'Bajo Egipto', zh: '下埃及' },
  upper_egypt: { en: 'Upper Egypt', ar: 'صعيد مصر', es: 'Alto Egipto', zh: '上埃及' },
  levant_syria: { en: 'Syria & Levant', ar: 'سوريا وبلاد الشام', es: 'Siria y Levante', zh: '叙利亚与黎凡特' },
  new_york: { en: 'New York', ar: 'نيويورك', es: 'Nueva York', zh: '纽约' },
  pennsylvania: { en: 'Pennsylvania', ar: 'بنسلفانيا', es: 'Pensilvania', zh: '宾夕法尼亚' },
  virginia_south: { en: 'Virginia', ar: 'فرجينيا', es: 'Virginia', zh: '弗吉尼亚' },
  kanto_edo: { en: 'Kanto', ar: 'كانتو (إيدو)', es: 'Kanto', zh: '关东' },
  kansai_kyoto: { en: 'Kansai', ar: 'كانساي (كيوتو)', es: 'Kansai', zh: '关西' },
  kyushu: { en: 'Kyushu', ar: 'كيوشو', es: 'Kyushu', zh: '九州' },
  ireland: { en: 'Ireland (Dublin)', ar: 'أيرلندا (دبلن)', es: 'Irlanda (Dublín)', zh: '爱尔兰（都柏林）' },
  wales: { en: 'Wales (Cardiff)', ar: 'ويلز (كارديف)', es: 'Gales (Cardiff)', zh: '威尔士（加的夫）' },
  bordeaux: { en: 'Bordeaux', ar: 'بوردو', es: 'Burdeos', zh: '波尔多' },
  marseille: { en: 'Marseille', ar: 'مرسيليا', es: 'Marsella', zh: '马赛' },
  east_prussia: { en: 'East Prussia (Königsberg)', ar: 'بروسيا الشرقية', es: 'Prusia Oriental', zh: '东普鲁士' },
  bavaria: { en: 'Bavaria (Munich)', ar: 'بافاريا (ميونخ)', es: 'Baviera (Múnich)', zh: '巴伐利亚（慕尼黑）' },
  venetia: { en: 'Venetia (Venice)', ar: 'البندقية', es: 'Venecia', zh: '威尼斯' },
  galicia: { en: 'Galicia (Kraków)', ar: 'غاليشيا (كراكوف)', es: 'Galitzia (Cracovia)', zh: '加利西亚（克拉科夫）' },
  finland: { en: 'Finland (Helsinki)', ar: 'فنلندا (هلسنكي)', es: 'Finlandia (Helsinki)', zh: '芬兰（赫尔辛基）' },
  crimea: { en: 'Crimea (Sevastopol)', ar: 'القرم (سيفاستوبول)', es: 'Crimea (Sebastopol)', zh: '克里米亚（塞瓦斯托波尔）' },
  thessaloniki: { en: 'Thessaloniki', ar: 'سالونيك', es: 'Tesalónica', zh: '塞萨洛尼基' },
  hejaz: { en: 'Hejaz (Jeddah)', ar: 'الحجاز (جدة)', es: 'Hiyaz (Yeda)', zh: '汉志（吉达）' },
  alexandria: { en: 'Alexandria', ar: 'الإسكندرية', es: 'Alejandría', zh: '亚历山大' },
  sudan_khartoum: { en: 'Khartoum (Sudan)', ar: 'الخرطوم (السودان)', es: 'Jartum (Sudán)', zh: '喀土穆（苏丹）' },
  massachusetts: { en: 'Massachusetts (Boston)', ar: 'ماساتشوستس (بوسطن)', es: 'Massachusetts (Boston)', zh: '马萨诸塞（波士顿）' },
  california: { en: 'California', ar: 'كاليفورنيا', es: 'California', zh: '加利福尼亚' },
  osaka: { en: 'Osaka', ar: 'أوساكا', es: 'Osaka', zh: '大阪' },
  hokkaido: { en: 'Hokkaido (Sapporo)', ar: 'هوكايدو (سابورو)', es: 'Hokkaido (Sapporo)', zh: '北海道（札幌）' },
};

export const NATION_NAMES: Record<string, LocalizedEntry> = {
  gbr: { en: 'British Empire', ar: 'الإمبراطورية البريطانية', es: 'Imperio Británico', zh: '大英帝国' },
  fra: { en: 'France', ar: 'فرنسا', es: 'Francia', zh: '法国' },
  pru: { en: 'Prussia', ar: 'بروسيا', es: 'Prusia', zh: '普鲁士' },
  aus: { en: 'Austrian Empire', ar: 'الإمبراطورية النمساوية', es: 'Imperio Austríaco', zh: '奥地利帝国' },
  rus: { en: 'Russian Empire', ar: 'الإمبراطورية الروسية', es: 'Imperio Ruso', zh: '俄罗斯帝国' },
  tur: { en: 'Ottoman Empire', ar: 'الدولة العثمانية', es: 'Imperio Otomano', zh: '奥斯曼帝国' },
  egy: { en: 'Egypt', ar: 'مصر', es: 'Egipto', zh: '埃及' },
  usa: { en: 'United States', ar: 'الولايات المتحدة', es: 'Estados Unidos', zh: '美利坚合众国' },
  jap: { en: 'Japan', ar: 'اليابان', es: 'Japón', zh: '日本' },
};

export const DECREE_TEXT: Record<DecreeId, { name: LocalizedEntry; desc: LocalizedEntry; effect: LocalizedEntry }> = {
  road_maintenance: {
    name: { en: 'Road Maintenance', ar: 'صيانة الطرق والمواصلات', es: 'Mantenimiento Vial', zh: '道路维护' },
    desc: { en: 'Boosts local infrastructure and market access.', ar: 'تحسين البنية التحتية والوصول إلى السوق الإقليمي.', es: 'Mejora la infraestructura y el acceso al mercado.', zh: '提升当地基础设施与市场准入。' },
    effect: { en: '+15% Market Access · +20 Infra', ar: '+15% وصول للسوق · +20 بنية', es: '+15% Acceso · +20 Infra.', zh: '+15% 市场准入 · +20 基础设施' },
  },
  encourage_manufacturing: {
    name: { en: 'Encourage Manufacturing', ar: 'تشجيع الصناعة', es: 'Fomentar Manufactura', zh: '鼓励制造业' },
    desc: { en: 'Subsidizes tools and boosts factory output.', ar: 'دعم المصانع والورش لرفع الإنتاج الصناعي.', es: 'Impulsa fábricas y producción industrial.', zh: '补贴工具并提高工厂产出。' },
    effect: { en: '+20% Factory Output', ar: '+20% إنتاجية المصانع', es: '+20% Prod. Fabril', zh: '+20% 工厂产出' },
  },
  encourage_agriculture: {
    name: { en: 'Encourage Agriculture', ar: 'تشجيع الزراعة', es: 'Fomentar Agricultura', zh: '鼓励农业' },
    desc: { en: 'Expands harvests and rural productivity.', ar: 'تحفيز المزارع وتوسيع المحاصيل الأساسية.', es: 'Amplía cosechas y productividad rural.', zh: '扩大收成与农村生产力。' },
    effect: { en: '+22% Farm Output', ar: '+22% إنتاج الحبوب والمزارع', es: '+22% Prod. Agrícola', zh: '+22% 农场产出' },
  },
  social_mobility: {
    name: { en: 'Promote Social Mobility', ar: 'الحراك الاجتماعي', es: 'Movilidad Social', zh: '促进社会流动' },
    desc: { en: 'Accelerates education and workforce qualifications.', ar: 'تأهيل العمال ورفع نسبة التعليم ومحو الأمية.', es: 'Acelera educación y cualificación laboral.', zh: '加速教育与劳动力素质提升。' },
    effect: { en: '+Faster Literacy Gain', ar: '+تعليم أسرع للسكان', es: '+Alfabetización Rápida', zh: '+加快识字率增长' },
  },
  emergency_relief: {
    name: { en: 'Emergency Relief', ar: 'الإغاثة الطارئة', es: 'Auxilio de Emergencia', zh: '紧急救济' },
    desc: { en: 'Raises Standard of Living and calms unrest.', ar: 'توزيع المؤن لرفع مستوى المعيشة وتهدئة الغضب.', es: 'Eleva el nivel de vida y calma el malestar.', zh: '提高生活水平并平息动荡。' },
    effect: { en: '+SoL · -Radicals', ar: '+معيشة · -متشددون', es: '+Nivel Vida · -Radicales', zh: '+生活水平 · -激进派' },
  },
  violent_suppression: {
    name: { en: 'Violent Suppression', ar: 'القمع الأمني', es: 'Represión Armada', zh: '武力镇压' },
    desc: { en: 'Deploys security forces to curb radicalism.', ar: 'نشر قوات الأمن لخفض الاضطرابات بالقوة.', es: 'Despliega seguridad para frenar radicales.', zh: '部署保安力量遏制激进势力。' },
    effect: { en: '-35% Radical Growth', ar: '-35% نمو المتشددين', es: '-35% Radicalización', zh: '-35% 激进派增长' },
  },
  greener_grass: {
    name: { en: 'Greener Grass Campaign', ar: 'حملة الهجرة والاستيطان', es: 'Campaña de Inmigración', zh: '吸引移民运动' },
    desc: { en: 'Attracts migrants and accelerates population growth.', ar: 'جذب العمال والمهاجرين للعمل في هذا الإقليم.', es: 'Atrae inmigrantes y acelera crecimiento demográfico.', zh: '吸引移民并加快人口增长。' },
    effect: { en: '+Migration & Pop Growth', ar: '+نمو سكاني سريع', es: '+Migración y Población', zh: '+移民与人口增长' },
  },
};

export const INSTITUTION_TEXT: Record<InstitutionId, { name: LocalizedEntry; desc: LocalizedEntry; effect: LocalizedEntry }> = {
  education: {
    name: { en: 'Education System', ar: 'نظام التعليم العام', es: 'Sistema Educativo', zh: '教育体系' },
    desc: { en: 'Public schools raising literacy and innovation.', ar: 'مدارس ومناهج ترفع معدل القراءة والابتكار.', es: 'Escuelas que elevan alfabetización e innovación.', zh: '提升识字率与创新能力的学校体系。' },
    effect: { en: '+Literacy & Research', ar: '+تعليم أسبوعي وتقنية', es: '+Alfabetización e Inv.', zh: '+识字率与科研' },
  },
  police: {
    name: { en: 'Law Enforcement', ar: 'إنفاذ القانون والشرطة', es: 'Fuerzas del Orden', zh: '执法部门' },
    desc: { en: 'Reduces turmoil and radical conversion.', ar: 'حفظ النظام وتقليص المتشددين في المدن.', es: 'Reduce disturbios y radicalización.', zh: '减少动荡与激进转化。' },
    effect: { en: '-Radicals / week', ar: '-متشددون أسبوعياً', es: '-Radicales / sem.', zh: '-每周激进派' },
  },
  health: {
    name: { en: 'Health System', ar: 'النظام الصحي', es: 'Sistema de Salud', zh: '医疗卫生体系' },
    desc: { en: 'Hospitals improving mortality and living standards.', ar: 'مستشفيات وصحة عامة ترفع النمو والمعيشة.', es: 'Hospitales que mejoran natalidad y bienestar.', zh: '改善死亡率与生活水平的医院体系。' },
    effect: { en: '+Pop Growth & SoL', ar: '+نمو سكاني ومعيشة', es: '+Crec. Pob. y Vida', zh: '+人口增长与生活' },
  },
  welfare: {
    name: { en: 'Social Security', ar: 'الضمان الاجتماعي', es: 'Seguridad Social', zh: '社会保障' },
    desc: { en: 'Supports poor strata and boosts loyalists.', ar: 'رعاية الطبقات العاملة وكسب ولائها للحكومة.', es: 'Apoya a trabajadores y aumenta leales.', zh: '扶持底层民众并增加忠诚派。' },
    effect: { en: '+Loyalists · +SoL', ar: '+ولاء · +معيشة', es: '+Leales · +Vida', zh: '+忠诚派 · +生活' },
  },
  colonial: {
    name: { en: 'Colonial Affairs', ar: 'الشؤون الاستعمارية والتجارية', es: 'Asuntos Coloniales', zh: '殖民事务' },
    desc: { en: 'Expands overseas trade reach and prestige.', ar: 'توسيع النفوذ البحري والمكانة الدولية.', es: 'Amplía alcance comercial marítimo y prestigio.', zh: '扩大海外贸易与国家威望。' },
    effect: { en: '+Prestige & Tariffs', ar: '+هيبة وعائد تجارة', es: '+Prestigio y Aranceles', zh: '+威望与关税' },
  },
};

export const TARIFF_TEXT: Record<TariffStance, { name: LocalizedEntry; desc: LocalizedEntry }> = {
  protect: {
    name: { en: 'Protect Domestic', ar: 'حماية الصناعة المحلية', es: 'Proteger Mercado Local', zh: '保护本国产业' },
    desc: { en: 'High import duties boost treasury revenue with smaller volume.', ar: 'رسوم مرتفعة على الواردات ترفع دخل الخزينة وتقلص حجم التبادل.', es: 'Aranceles altos que elevan ingresos con menor volumen.', zh: '高进口关税增加财政收入但缩减贸易量。' },
  },
  balanced: {
    name: { en: 'Balanced Duties', ar: 'تعريفة متوازنة', es: 'Aranceles Equilibrados', zh: '均衡关税' },
    desc: { en: 'Balanced revenue and trade flow across your market.', ar: 'توازن معتدل بين إيرادات الجمارك وتدفق البضائع.', es: 'Equilibrio entre ingresos aduaneros y flujo comercial.', zh: '在关税收入与市场流通间保持平衡。' },
  },
  export: {
    name: { en: 'Encourage Exports', ar: 'تحفيز التجارة والتصدير', es: 'Fomentar Exportaciones', zh: '鼓励出口贸易' },
    desc: { en: 'Low duties expand trade volume and merchant profits.', ar: 'رسوم مخفضة تزيد الأرباح التجارية وحجم السوق.', es: 'Aranceles bajos que expanden comercio y ganancias.', zh: '低关税扩大贸易规模与商人利润。' },
  },
};

export const IG_NAMES: Record<InterestGroupId, LocalizedEntry> = {
  landowners: { en: 'Landowners', ar: 'ملاك الأراضي', es: 'Terratenientes', zh: '地主' },
  devout: { en: 'Devout', ar: 'المتدينون', es: 'Devotos', zh: '虔诚派' },
  armed_forces: { en: 'Armed Forces', ar: 'القوات المسلحة', es: 'Fuerzas Armadas', zh: '武装部队' },
  industrialists: { en: 'Industrialists', ar: 'الصناعيون', es: 'Industriales', zh: '工业家' },
  intelligentsia: { en: 'Intelligentsia', ar: 'المثقفون', es: 'Intelectuales', zh: '知识分子' },
  rural_folk: { en: 'Rural Folk', ar: 'أهل الريف', es: 'Población Rural', zh: '乡村民众' },
  trade_unions: { en: 'Trade Unions', ar: 'النقابات العمالية', es: 'Sindicatos', zh: '工会' },
  petite_bourgeoisie: { en: 'Petite Bourgeoisie', ar: 'البرجوازية الصغيرة', es: 'Pequeña Burguesía', zh: '小资产阶级' },
};

export const DIFFICULTY_TEXT: Record<string, { label: LocalizedEntry; desc: LocalizedEntry }> = {
  gbr: {
    label: { en: 'Easy · World Hegemon', ar: 'سهل · مهيمن عالمي', es: 'Fácil · Potencia Mundial', zh: '简单 · 世界霸主' },
    desc: { en: 'Dominant industry, cheap credit, and unmatched imperial deterrence.', ar: 'اقتصاد صناعي متفوق، فوائد دين منخفضة، وهيبة دولية تردع الخصوم.', es: 'Industria dominante, crédito barato y gran disuasión imperial.', zh: '领先工业、低息信贷与无敌帝国威慑。' },
  },
  fra: {
    label: { en: 'Moderate · Great Power', ar: 'متوسط سهل · قوة عظمى', es: 'Moderado · Gran Potencia', zh: '中等 · 列强' },
    desc: { en: 'Strong army and finances tempered by lively domestic factions.', ar: 'قاعدة صناعية وعسكرية قوية مع بعض الاحتقان السياسي الداخلي.', es: 'Ejército y finanzas fuertes con facciones internas activas.', zh: '强大的军力与财政，伴随活跃国内派系。' },
  },
  usa: {
    label: { en: 'Moderate · Rising Power', ar: 'متوسط · قوة صاعدة', es: 'Moderado · Potencia Emergente', zh: '中等 · 崛起大国' },
    desc: { en: 'Abundant land and growth balanced by regional political friction.', ar: 'ثروات هائلة واستقرار جغرافي مع توترات حول الضرائب والنظام الداخلي.', es: 'Tierras abundantes y crecimiento con tensiones regionales.', zh: '资源丰饶且增长迅猛，面临地区政治摩擦。' },
  },
  pru: {
    label: { en: 'Balanced · Iron Kingdom', ar: 'متوازن · قوة عسكرية', es: 'Equilibrado · Reino de Hierro', zh: '均衡 · 铁血王国' },
    desc: { en: 'Disciplined army and rising industry surrounded by major rivals.', ar: 'جيش متفوق وصناعة صاعدة وسط جيران أقوياء وتنافس أوروبي شديد.', es: 'Ejército disciplinado e industria emergente entre rivales.', zh: '纪律严明的军队与兴起的工业，强敌环伺。' },
  },
  rus: {
    label: { en: 'Challenging · Vast Empire', ar: 'متوازن صعب · إمبراطورية شاسعة', es: 'Desafiante · Vasto Imperio', zh: '挑战 · 辽阔帝国' },
    desc: { en: 'Immense manpower slowed by serfdom, low literacy, and noble resistance.', ar: 'عدد سكاني ضخم لكن البنية التحتية ضعيفة ومقاومة الإصلاح عالية.', es: 'Enorme población frenada por servidumbre y baja alfabetización.', zh: '人力庞大，但受农奴制、低识字率与贵族阻力拖累。' },
  },
  aus: {
    label: { en: 'Hard · Multi-Ethnic Empire', ar: 'صعب نسبياً · إمبراطورية متعددة', es: 'Difícil · Imperio Multiétnico', zh: '困难 · 多民族帝国' },
    desc: { en: 'Strong core facing fierce nationalist unrest and conservative inertia.', ar: 'ثروة جيدة لكن القوميات المتعددة والمحافظين يعرقلون القوانين الجديدة.', es: 'Núcleo sólido con agitación nacionalista y freno conservador.', zh: '核心富饶，却面临民族主义动荡与保守阻力。' },
  },
  tur: {
    label: { en: 'Very Hard · Sick Man', ar: 'صعب · الرجل المريض', es: 'Muy Difícil · Imperio en Crisis', zh: '极难 · 改革危局' },
    desc: { en: 'Steep borrowing rates, restless provinces, and urgent reform pressure.', ar: 'فوائد دين مرتفعة، تهديدات خارجية متكررة، وحاجة عاجلة لإصلاح التنظيمات.', es: 'Intereses altos, provincias inquietas y reformas urgentes.', zh: '借贷利率高昂、行省动荡，亟需体制改革。' },
  },
  egy: {
    label: { en: 'Very Hard · Besieged Revival', ar: 'صعب · نهضة محاصرة', es: 'Muy Difícil · Renacimiento Sitiado', zh: '极难 · 围困中的复兴' },
    desc: { en: 'Ambitious industry threatened by rival empires and scarce minerals.', ar: 'إصلاحات صناعية واعدة لكنك تحت ضغط القوى العظمى وشح الفحم والحديد.', es: 'Industria ambiciosa amenazada por imperios y escasez mineral.', zh: '雄心勃勃的工业化，面临列强压力与矿产匮乏。' },
  },
  jap: {
    label: { en: 'Expert · Feudal Isolation', ar: 'خبير · عزلة الإقطاعي', es: 'Experto · Aislamiento Feudal', zh: '专家 · 幕府锁国' },
    desc: { en: 'Late industrialization, intense foreign threats, and shogunate resistance.', ar: 'انطلاق من الصفر الصناعي تحت ضغط التجارة الغربية ومقاومة الساموراي.', es: 'Industrialización tardía, presión extranjera y resistencia feudal.', zh: '工业起步晚，面临西方压力与武士阶层阻力。' },
  },
};

export const UI_LABELS = {
  search: { en: 'Search...', ar: 'بحث...', es: 'Buscar...', zh: '搜索...' },
  all: { en: 'All', ar: 'الكل', es: 'Todo', zh: '全部' },
  raw: { en: 'Raw', ar: 'خام', es: 'Materias Primas', zh: '原材料' },
  industrial: { en: 'Industrial', ar: 'صناعية', es: 'Industrial', zh: '工业品' },
  consumer: { en: 'Consumer', ar: 'استهلاكية', es: 'Consumo', zh: '消费品' },
  military: { en: 'Military', ar: 'عسكرية', es: 'Militar', zh: '军用品' },
  overview: { en: 'Overview', ar: 'نظرة عامة', es: 'Resumen', zh: '概览' },
  buildings: { en: 'Buildings', ar: 'المباني', es: 'Edificios', zh: '建筑' },
  population: { en: 'Population', ar: 'السكان', es: 'Población', zh: '人口' },
  localPrices: { en: 'Local Prices', ar: 'الأسعار المحلية', es: 'Precios Locales', zh: '本地价格' },
  decrees: { en: 'Decrees', ar: 'المراسيم', es: 'Decretos', zh: '法令' },
  institutions: { en: 'Institutions', ar: 'المؤسسات', es: 'Instituciones', zh: '机构' },
  government: { en: 'Government', ar: 'الحكومة', es: 'Gobierno', zh: '政府' },
  laws: { en: 'Laws', ar: 'القوانين', es: 'Leyes', zh: '法律' },
  movements: { en: 'Movements', ar: 'الحركات', es: 'Movimientos', zh: '政治运动' },
  market: { en: 'Market', ar: 'السوق', es: 'Mercado', zh: '市场' },
  goods: { en: 'Goods', ar: 'السلع', es: 'Bienes', zh: '商品' },
  tradeRoutes: { en: 'Trade Routes', ar: 'طرق التجارة', es: 'Rutas Comerciales', zh: '贸易路线' },
  tariffs: { en: 'Tariffs', ar: 'الجمارك', es: 'Aranceles', zh: '关税' },
  price: { en: 'Price', ar: 'السعر', es: 'Precio', zh: '价格' },
  change: { en: 'Change', ar: 'التغير', es: 'Cambio', zh: '涨跌' },
  supply: { en: 'Supply', ar: 'المعروض', es: 'Oferta', zh: '供给' },
  demand: { en: 'Demand', ar: 'الطلب', es: 'Demanda', zh: '需求' },
  imports: { en: 'Imports', ar: 'الواردات', es: 'Importaciones', zh: '进口' },
  exports: { en: 'Exports', ar: 'الصادرات', es: 'Exportaciones', zh: '出口' },
  expand: { en: 'Expand', ar: 'توسعة', es: 'Ampliar', zh: '扩建' },
  construct: { en: 'Build', ar: 'بناء', es: 'Construir', zh: '建造' },
  close: { en: 'Close', ar: 'إغلاق', es: 'Cerrar', zh: '关闭' },
  enact: { en: 'Enact', ar: 'سنّ القانون', es: 'Promulgar', zh: '颁布' },
  cancel: { en: 'Cancel', ar: 'إلغاء', es: 'Cancelar', zh: '取消' },
  active: { en: 'Active', ar: 'نشط', es: 'Activo', zh: '生效中' },
  week: { en: 'wk', ar: 'أسبوع', es: 'sem', zh: '周' },
  profit: { en: 'Profit', ar: 'الربح', es: 'Beneficio', zh: '利润' },
  literacy: { en: 'Literacy', ar: 'التعليم', es: 'Alfabetización', zh: '识字率' },
  sol: { en: 'SoL', ar: 'المعيشة', es: 'Nivel de Vida', zh: '生活水平' },
  infra: { en: 'Infrastructure', ar: 'البنية التحتية', es: 'Infraestructura', zh: '基础设施' },
  access: { en: 'Market Access', ar: 'الوصول للسوق', es: 'Acceso al Mercado', zh: '市场准入' },
  radicals: { en: 'Radicals', ar: 'المتشددون', es: 'Radicales', zh: '激进派' },
  loyalists: { en: 'Loyalists', ar: 'الموالون', es: 'Leales', zh: '忠诚派' },
  legitimacy: { en: 'Legitimacy', ar: 'الشرعية', es: 'Legitimidad', zh: '合法性' },
  diplomacy: { en: 'Diplomacy', ar: 'الدبلوماسية', es: 'Diplomacia', zh: '外交' },
  war: { en: 'War', ar: 'الحرب', es: 'Guerra', zh: '战争' },
  peace: { en: 'Peace', ar: 'السلام', es: 'Paz', zh: '和平' },
  army: { en: 'Army', ar: 'الجيش', es: 'Ejército', zh: '陆军' },
  navy: { en: 'Navy', ar: 'الأسطول', es: 'Armada', zh: '海军' },
  worldMap: { en: 'World Map', ar: 'العودة للخريطة', es: 'Mapa Mundial', zh: '返回地图' },
  back: { en: 'Back', ar: 'رجوع', es: 'Volver', zh: '返回' },
  research: { en: 'Research', ar: 'البحث', es: 'Investigación', zh: '研究' },
  income: { en: 'Income', ar: 'الإيرادات', es: 'Ingresos', zh: '收入' },
  expenses: { en: 'Expenses', ar: 'المصروفات', es: 'Gastos', zh: '支出' },
  balance: { en: 'Balance', ar: 'الرصيد', es: 'Saldo', zh: '盈亏' },
  treasury: { en: 'Treasury', ar: 'الخزينة', es: 'Tesoro', zh: '国库' },
  debt: { en: 'Debt', ar: 'الدين', es: 'Deuda', zh: '债务' },
  interest: { en: 'Interest', ar: 'الفائدة', es: 'Intereses', zh: '利息' },
  taxes: { en: 'Taxes', ar: 'الضرائب', es: 'Impuestos', zh: '税收' },
  wages: { en: 'Wages', ar: 'الأجور', es: 'Salarios', zh: '工资' },
  economy: { en: 'Economy', ar: 'الاقتصاد', es: 'Economía', zh: '经济' },
  politics: { en: 'Politics', ar: 'السياسة', es: 'Política', zh: '政治' },
  technology: { en: 'Technology', ar: 'التقنية', es: 'Tecnología', zh: '科技' },
} as const;

export function trGood(id: GoodId | string, lang: Language, fallback?: string): string {
  const entry = GOOD_NAMES[id as GoodId];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trBuilding(id: BuildingTypeId | string, lang: Language, fallback?: string): string {
  const entry = BUILDING_NAMES[id as BuildingTypeId];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trPM(id: string, lang: Language, fallback?: string): string {
  const entry = PM_NAMES[id];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trLaw(id: LawId | string, lang: Language, fallback?: string): string {
  const entry = LAW_NAMES[id as LawId];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trLawDesc(id: LawId | string, lang: Language, fallback?: string): string {
  const entry = LAW_DESCS[id as LawId];
  return entry ? pickText(lang, entry) : fallback || '';
}

export function trLawCategory(id: LawCategoryId | string, lang: Language, fallback?: string): string {
  const entry = LAW_CATEGORY_NAMES[id as LawCategoryId];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trTech(id: string, lang: Language, fallback?: string): string {
  const entry = TECH_NAMES[id];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trTechDesc(id: string, lang: Language, fallback?: string): string {
  const entry = TECH_DESCS[id];
  return entry ? pickText(lang, entry) : fallback || '';
}

export function trState(id: string, lang: Language, fallback?: string): string {
  const entry = STATE_NAMES[id];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trNation(id: string, lang: Language, fallback?: string): string {
  const entry = NATION_NAMES[id];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trDecree(id: DecreeId | string, lang: Language, field: 'name' | 'desc' | 'effect' = 'name', fallback?: string): string {
  const entry = DECREE_TEXT[id as DecreeId];
  return entry ? pickText(lang, entry[field]) : fallback || id;
}

export function trInstitution(id: InstitutionId | string, lang: Language, field: 'name' | 'desc' | 'effect' = 'name', fallback?: string): string {
  const entry = INSTITUTION_TEXT[id as InstitutionId];
  return entry ? pickText(lang, entry[field]) : fallback || id;
}

export function trTariff(id: TariffStance | string, lang: Language, field: 'name' | 'desc' = 'name', fallback?: string): string {
  const entry = TARIFF_TEXT[id as TariffStance];
  return entry ? pickText(lang, entry[field]) : fallback || id;
}

export function trIG(id: InterestGroupId | string, lang: Language, fallback?: string): string {
  const entry = IG_NAMES[id as InterestGroupId];
  return entry ? pickText(lang, entry) : fallback || id;
}

export function trDifficulty(nationId: string, lang: Language, field: 'label' | 'desc' = 'label', fallback?: string): string {
  const entry = DIFFICULTY_TEXT[nationId] || DIFFICULTY_TEXT.pru;
  return entry ? pickText(lang, entry[field]) : fallback || '';
}

export function trUI(key: keyof typeof UI_LABELS, lang: Language): string {
  return pickText(lang, UI_LABELS[key]);
}

export const POPULATION_PROFESSION_NAMES: Record<string, LocalizedEntry> = {
  peasants: { en: 'Peasants', ar: 'فلاحون', es: 'Campesinos', zh: '农民' },
  laborers: { en: 'Laborers', ar: 'عمال', es: 'Obreros', zh: '劳工' },
  farmers: { en: 'Farmers', ar: 'مزارعون', es: 'Agricultores', zh: '农场主' },
  machinists: { en: 'Machinists', ar: 'فنيو آلات', es: 'Maquinistas', zh: '机械师' },
  engineers: { en: 'Engineers', ar: 'مهندسون', es: 'Ingenieros', zh: '工程师' },
  clerks: { en: 'Clerks', ar: 'كتبة', es: 'Empleados', zh: '文员' },
  bureaucrats: { en: 'Bureaucrats', ar: 'بيروقراطيون', es: 'Burócratas', zh: '官僚' },
  academics: { en: 'Academics', ar: 'أكاديميون', es: 'Académicos', zh: '学者' },
  clergymen: { en: 'Clergymen', ar: 'رجال دين', es: 'Clérigos', zh: '教士' },
  soldiers: { en: 'Servicemen', ar: 'جنود', es: 'Soldados', zh: '士兵' },
  officers: { en: 'Officers', ar: 'ضباط', es: 'Oficiales', zh: '军官' },
  aristocrats: { en: 'Aristocrats', ar: 'أرستقراطيون', es: 'Aristócratas', zh: '贵族' },
  capitalists: { en: 'Capitalists', ar: 'رأسماليون', es: 'Capitalistas', zh: '资本家' },
  shopkeepers: { en: 'Shopkeepers', ar: 'تجار تجزئة', es: 'Comerciantes', zh: '店主' },
};

export function trProfession(id: string, lang: Language, fallback?: string): string {
  const key = id.toLowerCase();
  const entry = POPULATION_PROFESSION_NAMES[key];
  return entry ? pickText(lang, entry) : fallback || id;
}

export const DISTRICT_TEXT: Record<
  'palace' | 'industry' | 'market' | 'residential' | 'transit' | 'university' | 'barracks',
  {
    short: LocalizedEntry;
    title: LocalizedEntry;
    titleEastern?: LocalizedEntry;
    titleCoastal?: LocalizedEntry;
    desc: LocalizedEntry;
  }
> = {
  palace: {
    short: { en: 'Palace Hall', ar: 'القصر/الديوان', es: 'Palacio', zh: '宫殿' },
    title: { en: 'Parliament Chamber & Capitol Hall', ar: 'قاعة البرلمان والقصر الإمبراطوري', es: 'Cámara Parlamentaria y Capitolio', zh: '议会大厅与帝国宫殿' },
    titleEastern: { en: 'Imperial Divan & Grand Dome Hall', ar: 'قاعة الديوان والقبة السلطانية', es: 'Diván Imperial y Gran Cúpula', zh: '帝国议事殿与穹顶大厅' },
    desc: { en: 'Seat of administration where decrees, budgets, and reforms are enacted.', ar: 'مركز الحكم وإدارة الأقاليم، تُصاغ داخله المراسيم والضرائب والميزانيات.', es: 'Sede del gobierno donde se aprueban decretos y presupuestos.', zh: '政务中枢，在此颁布法令、制定预算与推进改革。' },
  },
  industry: {
    short: { en: 'Foundry', ar: 'حي المصانع', es: 'Fundición', zh: '工厂区' },
    title: { en: 'Steam Foundry & Loom Hall Interior', ar: 'قلب المسبك والمصانع البخارية', es: 'Interior de Fundición y Telares', zh: '蒸汽铸造与织造大厅' },
    desc: { en: 'Iron boilers, steam pistons, and spinning looms driving industrial output.', ar: 'تروس حديدية وأفران صهر وآلات نسيج تعمل بالبخار لرفع الناتج القومي.', es: 'Calderas, pistones y telares que impulsan la producción industrial.', zh: '铁制锅炉、蒸汽活塞与纺纱机驱动工业增长。' },
  },
  market: {
    short: { en: 'Grand Market', ar: 'السوق الكبير', es: 'Gran Mercado', zh: '大市场' },
    title: { en: 'Victorian Glass Market & Exchange', ar: 'البورصة والسوق الفيكتوري المسقوف', es: 'Mercado de Cristal y Bolsa', zh: '维多利亚玻璃市场与交易所' },
    titleEastern: { en: 'Grand Covered Bazaar & Arcade', ar: 'الخان والسوق المغطى', es: 'Gran Bazar Cubierto', zh: '大巴扎与拱廊集市' },
    desc: { en: 'Merchants trade grain, fabric, coal, and iron under vaulted arches.', ar: 'تُعرض داخله الحبوب والمنسوجات والحديد والفحم وتُحدد أسعارها يومياً.', es: 'Comerciantes intercambian grano, tela, carbón y hierro.', zh: '商贾在穹顶长廊下交易粮食、布匹、煤炭与铁。' },
  },
  residential: {
    short: { en: 'Residential', ar: 'الأحياء السكنية', es: 'Residencial', zh: '住宅区' },
    title: { en: 'Victorian Townhouse Parlor & Tenements', ar: 'أروقة السكن والحرفيين', es: 'Barrio Residencial y Artesanos', zh: '市民街区与工匠住宅' },
    desc: { en: 'Furnishings, gas lamps, and hearth warmth reflect local living standards.', ar: 'يعكس مستوى الإضاءة والأثاث داخل المنازل رخاء السكان ومستوى المعيشة.', es: 'El mobiliario y las lámparas reflejan el nivel de vida local.', zh: '家具、煤气灯与炉火映射当地居民的生活水平。' },
  },
  transit: {
    short: { en: 'Port & Rail', ar: 'المحطة/الميناء', es: 'Puerto y Tren', zh: '车站/港口' },
    title: { en: 'Grand Iron Rail Terminal Interior', ar: 'قاعة محطة القطار البخارية', es: 'Terminal Ferroviaria de Hierro', zh: '钢铁火车总站大厅' },
    titleCoastal: { en: 'Steamship Quay & Rail Terminal', ar: 'رصيف الميناء وقاعة المحطة الحديدية', es: 'Muelle de Vapores y Terminal', zh: '轮船码头与铁路总站' },
    desc: { en: 'Steam locomotives and merchant hulls link your state to global trade.', ar: 'تربط القاطرات البخارية والسفن التجارية إقليمك بباقي أسواق العالم.', es: 'Locomotoras y vapores conectan la región al comercio global.', zh: '蒸汽机车与商船将本省与世界市场紧密相连。' },
  },
  university: {
    short: { en: 'University', ar: 'الجامعة', es: 'Universidad', zh: '大学' },
    title: { en: 'Royal Lecture Hall & Library', ar: 'قاعة المحاضرات والمكتبة الملكية', es: 'Aula Magna y Biblioteca Real', zh: '皇家讲堂与图书馆' },
    desc: { en: 'Vaulted bookshelves and brass globes accelerate national innovation.', ar: 'رفوف الكتب والمراصد الفلكية تسرّع من وتيرة البحث والابتكار العلمي.', es: 'Estanterías y globos aceleran la innovación científica.', zh: '满架典籍与黄铜地球仪加速国家科研创新。' },
  },
  barracks: {
    short: { en: 'Barracks', ar: 'الثكنة', es: 'Cuartel', zh: '兵营' },
    title: { en: 'Garrison Armory & Officer Hall', ar: 'ترسانة الأسلحة وساحة التدريب', es: 'Armería y Sala de Oficiales', zh: '驻军军械库与军官厅' },
    desc: { en: 'Racks of muskets, brass artillery, and campaign maps preparing regiments.', ar: 'صفوف البنادق والمدافع وخرائط الجبهات لتجهيز الجيوش ورفع الجاهزية.', es: 'Fusiles, cañones y mapas de campaña para alistar regimientos.', zh: '成排步枪、黄铜火炮与作战地图用于整训军队。' },
  },
};
