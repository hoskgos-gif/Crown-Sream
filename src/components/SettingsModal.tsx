import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Gamepad2,
  Globe2,
  HardDrive,
  Keyboard,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AUTOSAVE_OPTIONS,
  GameSettings,
  SETTINGS_COPY,
  TEXT_SIZE_OPTIONS,
  UI_SCALE_OPTIONS,
} from '../data/settings';
import { GRAPHICS_ORDER } from '../data/graphicsConfig';
import { LANGUAGE_META, LANGUAGE_ORDER, pickText } from '../data/i18n';
import { soundFX } from '../utils/audio';

type SettingsTab = 'language' | 'sound' | 'display' | 'game' | 'controls' | 'save';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  hasSavedGame: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetDefaults: () => void;
  onExportSave: () => boolean;
  onImportSave: (jsonText: string) => boolean;
  onDeleteSave: () => void;
  onReplayTutorial?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  hasSavedGame,
  onClose,
  onUpdateSettings,
  onResetDefaults,
  onExportSave,
  onImportSave,
  onDeleteSave,
  onReplayTutorial,
}) => {
  const [tab, setTab] = useState<SettingsTab>('language');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [fullscreenError, setFullscreenError] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const copy = SETTINGS_COPY[settings.language];
  const isRtl = settings.language === 'ar';

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!open) {
      setConfirmDelete(false);
      setConfirmReset(false);
      setStatusMessage(null);
      setFullscreenError(false);
    }
  }, [open]);

  if (!open) return null;

  const flashStatus = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setStatusMessage({ text, tone });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  };

  const toggleFullscreen = async () => {
    soundFX.playClick();
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        setFullscreenError(true);
      }
    } catch {
      setFullscreenError(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportSave(text);
      if (ok) {
        soundFX.playCoin();
        flashStatus(copy.save.importDone, 'ok');
      } else {
        soundFX.playError();
        flashStatus(copy.save.importError, 'err');
      }
    };
    reader.onerror = () => {
      soundFX.playError();
      flashStatus(copy.save.importError, 'err');
    };
    reader.readAsText(file);
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'language', label: copy.tabs.language, icon: Globe2 },
    { id: 'sound', label: copy.tabs.sound, icon: Volume2 },
    { id: 'display', label: copy.tabs.display, icon: Monitor },
    { id: 'game', label: copy.tabs.game, icon: Gamepad2 },
    { id: 'controls', label: copy.tabs.controls, icon: Keyboard },
    { id: 'save', label: copy.tabs.save, icon: HardDrive },
  ];

  const ToggleSwitch: React.FC<{
    checked: boolean;
    onToggle: () => void;
    ariaLabel: string;
  }> = ({ checked, onToggle, ariaLabel }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => {
        onToggle();
      }}
      className={`shrink-0 px-3 py-1.5 rounded text-xs font-bold border transition-colors whitespace-nowrap ${
        checked
          ? 'bg-emerald-900/75 border-emerald-400/70 text-emerald-100'
          : 'bg-[#131C1F] border-[#C5A25C]/35 text-[#B4B0A2] hover:text-[#F5EBD4]'
      }`}
    >
      {checked ? copy.on : copy.off}
    </button>
  );

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      className="vic-settings-backdrop fixed inset-0 z-[110] bg-black/75 backdrop-blur-[3px] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="vic-settings-modal vic-panel w-full max-w-3xl max-h-[calc(100dvh-16px)] sm:max-h-[88dvh] rounded-md flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="vic-header-ribbon px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-[#F5DC93] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-bold text-[#F5DC93] whitespace-nowrap">
                {copy.title}
              </h2>
              <p className="hidden sm:block text-[11px] text-[#E6D9BE]/85 leading-tight">
                {copy.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playClick();
              onClose();
            }}
            aria-label={copy.close}
            className="w-8 h-8 rounded-full border border-[#C5A25C]/75 bg-[#1B2628] hover:bg-[#2B3D40] flex items-center justify-center text-[#F5EBD4] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Tab Bar (never wraps letters vertically!) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-2.5 sm:px-4 py-2 bg-[#141D20] border-b border-[#C5A25C]/30 shrink-0">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  soundFX.playTab();
                  setTab(id);
                }}
                className={`px-3 py-1.5 min-h-[36px] rounded text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'vic-btn-gold'
                    : 'bg-[#1B2629] border-[#C5A25C]/25 text-[#D8D0BE] hover:border-[#C5A25C]/60 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-4">
          {statusMessage && (
            <div
              className={`rounded px-3 py-2 text-xs font-semibold border ${
                statusMessage.tone === 'ok'
                  ? 'bg-emerald-950/75 border-emerald-400/55 text-emerald-200'
                  : 'bg-red-950/75 border-red-400/55 text-red-200'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* LANGUAGE TAB */}
          {tab === 'language' && (
            <div className="space-y-3">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93]">
                  {copy.language.heading}
                </h3>
                <p className="text-xs text-[#C7C0B0] mt-0.5">{copy.language.desc}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LANGUAGE_ORDER.map((lang) => {
                  const active = settings.language === lang;
                  const meta = LANGUAGE_META[lang];
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        onUpdateSettings({ language: lang });
                        soundFX.playClick();
                      }}
                      className={`p-3 rounded-md border text-start flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'bg-[#3C2919]/90 border-[#E5C785] text-[#FFF4D2]'
                          : 'bg-[#182326] border-[#C5A25C]/25 text-[#E8E0CE] hover:border-[#C5A25C]/65'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold whitespace-nowrap">{meta.label}</div>
                        <div className="text-[11px] text-[#B8C0C2] whitespace-nowrap mt-0.5">
                          {meta.short} · {lang === 'ar' ? 'RTL' : 'LTR'}
                        </div>
                      </div>
                      {active && (
                        <span className="w-6 h-6 rounded-full bg-[#C9A65E] text-[#1A130C] flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-emerald-300/90 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.language.savedNote}</span>
              </div>
            </div>
          )}

          {/* SOUND TAB (SFX only, NO music) */}
          {tab === 'sound' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93]">
                  {copy.sound.heading}
                </h3>
                <p className="text-xs text-[#C7C0B0] mt-0.5">{copy.sound.desc}</p>
              </div>

              <div className="vic-card rounded-md p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex items-center gap-2.5">
                  {settings.muted ? (
                    <VolumeX className="w-4 h-4 text-red-300 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#DFC37E] shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm font-bold text-[#F2EBDC]">{copy.sound.mute}</span>
                </div>
                <ToggleSwitch
                  checked={settings.muted}
                  ariaLabel={copy.sound.mute}
                  onToggle={() => {
                    const nextMuted = !settings.muted;
                    onUpdateSettings({ muted: nextMuted });
                    if (!nextMuted) {
                      soundFX.muted = false;
                      soundFX.playClick();
                    }
                  }}
                />
              </div>

              <div className="vic-card rounded-md p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="vic-sfx-volume" className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                    {copy.sound.sfxVolume}
                  </label>
                  <span className="text-xs font-mono-nums font-bold text-[#F5DC93] whitespace-nowrap">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  id="vic-sfx-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => {
                    const nextVol = Math.max(0, Math.min(1, Number(e.target.value) / 100));
                    onUpdateSettings({ sfxVolume: nextVol, muted: nextVol === 0 ? true : settings.muted });
                  }}
                  className="w-full accent-[#C9A65E] cursor-pointer"
                />
                <div className="pt-1 space-y-2">
                  <div className="text-[11px] text-[#AEB4AD]">{copy.sound.noMusicNote}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'coins', en: 'Coins', ar: 'عملات', es: 'Monedas', zh: '金币', fn: () => soundFX.playCoin() },
                        { id: 'hammer', en: 'Hammer', ar: 'مطرقة', es: 'Martillo', zh: '锤击', fn: () => soundFX.playHammerBuild() },
                        { id: 'cannon', en: 'Cannon', ar: 'مدفع', es: 'Cañón', zh: '火炮', fn: () => soundFX.playCannon() },
                        { id: 'steam', en: 'Steam', ar: 'بخار', es: 'Vapor', zh: '蒸汽', fn: () => soundFX.playSteamHiss() },
                        { id: 'paper', en: 'Paper', ar: 'ورق', es: 'Papel', zh: '纸张', fn: () => soundFX.playPaperFlip() },
                        { id: 'crowd', en: 'Crowd', ar: 'سوق', es: 'Multitud', zh: '集市', fn: () => soundFX.playMarketBustle() },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        disabled={settings.muted || settings.sfxVolume <= 0}
                        onClick={() => {
                          soundFX.unlockFromGesture();
                          soundFX.volume = settings.sfxVolume;
                          soundFX.muted = settings.muted;
                          btn.fn();
                        }}
                        className="vic-btn-gold px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-40"
                      >
                        {pickText(settings.language, btn)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DISPLAY TAB */}
          {tab === 'display' && (
            <div className="space-y-4">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93]">
                {copy.display.heading}
              </h3>

              {/* Fullscreen */}
              <div className="vic-card rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                  {copy.display.fullscreen}
                </span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="vic-btn-gold px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{copy.display.exitFullscreen}</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{copy.display.enterFullscreen}</span>
                    </>
                  )}
                </button>
                {fullscreenError && (
                  <p className="w-full text-[11px] text-amber-300 mt-1">
                    {copy.display.fullscreenUnavailable}
                  </p>
                )}
              </div>

              {/* UI Scale */}
              <div className="vic-card rounded-md p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[#F2EBDC]">{copy.display.uiScale}</span>
                  <span className="text-xs font-mono-nums text-[#F5DC93] whitespace-nowrap">
                    {Math.round(settings.uiScale * 100)}%
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {UI_SCALE_OPTIONS.map((scale) => {
                    const active = settings.uiScale === scale;
                    return (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          onUpdateSettings({ uiScale: scale });
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-mono-nums font-bold border whitespace-nowrap ${
                          active
                            ? 'vic-btn-gold'
                            : 'bg-[#141E21] border-[#C5A25C]/30 text-[#D8D0BE] hover:border-[#C5A25C]/70'
                        }`}
                      >
                        {Math.round(scale * 100)}%
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Text Size */}
              <div className="vic-card rounded-md p-3 space-y-2">
                <span className="text-xs sm:text-sm font-bold text-[#F2EBDC] block">
                  {copy.display.textSize}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {TEXT_SIZE_OPTIONS.map((sz) => {
                    const active = settings.textSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          onUpdateSettings({ textSize: sz });
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-bold border whitespace-nowrap ${
                          active
                            ? 'vic-btn-gold'
                            : 'bg-[#141E21] border-[#C5A25C]/30 text-[#D8D0BE] hover:border-[#C5A25C]/70'
                        }`}
                      >
                        {copy.display.textSizeLabels[sz]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Graphics Quality */}
              <div className="vic-card rounded-md p-3 space-y-2">
                <span className="text-xs sm:text-sm font-bold text-[#F2EBDC] block">
                  {copy.display.graphicsQuality}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GRAPHICS_ORDER.map((q) => {
                    const active = settings.graphicsQuality === q;
                    const info = copy.display.gfxLabels[q];
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          onUpdateSettings({ graphicsQuality: q });
                        }}
                        className={`p-2.5 rounded border text-start transition-colors ${
                          active
                            ? 'bg-[#3C2919]/90 border-[#E5C785] text-[#FFF4D2]'
                            : 'bg-[#141E21] border-[#C5A25C]/25 text-[#DCD4C2] hover:border-[#C5A25C]/65'
                        }`}
                      >
                        <div className="text-xs font-bold">{info.name}</div>
                        <div className="text-[10.5px] text-[#B8C0C2] mt-0.5 leading-snug">{info.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Animations */}
              <div className="vic-card rounded-md p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                    {copy.display.animations}
                  </div>
                  <div className="text-[11px] text-[#B8C0C2] mt-0.5 leading-snug">
                    {copy.display.animationsDesc}
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.animations}
                  ariaLabel={copy.display.animations}
                  onToggle={() => {
                    soundFX.playClick();
                    onUpdateSettings({ animations: !settings.animations });
                  }}
                />
              </div>
            </div>
          )}

          {/* GAME TAB */}
          {tab === 'game' && (
            <div className="space-y-3.5">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93]">
                {copy.game.heading}
              </h3>

              {/* Autosave */}
              <div className="vic-card rounded-md p-3 space-y-2">
                <span className="text-xs sm:text-sm font-bold text-[#F2EBDC] block">
                  {copy.game.autosave}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AUTOSAVE_OPTIONS.map((freq) => {
                    const active = settings.autosaveFrequency === freq;
                    return (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          onUpdateSettings({ autosaveFrequency: freq });
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-bold border whitespace-nowrap ${
                          active
                            ? 'vic-btn-gold'
                            : 'bg-[#141E21] border-[#C5A25C]/30 text-[#D8D0BE] hover:border-[#C5A25C]/70'
                        }`}
                      >
                        {copy.game.autosaveLabels[freq]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default Speed */}
              <div className="vic-card rounded-md p-3 space-y-2">
                <span className="text-xs sm:text-sm font-bold text-[#F2EBDC] block">
                  {copy.game.defaultSpeed}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((s) => {
                    const active = settings.defaultSpeed === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          soundFX.playSpeedChange(s);
                          onUpdateSettings({ defaultSpeed: s });
                        }}
                        className={`min-w-[44px] px-3 py-1.5 rounded text-xs font-mono-nums font-bold border whitespace-nowrap ${
                          active
                            ? 'vic-btn-gold'
                            : 'bg-[#141E21] border-[#C5A25C]/30 text-[#D8D0BE] hover:border-[#C5A25C]/70'
                        }`}
                      >
                        {s}×
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auto-pause Events */}
              <div className="vic-card rounded-md p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                    {copy.game.autoPauseEvents}
                  </div>
                  <div className="text-[11px] text-[#B8C0C2] mt-0.5 leading-snug">
                    {copy.game.autoPauseEventsDesc}
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.autoPauseEvents}
                  ariaLabel={copy.game.autoPauseEvents}
                  onToggle={() => {
                    soundFX.playClick();
                    onUpdateSettings({ autoPauseEvents: !settings.autoPauseEvents });
                  }}
                />
              </div>

              {/* Auto-pause War */}
              <div className="vic-card rounded-md p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                    {copy.game.autoPauseWar}
                  </div>
                  <div className="text-[11px] text-[#B8C0C2] mt-0.5 leading-snug">
                    {copy.game.autoPauseWarDesc}
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.autoPauseWar}
                  ariaLabel={copy.game.autoPauseWar}
                  onToggle={() => {
                    soundFX.playClick();
                    onUpdateSettings({ autoPauseWar: !settings.autoPauseWar });
                  }}
                />
              </div>

              {/* Tooltips */}
              <div className="vic-card rounded-md p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                    {copy.game.showTooltips}
                  </div>
                  <div className="text-[11px] text-[#B8C0C2] mt-0.5 leading-snug">
                    {copy.game.showTooltipsDesc}
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.showTooltips}
                  ariaLabel={copy.game.showTooltips}
                  onToggle={() => {
                    soundFX.playClick();
                    onUpdateSettings({ showTooltips: !settings.showTooltips });
                  }}
                />
              </div>

              {/* Tutorial */}
              <div className="vic-card rounded-md p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold text-[#F2EBDC]">
                    {copy.game.showTutorial}
                  </div>
                  <div className="text-[11px] text-[#B8C0C2] mt-0.5 leading-snug">
                    {copy.game.showTutorialDesc}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onReplayTutorial && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.unlockFromGesture();
                        soundFX.playClick();
                        onReplayTutorial();
                      }}
                      className="px-2.5 py-1.5 rounded text-xs font-bold border border-[#C5A25C]/45 bg-[#223236] hover:bg-[#2E4348] text-[#F5DC93] whitespace-nowrap"
                    >
                      {copy.game.replayTutorial}
                    </button>
                  )}
                  <ToggleSwitch
                    checked={settings.showTutorial}
                    ariaLabel={copy.game.showTutorial}
                    onToggle={() => {
                      soundFX.playClick();
                      onUpdateSettings({ showTutorial: !settings.showTutorial });
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* CONTROLS TAB */}
          {tab === 'controls' && (
            <div className="space-y-3">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93]">
                  {copy.controls.heading}
                </h3>
                <p className="text-xs text-[#C7C0B0] mt-0.5">{copy.controls.desc}</p>
              </div>
              <div className="overflow-x-auto rounded-md border border-[#C5A25C]/30">
                <table className="w-full min-w-[320px] text-xs">
                  <thead className="bg-[#141D20] text-[#DFC37E] border-b border-[#C5A25C]/25">
                    <tr>
                      <th className="text-start px-3 py-2 font-bold whitespace-nowrap">
                        {copy.controls.colKey}
                      </th>
                      <th className="text-start px-3 py-2 font-bold whitespace-nowrap">
                        {copy.controls.colAction}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C5A25C]/15">
                    {copy.controls.bindings.map((row) => (
                      <tr key={row.keys} className="bg-[#182326]/70">
                        <td className="px-3 py-2 whitespace-nowrap">
                          <kbd className="inline-block px-2 py-0.5 rounded bg-[#11191B] border border-[#C5A25C]/45 font-mono-nums text-[11px] font-bold text-[#F5DC93]">
                            {row.keys}
                          </kbd>
                        </td>
                        <td className="px-3 py-2 text-[#EDE5D3]">{row.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SAVE DATA TAB */}
          {tab === 'save' && (
            <div className="space-y-3.5">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93]">
                  {copy.save.heading}
                </h3>
                <p className="text-xs text-[#C7C0B0] mt-0.5">{copy.save.desc}</p>
              </div>

              <div className="vic-card rounded-md p-3 text-xs font-semibold flex items-center justify-between gap-2">
                <span className={hasSavedGame ? 'text-emerald-300' : 'text-[#B8B2A4]'}>
                  {hasSavedGame ? copy.save.statusFound : copy.save.statusEmpty}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!hasSavedGame}
                  onClick={() => {
                    const ok = onExportSave();
                    if (ok) {
                      soundFX.playCoin();
                      flashStatus(copy.save.exportDone, 'ok');
                    } else {
                      soundFX.playError();
                      flashStatus(copy.save.statusEmpty, 'err');
                    }
                  }}
                  className="vic-btn-gold px-3 py-2.5 rounded text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{copy.save.exportBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    fileInputRef.current?.click();
                  }}
                  className="px-3 py-2.5 rounded text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap bg-[#223236] hover:bg-[#2E4348] border border-[#C5A25C]/55 text-[#F5EBD4] transition-colors"
                >
                  <Upload className="w-4 h-4 shrink-0 text-[#F5DC93]" />
                  <span>{copy.save.importBtn}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              <div className="vic-card rounded-md p-3.5 border-red-500/30 space-y-2.5">
                {!confirmDelete ? (
                  <button
                    type="button"
                    disabled={!hasSavedGame}
                    onClick={() => {
                      soundFX.playClick();
                      setConfirmDelete(true);
                    }}
                    className="w-full px-3 py-2 rounded text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap bg-[#421B1D] hover:bg-[#5B2326] disabled:opacity-40 disabled:cursor-not-allowed border border-red-400/50 text-red-200 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>{copy.save.deleteBtn}</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-red-200">{copy.save.deleteConfirmTitle}</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSave();
                          setConfirmDelete(false);
                          soundFX.playGavel();
                          flashStatus(copy.save.deleteDone, 'ok');
                        }}
                        className="px-3 py-1.5 rounded text-xs font-bold bg-red-700 hover:bg-red-600 border border-red-300 text-white whitespace-nowrap"
                      >
                        {copy.save.deleteConfirmBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.playClick();
                          setConfirmDelete(false);
                        }}
                        className="px-3 py-1.5 rounded text-xs font-bold bg-[#1A2426] border border-[#C5A25C]/40 text-[#E5DEC9] whitespace-nowrap"
                      >
                        {copy.save.deleteCancelBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer: Reset to Default + Close */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-[#141D20] border-t border-[#C5A25C]/30 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setConfirmReset(true);
                }}
                className="px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 whitespace-nowrap bg-[#242F33] hover:bg-[#314045] border border-[#C5A25C]/35 text-[#E5DCC7]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.resetDefaults}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                    setConfirmReset(false);
                    soundFX.playClick();
                    flashStatus(copy.resetDone, 'ok');
                  }}
                  className="px-3 py-1.5 rounded text-xs font-bold bg-amber-700 hover:bg-amber-600 border border-amber-300 text-white whitespace-nowrap"
                >
                  {copy.resetConfirm}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded text-xs font-bold bg-[#1A2426] border border-[#C5A25C]/35 text-[#E5DEC9] whitespace-nowrap"
                >
                  {copy.resetCancel}
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playClick();
              onClose();
            }}
            className="vic-btn-gold px-4 py-1.5 rounded text-xs font-bold whitespace-nowrap"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};
