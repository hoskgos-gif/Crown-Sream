export interface NationVisualMeta {
  fill: string; // Authentic Victoria 3 watercolor tint
  border: string; // Darker soft border edge
  reliefFill: string; // Relief terrain mode tint
  rulerAr: string;
  rulerEn: string;
  rulerTitleAr: string;
  rulerTitleEn: string;
  rulerPortrait: string;
  govTypeAr: string;
  govTypeEn: string;
  religionAr: string;
  religionEn: string;
  cultureAr: string;
  cultureEn: string;
  flotillas: number;
  labelCoords: [number, number]; // [lon, lat]
  labelRotate?: number;
}

export const PLAYABLE_NATION_META: Record<string, NationVisualMeta> = {
  gbr: {
    fill: '#D87E7E',
    border: '#9C484A',
    reliefFill: '#B35356',
    rulerAr: 'الملك وليام الرابع',
    rulerEn: 'King William IV',
    rulerTitleAr: 'ملك المملكة المتحدة',
    rulerTitleEn: 'King of Great Britain',
    rulerPortrait: './src/assets/images/ruler_william_iv_1797937314460.jpg',
    govTypeAr: 'ملكية دستورية',
    govTypeEn: 'Constitutional Monarchy',
    religionAr: 'البروتستانتية الأنجليكانية',
    religionEn: 'Protestant (Anglican)',
    cultureAr: 'إنجليزية، اسكتلندية',
    cultureEn: 'English, Scottish',
    flotillas: 95,
    labelCoords: [-2.2, 54.0],
    labelRotate: -12,
  },
  fra: {
    fill: '#6B8CD4',
    border: '#3C5696',
    reliefFill: '#4567B0',
    rulerAr: 'الملك لويس فيليب',
    rulerEn: 'King Louis-Philippe',
    rulerTitleAr: 'ملك الفرنسيين',
    rulerTitleEn: 'King of the French',
    rulerPortrait: './src/assets/images/ruler_louis_philippe_1797937314736.jpg',
    govTypeAr: 'ملكية يوليو البرلمانية',
    govTypeEn: 'July Monarchy',
    religionAr: 'الكاثوليكية',
    religionEn: 'Catholic',
    cultureAr: 'فرنسية',
    cultureEn: 'French',
    flotillas: 54,
    labelCoords: [2.4, 46.8],
  },
  pru: {
    fill: '#4C7F94',
    border: '#2B5364',
    reliefFill: '#346175',
    rulerAr: 'فريدريش فيلهلم الثالث',
    rulerEn: 'Friedrich Wilhelm III',
    rulerTitleAr: 'ملك بروسيا',
    rulerTitleEn: 'King of Prussia',
    rulerPortrait: './src/assets/images/ruler_friedrich_wilhelm_iii_1797937317946.jpg',
    govTypeAr: 'ملكية بيروقراطية مطلقة',
    govTypeEn: 'Absolute Monarchy',
    religionAr: 'البروتستانتية',
    religionEn: 'Protestant',
    cultureAr: 'ألمانية شمالية',
    cultureEn: 'North German',
    flotillas: 14,
    labelCoords: [12.5, 52.3],
    labelRotate: -8,
  },
  aus: {
    fill: '#ECE9E1',
    border: '#9C968A',
    reliefFill: '#D4CFC2',
    rulerAr: 'الإمبراطور فرديناند الأول',
    rulerEn: 'Emperor Ferdinand I',
    rulerTitleAr: 'إمبراطور النمسا',
    rulerTitleEn: 'Emperor of Austria',
    rulerPortrait: './src/assets/images/ruler_ferdinand_i_1797937318002.jpg',
    govTypeAr: 'إمبراطورية هابسبورغ المطلقة',
    govTypeEn: 'Absolute Empire',
    religionAr: 'الكاثوليكية',
    religionEn: 'Catholic',
    cultureAr: 'ألمانية جنوبية، مجرية',
    cultureEn: 'South German, Hungarian',
    flotillas: 12,
    labelCoords: [16.8, 47.6],
  },
  rus: {
    fill: '#6FA15C',
    border: '#446D35',
    reliefFill: '#4C7E3D',
    rulerAr: 'القيصر نيقولا الأول',
    rulerEn: 'Tsar Nicholas I',
    rulerTitleAr: 'إمبراطور كل روسيا',
    rulerTitleEn: 'Emperor of All Russia',
    rulerPortrait: './src/assets/images/ruler_nicholas_i_1797937315882.jpg',
    govTypeAr: 'إمبراطورية قيصرية مطلقة',
    govTypeEn: 'Tsarist Autocracy',
    religionAr: 'الأرثوذكسية الشرقية',
    religionEn: 'Orthodox',
    cultureAr: 'روسية، أوكرانية',
    cultureEn: 'Russian, Ukrainian',
    flotillas: 32,
    labelCoords: [58.0, 60.5],
  },
  tur: {
    fill: '#B6C99E',
    border: '#728A5B',
    reliefFill: '#8CA373',
    rulerAr: 'السلطان محمود الثاني',
    rulerEn: 'Sultan Mahmud II',
    rulerTitleAr: 'خليفة المسلمين والسلطان',
    rulerTitleEn: 'Ottoman Sultan',
    rulerPortrait: './src/assets/images/ruler_mahmud_ii_1797937339082.jpg',
    govTypeAr: 'سلطنة مطلقة (التنظيمات)',
    govTypeEn: 'Sublime Porte Empire',
    religionAr: 'الإسلام (السني)',
    religionEn: 'Sunni Islam',
    cultureAr: 'تركية',
    cultureEn: 'Turkish',
    flotillas: 22,
    labelCoords: [34.2, 39.2],
  },
  egy: {
    fill: '#DFBA69',
    border: '#9C7830',
    reliefFill: '#C49A42',
    rulerAr: 'محمد علي باشا',
    rulerEn: 'Muhammad Ali Pasha',
    rulerTitleAr: 'والي مصر والسودان والشام',
    rulerTitleEn: 'Wali of Egypt & Levant',
    rulerPortrait: './src/assets/images/ruler_muhammad_ali_1797937338348.jpg',
    govTypeAr: 'إيالة ذات حكم ذاتي',
    govTypeEn: 'Autonomous Eyalet',
    religionAr: 'الإسلام (السني)',
    religionEn: 'Sunni Islam',
    cultureAr: 'مصرية، شامية',
    cultureEn: 'Misri, Mashriqi',
    flotillas: 28,
    labelCoords: [30.6, 26.8],
  },
  usa: {
    fill: '#6B92C2',
    border: '#3C5B85',
    reliefFill: '#476E9E',
    rulerAr: 'أندرو جاكسون',
    rulerEn: 'Andrew Jackson',
    rulerTitleAr: 'رئيس الولايات المتحدة',
    rulerTitleEn: 'President of the USA',
    rulerPortrait: './src/assets/images/ruler_andrew_jackson_1797937339428.jpg',
    govTypeAr: 'جمهورية رئاسية فيدرالية',
    govTypeEn: 'Presidential Republic',
    religionAr: 'البروتستانتية',
    religionEn: 'Protestant',
    cultureAr: 'أمريكية',
    cultureEn: 'Yankee, Dixie',
    flotillas: 26,
    labelCoords: [-97.0, 39.0],
  },
  jap: {
    fill: '#CE6B62',
    border: '#8D3A33',
    reliefFill: '#A84840',
    rulerAr: 'توكوغاوا إييناري',
    rulerEn: 'Tokugawa Ienari',
    rulerTitleAr: 'الشوغون الأعظم',
    rulerTitleEn: 'Shogun of Japan',
    rulerPortrait: './src/assets/images/ruler_tokugawa_ienari_1797937340156.jpg',
    govTypeAr: 'شوغونية إقطاعية',
    govTypeEn: 'Tokugawa Shogunate',
    religionAr: 'الماهايانا والشنتو',
    religionEn: 'Mahayana / Shinto',
    cultureAr: 'يابانية',
    cultureEn: 'Japanese',
    flotillas: 8,
    labelCoords: [138.8, 36.2],
  },
};

