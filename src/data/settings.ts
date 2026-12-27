import { GraphicsQuality, Language } from '../types/game';
import { loadSavedGraphicsQuality, saveGraphicsQuality } from './graphicsConfig';
import { soundFX } from '../utils/audio';

export const SETTINGS_STORAGE_KEY = 'crown_steam_1836_settings_v1';
export const LANGUAGE_STORAGE_KEY = 'crown_steam_1836_lang_v1';

export type UiScaleOption = 0.85 | 0.95 | 1 | 1.1 | 1.2;
export type TextSizeOption = 'sm' | 'md' | 'lg' | 'xl';
export type AutosaveFrequency = 'off' | 'monthly' | 'quarterly' | 'yearly';

export const UI_SCALE_OPTIONS: UiScaleOption[] = [0.85, 0.95, 1, 1.1, 1.2];
export const TEXT_SIZE_OPTIONS: TextSizeOption[] = ['sm', 'md', 'lg', 'xl'];
export const AUTOSAVE_OPTIONS: AutosaveFrequency[] = ['off', 'monthly', 'quarterly', 'yearly'];

export interface GameSettings {
  language: Language;
  sfxVolume: number; // 0..1 (sound effects only, no music)
  muted: boolean;
  uiScale: UiScaleOption;
  textSize: TextSizeOption;
  graphicsQuality: GraphicsQuality;
  animations: boolean;
  autosaveFrequency: AutosaveFrequency;
  defaultSpeed: 1 | 2 | 3 | 4 | 5;
  autoPauseEvents: boolean;
  autoPauseWar: boolean;
  showTooltips: boolean;
  showTutorial: boolean;
}

export function getDefaultSettings(preserveLanguage?: Language): GameSettings {
  return {
    language: preserveLanguage ?? 'en',
    sfxVolume: 0.85,
    muted: false,
    uiScale: 1,
    textSize: 'md',
    graphicsQuality: loadSavedGraphicsQuality(),
    animations: true,
    autosaveFrequency: 'quarterly',
    defaultSpeed: 2,
    autoPauseEvents: true,
    autoPauseWar: true,
    showTooltips: true,
    showTutorial: true,
  };
}

export function isValidLanguage(v: unknown): v is Language {
  return v === 'en' || v === 'ar' || v === 'es' || v === 'zh';
}

export function loadSavedLanguage(): Language | null {
  try {
    const rawLang = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguage(rawLang)) return rawLang;
    const rawSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as Partial<GameSettings>;
      if (isValidLanguage(parsed?.language)) return parsed.language;
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as Partial<GameSettings>) : {};
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...existing, language: lang }));
  } catch {
    // ignore storage write errors
  }
}

