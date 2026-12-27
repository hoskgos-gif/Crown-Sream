import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Factory,
  Landmark,
  Play,
  Scale,
  Swords,
  X,
} from 'lucide-react';
import { ActiveTab, Language } from '../types/game';
import { pickText } from '../data/i18n';
import { soundFX } from '../utils/audio';

export const TUTORIAL_STORAGE_KEY = 'crown_steam_1836_tutorial_done_v1';

export function hasCompletedTutorial(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setCompletedTutorial(done: boolean): void {
  try {
    if (done) {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

interface TutorialStep {
  id: string;
  targetTab?: ActiveTab;
  icon: React.FC<{ className?: string }>;
  title: { en: string; ar: string; es: string; zh: string };
  body: { en: string; ar: string; es: string; zh: string };
  actionLabel?: { en: string; ar: string; es: string; zh: string };
}

const STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    icon: Compass,
    title: {
      en: 'Welcome to 1836',
      ar: 'مرحبًا بك في عام ١٨٣٦',
      es: 'Bienvenido a 1836',
      zh: '欢迎来到 1836 年',
    },
    body: {
      en: 'Guide your nation through industrialization, politics, trade, and diplomacy. You can skip this quick guide anytime.',
      ar: 'قُد دولتك عبر التصنيع والسياسة والتجارة والدبلوماسية. يمكنك تخطي هذا الدليل السريع في أي وقت.',
      es: 'Guía a tu nación a través de la industria, la política, el comercio y la diplomacia. Puedes omitir esta guía en cualquier momento.',
      zh: '引领您的国家迈向工业化、政治改革、贸易与外交。您可随时跳过本指南。',
    },
  },
  {
    id: 'economy',
    targetTab: 'market',
    icon: Scale,
    title: {
      en: 'Check the Market',
      ar: 'راقب السوق والأسعار',
      es: 'Revisa el Mercado',
      zh: '查看市场行情',
    },
    body: {
      en: 'Prices shift weekly based on real supply and demand. Open Market to spot shortages and trade opportunities.',
      ar: 'تتغير الأسعار أسبوعيًا وفق العرض والطلب الفعلي. افتح السوق لرصد النقص وفرص التجارة.',
      es: 'Los precios cambian semanalmente según la oferta y demanda. Abre el Mercado para ver escaseces y rutas comerciales.',
      zh: '商品价格每周随真实供需波动。打开市场查看紧缺商品与贸易机会。',
    },
    actionLabel: { en: 'Open Market', ar: 'فتح السوق', es: 'Abrir Mercado', zh: '打开市场' },
  },
  {
    id: 'buildings',
    targetTab: 'buildings',
    icon: Factory,
    title: {
      en: 'Expand Production',
      ar: 'طوّر المباني والإنتاج',
      es: 'Amplía la Producción',
      zh: '扩建工厂与资源',
    },
    body: {
      en: 'Construct mines, farms, and factories in your states to create jobs, lower shortages, and grow GDP.',
      ar: 'شيّد المناجم والمزارع والمصانع في ولاياتك لتوفير الوظائف وتقليل العجز ورفع الناتج المحلي.',
      es: 'Construye minas, granjas y fábricas en tus estados para crear empleos y aumentar el PIB.',
      zh: '在各州建造矿井、农场与工厂，创造就业、缓解短缺并提升 GDP。',
    },
    actionLabel: { en: 'Open Buildings', ar: 'فتح المباني', es: 'Abrir Edificios', zh: '打开建筑' },
  },
  {
    id: 'politics',
    targetTab: 'politics',
    icon: Landmark,
    title: {
      en: 'Govern & Pass Laws',
      ar: 'شكّل الحكومة وسُنّ القوانين',
      es: 'Gobierna y Promulga Leyes',
      zh: '组建政府与颁布法律',
    },
    body: {
      en: 'Balance interest group clout and approval. Enact reforms carefully to keep legitimacy high and radicals low.',
      ar: 'وازن بين نفوذ جماعات المصالح ورضاها. مرّر الإصلاحات بحذر للحفاظ على الشرعية وخفض التطرف.',
      es: 'Equilibra el poder y la aprobación de los grupos de interés para mantener la legitimidad alta.',
      zh: '平衡利益集团影响力与满意度，审慎推进改革以维持合法性。',
    },
    actionLabel: { en: 'Open Politics', ar: 'فتح السياسة', es: 'Abrir Política', zh: '打开政治' },
  },
  {
    id: 'diplomacy',
    targetTab: 'diplomacy',
    icon: Swords,
    title: {
      en: 'Diplomacy & Military',
      ar: 'الدبلوماسية والقوة العسكرية',
      es: 'Diplomacia y Ejército',
      zh: '外交与军事力量',
    },
    body: {
      en: 'Build alliances, manage rivalries, or launch diplomatic plays. Watch your infamy and army supply.',
      ar: 'أقم تحالفات، وأدر المنافسات، أو أطلق أزمات دبلوماسية. راقب سمعتك وإمداد الجيش.',
      es: 'Forja alianzas, gestiona rivalidades o inicia jugadas diplomáticas vigilando tus suministros.',
      zh: '缔结盟约、应对宿敌或发起外交博弈，并留意恶名与军队补给。',
    },
    actionLabel: { en: 'Open Diplomacy', ar: 'فتح الدبلوماسية', es: 'Abrir Diplomacia', zh: '打开外交' },
  },
  {
    id: 'time',
    icon: Play,
    title: {
      en: 'Unpause Time',
      ar: 'ابدأ تشغيل الزمن',
      es: 'Reanuda el Tiempo',
      zh: '开始时间推进',
    },
    body: {
      en: 'Press Space or click Play to advance day by day. Use keys 1–5 to change speed and open Settings anytime with ,',
      ar: 'اضغط Space أو زر التشغيل لتقديم الزمن يوميًا. استخدم الأرقام 1–5 لتغيير السرعة وافتح الإعدادات في أي وقت.',
      es: 'Pulsa Espacio o Reproducir para avanzar día a día. Usa las teclas 1–5 para ajustar la velocidad.',
      zh: '按空格键或点击播放逐日推进时间。按 1–5 切换速度，随时按 , 打开设置。',
    },
    actionLabel: { en: 'Start Playing', ar: 'ابدأ اللعب', es: 'Empezar', zh: '开始游戏' },
  },
];

interface TutorialOverlayProps {
  visible: boolean;
  language: Language;
  activeTab: ActiveTab;
  panelOpen: boolean;
  onOpenTab: (tab: ActiveTab) => void;
  onStartTime: () => void;
  onComplete: () => void;
  onSkip: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  visible,
  language,
  onOpenTab,
  onStartTime,
  onComplete,
  onSkip,
}) => {
  const [stepIdx, setStepIdx] = React.useState(0);
  if (!visible) return null;

  const isRtl = language === 'ar';
  const step = STEPS[stepIdx];
  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === STEPS.length - 1;

  const handleAction = () => {
    soundFX.playClick();
    if (step.targetTab) {
      onOpenTab(step.targetTab);
      setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
    } else if (isLast) {
      onStartTime();
      onComplete();
    } else {
      setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
    }
  };

  return (
    <aside
      dir={isRtl ? 'rtl' : 'ltr'}
      role="region"
      aria-label={pickText(language, {
        en: 'Quick Tutorial',
        ar: 'الدليل السريع',
        es: 'Tutorial Rápido',
        zh: '快速教程',
      })}
      className="fixed bottom-[calc(max(4px,var(--sa-bottom))+64px)] lg:bottom-[72px] left-1/2 -translate-x-1/2 z-[65] w-[calc(100vw-16px)] max-w-[440px] pointer-events-auto"
    >
      <div className="vic-panel rounded-md border-2 border-[#E5C785]/80 shadow-[0_14px_36px_rgba(0,0,0,0.8)] overflow-hidden">
        <div className="vic-header-ribbon px-3 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Icon className="w-4 h-4 text-[#F5DC93] shrink-0" />
            <h3 className="font-display text-xs sm:text-sm font-bold text-[#F5DC93] whitespace-nowrap">
              {pickText(language, step.title)}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-nums text-[10px] text-[#E6D9BE] whitespace-nowrap">
              {stepIdx + 1}/{STEPS.length}
            </span>
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                onSkip();
              }}
              aria-label={pickText(language, { en: 'Skip tutorial', ar: 'تخطي الدليل', es: 'Omitir', zh: '跳过' })}
              className="w-8 h-8 rounded-full border border-[#C5A25C]/60 bg-[#1B2628] hover:bg-[#2E4145] flex items-center justify-center text-[#F2EBDC]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3 space-y-2.5">
          <p className="text-xs leading-relaxed text-[#EAE2CF]">
            {pickText(language, step.body)}
          </p>

          {/* Progress Dots */}
          <div className="flex items-center gap-1">
            {STEPS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                aria-label={`Step ${idx + 1}`}
                onClick={() => {
                  soundFX.playClick();
                  setStepIdx(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx ? 'w-5 bg-[#E5C785]' : idx < stepIdx ? 'w-2 bg-emerald-400/75' : 'w-2 bg-[#4A595D]'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                soundFX.playClick();
                onSkip();
              }}
              className="text-[11px] font-semibold text-[#B9B09C] hover:text-[#F5DC93] whitespace-nowrap px-1 py-1"
            >
              {pickText(language, { en: 'Skip', ar: 'تخطي', es: 'Omitir', zh: '跳过' })}
            </button>

            <div className="flex items-center gap-1.5">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setStepIdx((i) => Math.max(0, i - 1));
                  }}
                  className="px-2.5 py-1.5 rounded text-xs font-bold bg-[#1D282B] hover:bg-[#2A393D] border border-[#C5A25C]/35 text-[#E5DCC7] flex items-center gap-1 whitespace-nowrap"
                >
                  {isRtl ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                  <span>{pickText(language, { en: 'Back', ar: 'السابق', es: 'Atrás', zh: '上一步' })}</span>
                </button>
              )}

              {step.actionLabel ? (
                <button
                  type="button"
                  onClick={handleAction}
                  className="vic-btn-gold px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <span>{pickText(language, step.actionLabel)}</span>
                  {!isLast && (isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
                  }}
                  className="vic-btn-gold px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <span>{pickText(language, { en: 'Next', ar: 'التالي', es: 'Siguiente', zh: '下一步' })}</span>
                  {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