// Map ISO numeric country code -> playable nationId OR default stateId
export const ISO_TO_PLAYABLE_NATION: Record<string, string> = {
  // Great Britain & Ireland
  '826': 'gbr',
  '372': 'gbr',
  // France
  '250': 'fra',
  // Prussia (Germany + Poland west)
  '276': 'pru',
  '616': 'pru',
  // Austria (Habsburg Empire)
  '040': 'aus',
  '348': 'aus',
  '203': 'aus',
  '703': 'aus',
  '191': 'aus',
  '705': 'aus',
  // Russia (incl. Belarus, Ukraine, Baltic, Kazakhstan steppes)
  '643': 'rus',
  '112': 'rus',
  '804': 'rus',
  '233': 'rus',
  '428': 'rus',
  '440': 'rus',
  '246': 'rus',
  '398': 'rus',
  // Ottoman Empire
  '792': 'tur',
  '100': 'tur',
  '368': 'tur',
  '807': 'tur',
  '008': 'tur',
  '070': 'tur',
  '499': 'tur',
  // Egypt (Muhammad Ali Pasha's 1836 empire incl. Levant & Sudan)
  '818': 'egy',
  '760': 'egy',
  '422': 'egy',
  '400': 'egy',
  '376': 'egy',
  '275': 'egy',
  '729': 'egy',
  // USA
  '840': 'usa',
  // Japan
  '392': 'jap',
};