export function loadSettings(): GameSettings {
  const defaults = getDefaultSettings();
  try {
    const savedLang = loadSavedLanguage();
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return savedLang ? { ...defaults, language: savedLang } : defaults;
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const uiScale: UiScaleOption = UI_SCALE_OPTIONS.includes(parsed.uiScale as UiScaleOption)
      ? (parsed.uiScale as UiScaleOption)
      : defaults.uiScale;
    const textSize: TextSizeOption = TEXT_SIZE_OPTIONS.includes(parsed.textSize as TextSizeOption)
      ? (parsed.textSize as TextSizeOption)
      : defaults.textSize;
    const autosaveFrequency: AutosaveFrequency = AUTOSAVE_OPTIONS.includes(
      parsed.autosaveFrequency as AutosaveFrequency
    )
      ? (parsed.autosaveFrequency as AutosaveFrequency)
      : defaults.autosaveFrequency;
    const defaultSpeed: 1 | 2 | 3 | 4 | 5 = [1, 2, 3, 4, 5].includes(Number(parsed.defaultSpeed))
      ? (Number(parsed.defaultSpeed) as 1 | 2 | 3 | 4 | 5)
      : defaults.defaultSpeed;
    const graphicsQuality: GraphicsQuality =
      parsed.graphicsQuality === 'low' ||
      parsed.graphicsQuality === 'medium' ||
      parsed.graphicsQuality === 'high' ||
      parsed.graphicsQuality === 'ultra'
        ? parsed.graphicsQuality
        : defaults.graphicsQuality;

    return {
      language: savedLang ?? (isValidLanguage(parsed.language) ? parsed.language : defaults.language),
      sfxVolume:
        typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : defaults.sfxVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
      uiScale,
      textSize,
      graphicsQuality,
      animations: typeof parsed.animations === 'boolean' ? parsed.animations : defaults.animations,
      autosaveFrequency,
      defaultSpeed,
      autoPauseEvents:
        typeof parsed.autoPauseEvents === 'boolean' ? parsed.autoPauseEvents : defaults.autoPauseEvents,
      autoPauseWar: typeof parsed.autoPauseWar === 'boolean' ? parsed.autoPauseWar : defaults.autoPauseWar,
      showTooltips: typeof parsed.showTooltips === 'boolean' ? parsed.showTooltips : defaults.showTooltips,
      showTutorial: typeof parsed.showTutorial === 'boolean' ? parsed.showTutorial : defaults.showTutorial,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    localStorage.setItem(LANGUAGE_STORAGE_KEY, settings.language);
    saveGraphicsQuality(settings.graphicsQuality);
  } catch {
    // ignore storage write errors
  }
}

export function autosaveWeeksInterval(freq: AutosaveFrequency): number {
  switch (freq) {
    case 'monthly':
      return 4;
    case 'quarterly':
      return 12;
    case 'yearly':
      return 52;
    case 'off':
    default:
      return 0;
  }
}

export function applySettingsToDOM(settings: GameSettings): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    root.setAttribute('data-text-size', settings.textSize);
    root.setAttribute('data-hide-tooltips', settings.showTooltips ? 'false' : 'true');
    root.style.setProperty('--vic-ui-scale', String(settings.uiScale));
    if (settings.animations) {
      root.classList.remove('vic-no-animations');
    } else {
      root.classList.add('vic-no-animations');
    }
  }
  soundFX.volume = settings.sfxVolume;
  soundFX.muted = settings.muted;
}

export interface SettingsCopy {
  title: string;
  subtitle: string;
  close: string;
  resetDefaults: string;
  resetConfirm: string;
  resetCancel: string;
  resetDone: string;
  on: string;
  off: string;
  tabs: {
    language: string;
    sound: string;
    display: string;
    game: string;
    controls: string;
    save: string;
  };
  language: {
    heading: string;
    desc: string;
    savedNote: string;
  };
  sound: {
    heading: string;
    desc: string;
    sfxVolume: string;
    mute: string;
    testSound: string;
    noMusicNote: string;
  };
  display: {
    heading: string;
    fullscreen: string;
    enterFullscreen: string;
    exitFullscreen: string;
    fullscreenUnavailable: string;
    uiScale: string;
    textSize: string;
    textSizeLabels: Record<TextSizeOption, string>;
    graphicsQuality: string;
    gfxLabels: Record<GraphicsQuality, { name: string; desc: string }>;
    animations: string;
    animationsDesc: string;
  };
  game: {
    heading: string;
    autosave: string;
    autosaveLabels: Record<AutosaveFrequency, string>;
    defaultSpeed: string;
    autoPauseEvents: string;
    autoPauseEventsDesc: string;
    autoPauseWar: string;
    autoPauseWarDesc: string;
    showTooltips: string;
    showTooltipsDesc: string;
    showTutorial: string;
    showTutorialDesc: string;
    replayTutorial: string;
  };
  controls: {
    heading: string;
    desc: string;
    colKey: string;
    colAction: string;
    bindings: Array<{ keys: string; action: string }>;
  };
  save: {
    heading: string;
    desc: string;
    statusFound: string;
    statusEmpty: string;
    exportBtn: string;
    exportDone: string;
    importBtn: string;
    importDone: string;
    importError: string;
    deleteBtn: string;
    deleteConfirmTitle: string;
    deleteConfirmBtn: string;
    deleteCancelBtn: string;
    deleteDone: string;
  };
}

