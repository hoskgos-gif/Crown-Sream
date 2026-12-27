import { GraphicsQuality } from '../types/game';

export interface GraphicsPreset {
  id: GraphicsQuality;
  labelAr: string;
  labelEn: string;
  shortAr: string;
  shortEn: string;
  descAr: string;
  descEn: string;
  enable3DTilt: boolean;
  enableSmoke: boolean;
  enableTrains: boolean;
  enableSeaLaneAnim: boolean;
  enableClouds: boolean;
  enableShadows: boolean;
  enableWaterRipples: boolean;
  enableCarriages: boolean;
  enableBloomGlow: boolean;
  canvasDprCap: number;
  treeDensity: number; // 0.3 to 1.3
  maxZoom: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  low: {
    id: 'low',
    labelAr: 'منخفض (سريع جدًا)',
    labelEn: 'Low (Fastest)',
    shortAr: 'منخفض',
    shortEn: 'Low',
    descAr: 'للأجهزة الضعيفة والبطارية: بدون ظلال أو دخان أو حركة، أقصى سلاسة.',
    descEn: 'For older devices: flat crisp map, no smoke/shadows, maximum FPS.',
    enable3DTilt: false,
    enableSmoke: false,
    enableTrains: false,
    enableSeaLaneAnim: false,
    enableClouds: false,
    enableShadows: false,
    enableWaterRipples: false,
    enableCarriages: false,
    enableBloomGlow: false,
    canvasDprCap: 1.0,
    treeDensity: 0.45,
    maxZoom: 8.5,
  },
  medium: {
    id: 'medium',
    labelAr: 'متوازن',
    labelEn: 'Medium',
    shortAr: 'متوازن',
    shortEn: 'Med',
    descAr: 'توازن ممتاز بين الجمال والأداء: ميل ثلاثي الأبعاد خفيف ومباني وطرق واضحة.',
    descEn: 'Balanced speed & visuals: 3D map tilt, clear buildings and roads.',
    enable3DTilt: true,
    enableSmoke: true,
    enableTrains: false,
    enableSeaLaneAnim: false,
    enableClouds: false,
    enableShadows: true,
    enableWaterRipples: false,
    enableCarriages: false,
    enableBloomGlow: false,
    canvasDprCap: 1.25,
    treeDensity: 0.75,
    maxZoom: 9.5,
  },
  high: {
    id: 'high',
    labelAr: 'عالي',
    labelEn: 'High',
    shortAr: 'عالي',
    shortEn: 'High',
    descAr: 'تفاصيل Victoria 3 الكاملة: دخان مصانع، قطارات بخارية، سفن، وظلال شمس.',
    descEn: 'Full Victoria 3 detail: factory smoke, steam trains, ships, sunlight shadows.',
    enable3DTilt: true,
    enableSmoke: true,
    enableTrains: true,
    enableSeaLaneAnim: true,
    enableClouds: true,
    enableShadows: true,
    enableWaterRipples: true,
    enableCarriages: true,
    enableBloomGlow: false,
    canvasDprCap: 1.75,
    treeDensity: 1.0,
    maxZoom: 10.5,
  },
  ultra: {
    id: 'ultra',
    labelAr: 'فائق (Ultra)',
    labelEn: 'Ultra 3D',
    shortAr: 'فائق',
    shortEn: 'Ultra',
    descAr: 'أعلى دقة Retina وإضاءة سينمائية وسحب وكثافة أشجار وعربات كاملة.',
    descEn: 'Maximum Retina crispness, golden sunlight haze, clouds & full city life.',
    enable3DTilt: true,
    enableSmoke: true,
    enableTrains: true,
    enableSeaLaneAnim: true,
    enableClouds: true,
    enableShadows: true,
    enableWaterRipples: true,
    enableCarriages: true,
    enableBloomGlow: true,
    canvasDprCap: 2.0,
    treeDensity: 1.35,
    maxZoom: 11.5,
  },
};

export const GRAPHICS_ORDER: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];

export const GFX_STORAGE_KEY = 'crown_steam_gfx_quality_v1';

export function loadSavedGraphicsQuality(): GraphicsQuality {
  try {
    const val = localStorage.getItem(GFX_STORAGE_KEY);
    if (val === 'low' || val === 'medium' || val === 'high' || val === 'ultra') return val;
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined' && typeof window !== 'undefined') {
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
    const isSmallScreen = window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)').matches;
    if (cores <= 2 || mem <= 2) return 'low';
    if (cores <= 4 || mem <= 4 || isSmallScreen) return 'medium';
  }
  return 'high';
}

export function saveGraphicsQuality(q: GraphicsQuality): void {
  try {
    localStorage.setItem(GFX_STORAGE_KEY, q);
  } catch {
    // ignore
  }
}