// Authentic 1836 watercolor palette for non-playable minor/ambient nations so the whole globe looks like Victoria 3
export const AMBIENT_COUNTRY_STYLE: Record<string, { fill: string; border: string; nameEn?: string; nameAr?: string }> = {
  '724': { fill: '#E5CA70', border: '#A38B3A', nameEn: 'Spain', nameAr: 'إسبانيا' },
  '620': { fill: '#4E8FB6', border: '#2D5E7E', nameEn: 'Portugal', nameAr: 'البرتغال' },
  '380': { fill: '#A4C37A', border: '#6A8646', nameEn: 'Italy', nameAr: 'إيطاليا' },
  '756': { fill: '#CF685F', border: '#8D3A33', nameEn: 'Switzerland', nameAr: 'سويسرا' },
  '056': { fill: '#E5CE9A', border: '#A69062', nameEn: 'Belgium', nameAr: 'بلجيكا' },
  '528': { fill: '#E3A468', border: '#9E6837', nameEn: 'Netherlands', nameAr: 'هولندا' },
  '208': { fill: '#E6A096', border: '#A6665D', nameEn: 'Denmark', nameAr: 'الدنمارك' },
  '752': { fill: '#8FB2CA', border: '#5A7A90', nameEn: 'Sweden', nameAr: 'السويد' },
  '578': { fill: '#BFAEC9', border: '#7D6D8A', nameEn: 'Norway', nameAr: 'النرويج' },
  '300': { fill: '#97BDD4', border: '#5D849B', nameEn: 'Greece', nameAr: 'اليونان' },
  '688': { fill: '#D4846E', border: '#924D3C', nameEn: 'Serbia', nameAr: 'صربيا' },
  '642': { fill: '#DFC78B', border: '#9E8852', nameEn: 'Wallachia', nameAr: 'الأفلاق' },
  '156': { fill: '#E9CC70', border: '#A98E3A', nameEn: 'Great Qing', nameAr: 'إمبراطورية تشينغ' },
  '356': { fill: '#DA8F8B', border: '#995350', nameEn: 'British India', nameAr: 'الهند البريطانية' },
  '364': { fill: '#988FB5', border: '#61597C', nameEn: 'Persia', nameAr: 'بلاد فارس' },
  '004': { fill: '#C5C2A2', border: '#827F62', nameEn: 'Afghanistan', nameAr: 'أفغانستان' },
  '076': { fill: '#82B96D', border: '#4E7D3C', nameEn: 'Brazil', nameAr: 'البرازيل' },
  '484': { fill: '#8DC28D', border: '#558755', nameEn: 'Mexico', nameAr: 'المكسيك' },
  '124': { fill: '#D88D8D', border: '#985555', nameEn: 'British America', nameAr: 'كندا' },
  '036': { fill: '#E2918B', border: '#9E544F', nameEn: 'Australia', nameAr: 'أستراليا' },
  '032': { fill: '#B7CFE0', border: '#7591A6', nameEn: 'Argentina', nameAr: 'الأرجنتين' },
  '152': { fill: '#A8B7C2', border: '#697782', nameEn: 'Chile', nameAr: 'تشيلي' },
  '604': { fill: '#C4C99E', border: '#848863', nameEn: 'Peru', nameAr: 'بيرو' },
  '170': { fill: '#E8D58E', border: '#A69554', nameEn: 'Colombia', nameAr: 'كولومبيا' },
  '012': { fill: '#C8B98F', border: '#8C7D56', nameEn: 'Algeria', nameAr: 'الجزائر' },
  '504': { fill: '#D6A488', border: '#94674E', nameEn: 'Morocco', nameAr: 'المغرب' },
  '434': { fill: '#D8CCA6', border: '#988C68', nameEn: 'Tripoli', nameAr: 'طرابلس' },
  '788': { fill: '#C5B89A', border: '#867B61', nameEn: 'Tunis', nameAr: 'تونس' },
  '682': { fill: '#DECFA9', border: '#9E906C', nameEn: 'Nejd', nameAr: 'نجد والحجاز' },
  '231': { fill: '#C5A27B', border: '#856544', nameEn: 'Ethiopia', nameAr: 'الحبشة' },
  '710': { fill: '#D98E8E', border: '#9A5757', nameEn: 'Cape Colony', nameAr: 'مستعمرة الكاب' },
  '408': { fill: '#C6B49E', border: '#82735E', nameEn: 'Korea', nameAr: 'كوريا' },
  '410': { fill: '#C6B49E', border: '#82735E', nameEn: 'Korea', nameAr: 'كوريا' },
  '360': { fill: '#DEAE76', border: '#9C7141', nameEn: 'East Indies', nameAr: 'جزر الهند' },
  '764': { fill: '#B5CBE0', border: '#758CA4', nameEn: 'Siam', nameAr: 'سيام' },
  '554': { fill: '#D9948E', border: '#9B5D58', nameEn: 'New Zealand', nameAr: 'نيوزيلندا' },
  '192': { fill: '#E5CA70', border: '#A38B3A' },
  '304': { fill: '#E6E2D6', border: '#A8A295' },
};