export const SETTINGS_COPY: Record<Language, SettingsCopy> = {
  en: {
    title: 'Settings',
    subtitle: 'All preferences apply immediately and persist across sessions.',
    close: 'Close',
    resetDefaults: 'Reset to Default',
    resetConfirm: 'Confirm Reset',
    resetCancel: 'Cancel',
    resetDone: 'Settings restored to defaults.',
    on: 'On',
    off: 'Off',
    tabs: {
      language: 'Language',
      sound: 'Sound',
      display: 'Display',
      game: 'Game',
      controls: 'Controls',
      save: 'Save Data',
    },
    language: {
      heading: 'Display Language',
      desc: 'Select your language. Starting or loading a game will never override it.',
      savedNote: 'Saved automatically',
    },
    sound: {
      heading: 'Sound Effects',
      desc: 'Control interface clicks, coins, construction, and battle audio.',
      sfxVolume: 'Effects Volume',
      mute: 'Mute Sound Effects',
      testSound: 'Test Sound',
      noMusicNote: 'No background music is included in this game.',
    },
    display: {
      heading: 'Display & Interface',
      fullscreen: 'Fullscreen Mode',
      enterFullscreen: 'Enter Fullscreen',
      exitFullscreen: 'Exit Fullscreen',
      fullscreenUnavailable: 'Fullscreen is blocked by this browser window.',
      uiScale: 'UI Scale',
      textSize: 'Text Size',
      textSizeLabels: {
        sm: 'Small',
        md: 'Standard',
        lg: 'Large',
        xl: 'Extra Large',
      },
      graphicsQuality: 'Graphics Quality',
      gfxLabels: {
        low: { name: 'Low (Fastest)', desc: 'Flat crisp map, maximum FPS and battery life.' },
        medium: { name: 'Medium', desc: 'Balanced speed with shadows and smoke.' },
        high: { name: 'High', desc: 'Full detail with steam trains, ships, and ripples.' },
        ultra: { name: 'Ultra', desc: 'Maximum crispness, clouds, and ambient motion.' },
      },
      animations: 'Animations',
      animationsDesc: 'Toggle UI transitions, smoke puffs, and animated sea lanes.',
    },
    game: {
      heading: 'Gameplay Preferences',
      autosave: 'Autosave Frequency',
      autosaveLabels: {
        off: 'Off',
        monthly: 'Monthly (4 wks)',
        quarterly: 'Quarterly (12 wks)',
        yearly: 'Yearly (52 wks)',
      },
      defaultSpeed: 'Default Game Speed',
      autoPauseEvents: 'Auto-pause on Events',
      autoPauseEventsDesc: 'Pause time whenever a historical event fires.',
      autoPauseWar: 'Auto-pause on War',
      autoPauseWarDesc: 'Pause time when a war or diplomatic crisis involving you starts.',
      showTooltips: 'Tooltips',
      showTooltipsDesc: 'Show explanatory popups when hovering or tapping numbers.',
      showTutorial: 'Tutorial Hints',
      showTutorialDesc: 'Display guidance banners and beginner tips.',
      replayTutorial: 'Replay Tutorial',
    },
    controls: {
      heading: 'Keyboard Shortcuts',
      desc: 'Quick controls available while playing on PC and laptop.',
      colKey: 'Key',
      colAction: 'Action',
      bindings: [
        { keys: 'Space', action: 'Pause / Resume time' },
        { keys: '1 – 5', action: 'Set game speed (1× to 5×)' },
        { keys: 'Esc', action: 'Close active panel or drawer' },
        { keys: 'O', action: 'Open Country Overview' },
        { keys: 'G', action: 'Open Politics & Laws' },
        { keys: 'B', action: 'Open Buildings' },
        { keys: 'M', action: 'Open Market & Trade' },
        { keys: 'K', action: 'Open Budget' },
        { keys: 'P', action: 'Open Population' },
        { keys: 'T', action: 'Open Technology Tree' },
        { keys: 'D', action: 'Open Diplomacy & War' },
        { keys: 'Ctrl / ⌘ + S', action: 'Save game immediately' },
        { keys: 'F', action: 'Toggle fullscreen' },
        { keys: ',', action: 'Open Settings' },
      ],
    },
    save: {
      heading: 'Save Data Management',
      desc: 'Back up, restore, or clear your locally saved campaign.',
      statusFound: 'Local save detected on this device.',
      statusEmpty: 'No saved campaign found on this device.',
      exportBtn: 'Export Save',
      exportDone: 'Save exported as JSON file.',
      importBtn: 'Import Save',
      importDone: 'Save imported and loaded.',
      importError: 'Invalid save file. Choose a valid Crown & Steam JSON export.',
      deleteBtn: 'Delete Save',
      deleteConfirmTitle: 'Permanently delete your saved campaign?',
      deleteConfirmBtn: 'Yes, Delete',
      deleteCancelBtn: 'Cancel',
      deleteDone: 'Saved campaign deleted.',
    },
  },
  ar: {
    title: 'الإعدادات',
    subtitle: 'تُطبّق جميع التغييرات فورًا وتُحفظ تلقائيًا بين الجلسات.',
    close: 'إغلاق',
    resetDefaults: 'إعادة الضبط الافتراضي',
    resetConfirm: 'تأكيد إعادة الضبط',
    resetCancel: 'إلغاء',
    resetDone: 'تمت إعادة الإعدادات إلى الوضع الافتراضي.',
    on: 'مفعّل',
    off: 'متوقف',
    tabs: {
      language: 'اللغة',
      sound: 'الصوت',
      display: 'العرض',
      game: 'اللعب',
      controls: 'التحكم',
      save: 'بيانات الحفظ',
    },
    language: {
      heading: 'لغة العرض',
      desc: 'اختر لغتك المفضلة. بدء لعبة جديدة أو تحميل حفظ لن يغيّرها أبدًا.',
      savedNote: 'تُحفظ تلقائيًا',
    },
    sound: {
      heading: 'المؤثرات الصوتية',
      desc: 'التحكم في أصوات الأزرار والعملات والبناء والمعارك.',
      sfxVolume: 'مستوى المؤثرات',
      mute: 'كتم المؤثرات الصوتية',
      testSound: 'تجربة الصوت',
      noMusicNote: 'لا تتضمن اللعبة موسيقى خلفية.',
    },
    display: {
      heading: 'العرض والواجهة',
      fullscreen: 'وضع ملء الشاشة',
      enterFullscreen: 'دخول ملء الشاشة',
      exitFullscreen: 'الخروج من ملء الشاشة',
      fullscreenUnavailable: 'هذا الإطار أو المتصفح يمنع وضع ملء الشاشة حاليًا.',
      uiScale: 'حجم الواجهة',
      textSize: 'حجم النص',
      textSizeLabels: {
        sm: 'صغير',
        md: 'قياسي',
        lg: 'كبير',
        xl: 'كبير جدًا',
      },
      graphicsQuality: 'جودة الرسوميات',
      gfxLabels: {
        low: { name: 'منخفض (الأسرع)', desc: 'خريطة مسطحة واضحة لأعلى أداء وتوفير البطارية.' },
        medium: { name: 'متوازن', desc: 'توازن ممتاز مع الظلال والدخان.' },
        high: { name: 'عالي', desc: 'تفاصيل كاملة مع القطارات والسفن وتموجات المياه.' },
        ultra: { name: 'فائق', desc: 'أعلى وضوح مع السحب وكامل الحركة المحيطية.' },
      },
      animations: 'الحركة والانتقالات',
      animationsDesc: 'تفعيل أو تعطيل تأثيرات الواجهة والدخان ومسارات البحر المتحركة.',
    },
    game: {
      heading: 'تفضيلات اللعب',
      autosave: 'تكرار الحفظ التلقائي',
      autosaveLabels: {
        off: 'إيقاف',
        monthly: 'شهري (كل 4 أسابيع)',
        quarterly: 'ربع سنوي (كل 12 أسبوعًا)',
        yearly: 'سنوي (كل 52 أسبوعًا)',
      },
      defaultSpeed: 'السرعة الافتراضية للعبة',
      autoPauseEvents: 'إيقاف تلقائي عند الأحداث',
      autoPauseEventsDesc: 'إيقاف الوقت تلقائيًا عند ظهور حدث تاريخي.',
      autoPauseWar: 'إيقاف تلقائي عند الحرب',
      autoPauseWarDesc: 'إيقاف الوقت عند اندلاع حرب أو أزمة دبلوماسية تخص دولتك.',
      showTooltips: 'التلميحات التوضيحية',
      showTooltipsDesc: 'إظهار نوافذ شرح الأرقام عند التمرير أو النقر.',
      showTutorial: 'إرشادات البداية',
      showTutorialDesc: 'إظهار نصائح الإرشاد للمبتدئين أثناء اللعب.',
      replayTutorial: 'إعادة الشرح التفاعلي',
    },
    controls: {
      heading: 'اختصارات لوحة المفاتيح',
      desc: 'أوامر سريعة متاحة أثناء اللعب على الحاسوب واللابتوب.',
      colKey: 'المفتاح',
      colAction: 'الإجراء',
      bindings: [
        { keys: 'Space', action: 'إيقاف / تشغيل الوقت' },
        { keys: '1 – 5', action: 'تغيير سرعة اللعبة (1× إلى 5×)' },
        { keys: 'Esc', action: 'إغلاق اللوحة أو النافذة المفتوحة' },
        { keys: 'O', action: 'فتح نظرة عامة على الدولة' },
        { keys: 'G', action: 'فتح السياسة والقوانين' },
        { keys: 'B', action: 'فتح المباني والإنشاءات' },
        { keys: 'M', action: 'فتح السوق والتجارة' },
        { keys: 'K', action: 'فتح الميزانية' },
        { keys: 'P', action: 'فتح السكان' },
        { keys: 'T', action: 'فتح شجرة التقنيات' },
        { keys: 'D', action: 'فتح الدبلوماسية والحرب' },
        { keys: 'Ctrl / ⌘ + S', action: 'حفظ اللعبة فورًا' },
        { keys: 'F', action: 'تبديل ملء الشاشة' },
        { keys: ',', action: 'فتح الإعدادات' },
      ],
    },
    save: {
      heading: 'إدارة بيانات الحفظ',
      desc: 'تصدير أو استيراد أو حذف حملتك المحفوظة محليًا على هذا الجهاز.',
      statusFound: 'يوجد حفظ محلي على هذا الجهاز.',
      statusEmpty: 'لا يوجد حفظ محلي حاليًا على هذا الجهاز.',
      exportBtn: 'تصدير الحفظ',
      exportDone: 'تم تصدير ملف الحفظ بصيغة JSON.',
      importBtn: 'استيراد حفظ',
      importDone: 'تم استيراد الحفظ وتحميله بنجاح.',
      importError: 'ملف غير صالح. اختر ملف حفظ صحيح بصيغة JSON.',
      deleteBtn: 'حذف الحفظ',
      deleteConfirmTitle: 'هل تريد حذف الحفظ نهائيًا؟',
      deleteConfirmBtn: 'نعم، احذف',
      deleteCancelBtn: 'إلغاء',
      deleteDone: 'تم حذف الحفظ بنجاح.',
    },
  },
  es: {
    title: 'Configuración',
    subtitle: 'Todas las preferencias se aplican al instante y se guardan entre sesiones.',
    close: 'Cerrar',
    resetDefaults: 'Restablecer valores',
    resetConfirm: 'Confirmar restablecimiento',
    resetCancel: 'Cancelar',
    resetDone: 'Configuración restablecida a los valores predeterminados.',
    on: 'Sí',
    off: 'No',
    tabs: {
      language: 'Idioma',
      sound: 'Sonido',
      display: 'Pantalla',
      game: 'Juego',
      controls: 'Controles',
      save: 'Guardados',
    },
    language: {
      heading: 'Idioma de la interfaz',
      desc: 'Elige tu idioma. Iniciar o cargar una partida nunca lo cambiará.',
      savedNote: 'Guardado automáticamente',
    },
    sound: {
      heading: 'Efectos de sonido',
      desc: 'Ajusta los sonidos de interfaz, monedas, obras y batallas.',
      sfxVolume: 'Volumen de efectos',
      mute: 'Silenciar efectos',
      testSound: 'Probar sonido',
      noMusicNote: 'El juego no incluye música de fondo.',
    },
    display: {
      heading: 'Pantalla e interfaz',
      fullscreen: 'Pantalla completa',
      enterFullscreen: 'Entrar en pantalla completa',
      exitFullscreen: 'Salir de pantalla completa',
      fullscreenUnavailable: 'El navegador bloquea la pantalla completa en esta ventana.',
      uiScale: 'Escala de interfaz',
      textSize: 'Tamaño del texto',
      textSizeLabels: {
        sm: 'Pequeño',
        md: 'Estándar',
        lg: 'Grande',
        xl: 'Muy grande',
      },
      graphicsQuality: 'Calidad gráfica',
      gfxLabels: {
        low: { name: 'Baja (Más rápida)', desc: 'Mapa nítido y plano para máximo rendimiento.' },
        medium: { name: 'Media', desc: 'Equilibrio entre fluidez, sombras y humo.' },
        high: { name: 'Alta', desc: 'Todo el detalle con trenes, barcos y olas.' },
        ultra: { name: 'Ultra', desc: 'Máxima nitidez, nubes y animación completa.' },
      },
      animations: 'Animaciones',
      animationsDesc: 'Activa o desactiva transiciones, humo y rutas marítimas animadas.',
    },
    game: {
      heading: 'Preferencias de partida',
      autosave: 'Frecuencia de autoguardado',
      autosaveLabels: {
        off: 'Desactivado',
        monthly: 'Mensual (4 sem.)',
        quarterly: 'Trimestral (12 sem.)',
        yearly: 'Anual (52 sem.)',
      },
      defaultSpeed: 'Velocidad predeterminada',
      autoPauseEvents: 'Pausa automática en eventos',
      autoPauseEventsDesc: 'Pausa el tiempo cuando ocurre un evento histórico.',
      autoPauseWar: 'Pausa automática en guerra',
      autoPauseWarDesc: 'Pausa el tiempo si estalla una guerra que te involucra.',
      showTooltips: 'Descripciones emergentes',
      showTooltipsDesc: 'Muestra explicaciones al pasar o tocar los valores.',
      showTutorial: 'Consejos de tutorial',
      showTutorialDesc: 'Muestra guías y sugerencias para principiantes.',
      replayTutorial: 'Repetir tutorial',
    },
    controls: {
      heading: 'Atajos de teclado',
      desc: 'Controles rápidos disponibles al jugar en PC y portátil.',
      colKey: 'Tecla',
      colAction: 'Acción',
      bindings: [
        { keys: 'Space', action: 'Pausar / Reanudar el tiempo' },
        { keys: '1 – 5', action: 'Cambiar velocidad (1× a 5×)' },
        { keys: 'Esc', action: 'Cerrar panel o ventana activa' },
        { keys: 'O', action: 'Resumen del país' },
        { keys: 'G', action: 'Política y leyes' },
        { keys: 'B', action: 'Edificios' },
        { keys: 'M', action: 'Mercado y comercio' },
        { keys: 'K', action: 'Presupuesto' },
        { keys: 'P', action: 'Población' },
        { keys: 'T', action: 'Árbol tecnológico' },
        { keys: 'D', action: 'Diplomacia y guerra' },
        { keys: 'Ctrl / ⌘ + S', action: 'Guardar partida ahora' },
        { keys: 'F', action: 'Pantalla completa' },
        { keys: ',', action: 'Abrir Configuración' },
      ],
    },
    save: {
      heading: 'Gestión de guardados',
      desc: 'Exporta, importa o elimina tu campaña guardada localmente.',
      statusFound: 'Hay una partida guardada en este dispositivo.',
      statusEmpty: 'No hay ninguna partida guardada en este dispositivo.',
      exportBtn: 'Exportar guardado',
      exportDone: 'Guardado exportado como archivo JSON.',
      importBtn: 'Importar guardado',
      importDone: 'Guardado importado y cargado.',
      importError: 'Archivo inválido. Elige una exportación JSON válida.',
      deleteBtn: 'Eliminar guardado',
      deleteConfirmTitle: '¿Eliminar permanentemente tu partida guardada?',
      deleteConfirmBtn: 'Sí, eliminar',
      deleteCancelBtn: 'Cancelar',
      deleteDone: 'Partida guardada eliminada.',
    },
  },
  zh: {
    title: '设置',
    subtitle: '所有偏好即时生效，并自动保存在本地。',
    close: '关闭',
    resetDefaults: '恢复默认',
    resetConfirm: '确认重置',
    resetCancel: '取消',
    resetDone: '已恢复为默认设置。',
    on: '开',
    off: '关',
    tabs: {
      language: '语言',
      sound: '声音',
      display: '显示',
      game: '游戏',
      controls: '按键',
      save: '存档数据',
    },
    language: {
      heading: '界面语言',
      desc: '选择语言。开始新游戏或读档绝不会覆盖您的选择。',
      savedNote: '自动保存',
    },
    sound: {
      heading: '音效设置',
      desc: '调节界面点击、金币、建造与战斗音效。',
      sfxVolume: '音效音量',
      mute: '静音音效',
      testSound: '试听音效',
      noMusicNote: '本游戏不包含背景音乐。',
    },
    display: {
      heading: '显示与界面',
      fullscreen: '全屏模式',
      enterFullscreen: '进入全屏',
      exitFullscreen: '退出全屏',
      fullscreenUnavailable: '当前浏览器窗口不允许切换全屏。',
      uiScale: '界面缩放',
      textSize: '文字大小',
      textSizeLabels: {
        sm: '小',
        md: '标准',
        lg: '大',
        xl: '超大',
      },
      graphicsQuality: '画质',
      gfxLabels: {
        low: { name: '低（流畅）', desc: '简洁平面地图，最高帧率与省电。' },
        medium: { name: '中', desc: '均衡表现，开启阴影与烟雾。' },
        high: { name: '高', desc: '完整细节，包含火车、船只与水波。' },
        ultra: { name: '超高', desc: '最高清晰度、云层与完整动态。' },
      },
      animations: '动画效果',
      animationsDesc: '开关界面过渡、烟雾与动态海运航线。',
    },
    game: {
      heading: '游戏偏好',
      autosave: '自动存档频率',
      autosaveLabels: {
        off: '关闭',
        monthly: '每月（4周）',
        quarterly: '每季度（12周）',
        yearly: '每年（52周）',
      },
      defaultSpeed: '默认游戏速度',
      autoPauseEvents: '事件时自动暂停',
      autoPauseEventsDesc: '触发历史事件时自动暂停时间。',
      autoPauseWar: '开战时自动暂停',
      autoPauseWarDesc: '与您有关的战争爆发时自动暂停时间。',
      showTooltips: '提示框',
      showTooltipsDesc: '悬停或点击数值时显示说明。',
      showTutorial: '新手引导提示',
      showTutorialDesc: '显示操作引导与入门提示。',
      replayTutorial: '重看新手教程',
    },
    controls: {
      heading: '键盘快捷键',
      desc: '在电脑游玩时可用的快捷按键。',
      colKey: '按键',
      colAction: '功能',
      bindings: [
        { keys: 'Space', action: '暂停 / 继续时间' },
        { keys: '1 – 5', action: '切换速度（1× 至 5×）' },
        { keys: 'Esc', action: '关闭当前面板或抽屉' },
        { keys: 'O', action: '打开国家概览' },
        { keys: 'G', action: '打开政治与法律' },
        { keys: 'B', action: '打开建筑' },
        { keys: 'M', action: '打开市场与贸易' },
        { keys: 'K', action: '打开预算' },
        { keys: 'P', action: '打开人口' },
        { keys: 'T', action: '打开科技树' },
        { keys: 'D', action: '打开外交与战争' },
        { keys: 'Ctrl / ⌘ + S', action: '立即存档' },
        { keys: 'F', action: '切换全屏' },
        { keys: ',', action: '打开设置' },
      ],
    },
    save: {
      heading: '存档管理',
      desc: '导出、导入或删除保存在本设备的战役存档。',
      statusFound: '检测到本设备有本地存档。',
      statusEmpty: '本设备暂无本地存档。',
      exportBtn: '导出存档',
      exportDone: '存档已导出为 JSON 文件。',
      importBtn: '导入存档',
      importDone: '存档导入并加载成功。',
      importError: '存档文件无效，请选择有效的 JSON 导出文件。',
      deleteBtn: '删除存档',
      deleteConfirmTitle: '确定要永久删除您的本地存档吗？',
      deleteConfirmBtn: '确认删除',
      deleteCancelBtn: '取消',
      deleteDone: '本地存档已删除。',
    },
  },
};