// Real-world [lon, lat] anchors for all 45 interactive states
export const STATE_GEO_COORDS: Record<string, [number, number]> = {
  // Great Britain
  home_counties: [-0.12, 51.5],
  lancashire: [-2.24, 53.48],
  scotland: [-3.18, 55.95],
  ireland: [-6.26, 53.35],
  wales: [-3.18, 51.48],
  // France
  ile_de_france: [2.35, 48.85],
  normandy_north: [-0.37, 49.4],
  rhone_south: [4.83, 45.75],
  bordeaux: [-0.58, 44.84],
  marseille: [5.37, 43.3],
  // Prussia
  brandenburg: [13.4, 52.52],
  rhineland: [6.95, 51.1],
  silesia: [17.0, 51.1],
  east_prussia: [20.51, 54.71],
  bavaria: [11.58, 48.14],
  // Austria
  austria_proper: [16.37, 48.2],
  bohemia: [14.43, 50.08],
  hungary: [19.04, 47.5],
  venetia: [12.33, 45.44],
  galicia: [19.94, 50.06],
  // Russia
  ingria_petersburg: [30.33, 59.93],
  moscow: [37.61, 55.75],
  ukraine: [30.52, 50.45],
  finland: [24.94, 60.17],
  crimea: [33.52, 44.6],
  // Ottoman Empire
  rumelia_istanbul: [28.97, 41.0],
  anatolia: [32.85, 39.9],
  iraq: [44.36, 33.31],
  thessaloniki: [22.94, 40.64],
  hejaz: [39.17, 21.54],
  // Egypt
  lower_egypt: [31.23, 30.04],
  upper_egypt: [32.64, 25.68],
  levant_syria: [36.29, 33.51],
  alexandria: [29.92, 31.2],
  sudan_khartoum: [32.56, 15.5],
  // USA
  new_york: [-74.0, 40.71],
  pennsylvania: [-75.16, 39.95],
  virginia_south: [-77.43, 37.54],
  massachusetts: [-71.06, 42.36],
  california: [-122.42, 37.77],
  // Japan
  kanto_edo: [139.69, 35.68],
  kansai_kyoto: [135.76, 35.0],
  kyushu: [130.4, 33.59],
  osaka: [135.5, 34.69],
  hokkaido: [141.35, 43.06],
};

// Authentic Victoria 3 blue dashed sea trade lanes (like screenshots 3 & 5)
export const SEA_LANES: Array<{ from: [number, number]; via?: [number, number]; to: [number, number] }> = [
  // Atlantic bridge: New York <-> London
  { from: [-72.5, 40.5], via: [-36, 48.5], to: [-2.5, 50.5] },
  // London <-> Gibraltar <-> Suez/Alexandria
  { from: [-3.5, 50.0], via: [-9.8, 39.0], to: [-5.5, 35.9] },
  { from: [-5.5, 35.9], via: [13.0, 36.2], to: [30.0, 31.3] },
  // Mediterranean -> Istanbul / Black Sea
  { from: [13.0, 36.2], via: [23.5, 36.5], to: [29.0, 40.8] },
  // Alexandria -> Red Sea -> Arabian Sea -> India
  { from: [32.6, 29.8], via: [43.2, 12.6], to: [72.5, 18.8] },
  // London -> Cape of Good Hope -> India
  { from: [-9.8, 39.0], via: [-17.5, 14.0], to: [18.5, -35.0] },
  { from: [18.5, -35.0], via: [54.0, -5.0], to: [72.5, 18.8] },
  // India -> Malacca -> Japan
  { from: [72.5, 18.8], via: [103.8, 1.2], to: [139.5, 35.0] },
  // North Sea -> Baltic
  { from: [1.5, 51.8], via: [10.5, 57.5], to: [29.5, 60.0] },
  // USA -> Brazil
  { from: [-72.5, 40.5], via: [-40.0, 8.0], to: [-43.0, -23.0] },
];

export const AMBIENT_LABELS: Array<{ textEn: string; textAr: string; coords: [number, number]; size?: number; rotate?: number }> = [
  { textEn: 'Spain', textAr: 'إسبانيا', coords: [-4.0, 40.0], size: 7.5 },
  { textEn: 'Portugal', textAr: 'البرتغال', coords: [-8.2, 39.4], size: 4.5, rotate: -82 },
  { textEn: 'Italy', textAr: 'إيطاليا', coords: [12.5, 43.0], size: 6.5, rotate: 42 },
  { textEn: 'Sweden', textAr: 'السويد', coords: [15.8, 62.5], size: 7.5, rotate: -55 },
  { textEn: 'Great Qing', textAr: 'تشينغ', coords: [106.0, 35.0], size: 12 },
  { textEn: 'British India', textAr: 'الهند البريطانية', coords: [79.0, 21.5], size: 9 },
  { textEn: 'Persia', textAr: 'بلاد فارس', coords: [54.0, 32.5], size: 7.5 },
  { textEn: 'Brazil', textAr: 'البرازيل', coords: [-51.5, -11.5], size: 10 },
  { textEn: 'Mexico', textAr: 'المكسيك', coords: [-102.5, 23.8], size: 8.5 },
  { textEn: 'Australia', textAr: 'أستراليا', coords: [134.0, -25.0], size: 10 },
  { textEn: 'Algeria', textAr: 'الجزائر', coords: [3.0, 28.5], size: 7.5 },
  { textEn: 'Nejd', textAr: 'نجد', coords: [45.0, 24.5], size: 6.5 },
];

export const OCEAN_LABELS: Array<{ textEn: string; textAr: string; coords: [number, number]; size: number; rotate?: number }> = [
  { textEn: 'Atlantic Ocean', textAr: 'المحيط الأطلسي', coords: [-36, 30], size: 10.5, rotate: -18 },
  { textEn: 'South Atlantic', textAr: 'جنوب الأطلسي', coords: [-15, -24], size: 9, rotate: 8 },
  { textEn: 'Mediterranean Sea', textAr: 'البحر المتوسط', coords: [17, 35.5], size: 5.5, rotate: -4 },
  { textEn: 'Indian Ocean', textAr: 'المحيط الهندي', coords: [76, -15], size: 11, rotate: -8 },
  { textEn: 'Pacific Ocean', textAr: 'المحيط الهادئ', coords: [-140, 12], size: 11.5 },
  { textEn: 'Black Sea', textAr: 'البحر الأسود', coords: [34, 43.2], size: 4 },
  { textEn: 'Arabian Sea', textAr: 'بحر العرب', coords: [64, 15], size: 5.5 },
];
