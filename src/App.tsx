import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { RotateCw, X } from 'lucide-react';
import {
  BUILDINGS,
  createInitialJournalEntries,
  createInitialNations,
  createInitialStates,
  getStateDepositCap,
} from './data/world1836';
import { GRAPHICS_ORDER, loadSavedGraphicsQuality, saveGraphicsQuality } from './data/graphicsConfig';
import {
  applySettingsToDOM,
  autosaveWeeksInterval,
  GameSettings,
  getDefaultSettings,
  loadSettings,
  saveLanguage,
  saveSettings,
} from './data/settings';
import { PLAYABLE_NATION_META } from './data/atlasConfig';
import { createInitialAchievements } from './data/modifiersAndAchievements';
import { nextLanguage, pickText, t } from './data/i18n';
import { useGlobalDragScroll } from './hooks/useDragScroll';
import {
  addSecondaryDemand,
  adjustInstitutionLevel,
  applyWeeklyTick,
  backDownPlay,
  capitulateWar,
  declareIndependence,
  escalatePlayToWar,
  formatGameDate,
  formatNumber,
  launchDiplomaticPlay,
  proposePeace,
  queueTech,
  recalcAllEconomies,
  recruitCommander,
  recruitUnit,
  reinforcePlayBattle,
  removeQueuedTech,
  resolveEventChoice,
  setInterestGroupStance,
  setPlayFrontOrder,
  setRivalry,
  setTariffStance,
  startLawEnactment,
  supportPlaySide,
  suppressPoliticalMovement,
  swayDiplomaticPlay,
  toggleConsumptionTax,
  toggleEmbargo,
  toggleMobilizationOption,
  toggleStateDecree,
  triggerBattleVolley,
} from './engine/simulation';
import { soundFX } from './utils/audio';
import { crazyGames } from './utils/crazygames';
import {
  ActiveTab,
  BuildingTypeId,
  DecreeId,
  FrontOrder,
  GameState,
  GoodId,
  GraphicsQuality,
  InstitutionId,
  InterestGroupId,
  JournalEntry,
  Language,
  LawId,
  TariffStance,
  TaxLevel,
} from './types/game';
import { TitleScreen } from './components/TitleScreen';
import {
  VictoriaBottomLensBar,
  VictoriaLeftRail,
  VictoriaMobileTopBar,
  VictoriaRightOutliner,
  VictoriaTopLeftCluster,
  VictoriaTopRightClock,
} from './components/VictoriaChrome';
import { MapTheme, VictoriaAtlasMap } from './components/VictoriaAtlasMap';
import { CountryDossierPanel } from './components/CountryDossierPanel';
import { PoliticsPanel } from './components/PoliticsPanel';
import { EconomyMarketPanel } from './components/EconomyMarketPanel';
import { BuildingsPanel } from './components/BuildingsPanel';
import {
  BudgetPanel,
  PopsPanel,
  TechnologyPanel,
} from './components/BudgetPopsTechPanels';
import { DiplomacyMilitaryPanel } from './components/DiplomacyMilitaryPanel';
import { EventModal } from './components/EventModal';
import { ProvinceDioramaView } from './components/ProvinceDioramaView';
import { BattleViewModal } from './components/BattleViewModal';
import {
  CharacterInspectorDrawer,
  CharacterProfile,
  JournalEntryDrawer,
  TechUnlockedModal,
} from './components/VictoriaOverlays';
import {
  ForeignCountryDossierModal,
  StrategicObjectivesDrawer,
  TreatyDraftModal,
} from './components/VictoriaDiplomacyModals';
import { ArmyFormationDrawer } from './components/ArmyFormationDrawer';
import { OfflineIndicator } from './components/PWAControls';
import { SettingsModal } from './components/SettingsModal';
import {
  hasCompletedTutorial,
  setCompletedTutorial,
  TutorialOverlay,
} from './components/TutorialOverlay';

const SAVE_KEY = 'crown_steam_1836_save_v1';

function buildFreshGameState(playerNationId = 'egy', language: Language = 'en'): GameState {
  const nations = createInitialNations();
  const states = createInitialStates();
  recalcAllEconomies(nations, states);
  return {
    screen: 'title',
    language,
    playerNationId,
    currentWeek: 0,
    currentDay: 0,
    isPaused: true,
    speed: 2,
    mapMode: 'political',
    activeTab: 'overview',
    selectedStateId: null,
    nations,
    states,
    diplomaticPlays: [],
    journalEntries: createInitialJournalEntries(playerNationId),
    achievements: createInitialAchievements(playerNationId),
    graphicsQuality: loadSavedGraphicsQuality(),
    activeEvent: null,
    triggeredEventIds: [],
    notifications: [],
    audioMuted: false,
    gameOver: false,
  };
}

export default function App() {
  useGlobalDragScroll();
  const [settings, setSettings] = useState<GameSettings>(() => {
    const initial = loadSettings();
    applySettingsToDOM(initial);
    return initial;
  });
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [game, setGame] = useState<GameState>(() => {
    const initialSettings = loadSettings();
    const fresh = buildFreshGameState('egy', initialSettings.language);
    fresh.speed = initialSettings.defaultSpeed;
    fresh.audioMuted = initialSettings.muted;
    fresh.graphicsQuality = initialSettings.graphicsQuality;
    return fresh;
  });
  const [panelOpen, setPanelOpen] = useState<boolean>(false);
  const [mapTheme, setMapTheme] = useState<MapTheme>('paper');
  const [dioramaStateId, setDioramaStateId] = useState<string | null>(null);
  const [activeBattlePlayId, setActiveBattlePlayId] = useState<string | null>(null);
  const [selectedJournalEntry, setSelectedJournalEntry] = useState<JournalEntry | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterProfile | null>(null);
  const [draftTreatyTargetId, setDraftTreatyTargetId] = useState<string | null>(null);
  const [inspectNationId, setInspectNationId] = useState<string | null>(null);
  const [objectivesOpen, setObjectivesOpen] = useState<boolean>(false);
  const [armyDrawerOpen, setArmyDrawerOpen] = useState<boolean>(false);
  const [activeObjectiveStateId, setActiveObjectiveStateId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [dismissRotateHint, setDismissRotateHint] = useState<boolean>(false);
  const [tutorialDone, setTutorialDone] = useState<boolean>(() => hasCompletedTutorial());
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  });

  const savedGameSummary = useMemo(() => {
    if (!hasSavedGame) return null;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      const n = parsed.nations?.[parsed.playerNationId];
      if (!n) return null;
      return {
        nationId: parsed.playerNationId,
        nationNameEn: n.nameEn,
        nationNameAr: n.nameAr,
        currentWeek: parsed.currentWeek ?? 0,
        dayOffset: parsed.currentDay ?? 0,
        gdp: n.gdp ?? 0,
        treasury: n.treasury ?? 0,
      };
    } catch {
      return null;
    }
  }, [hasSavedGame, game.screen, savedToast]);

  // Keep latest refs so callbacks & timers avoid stale closures or audio side-effects in updaters
  const gameRef = useRef(game);
  gameRef.current = game;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const prevAchDoneRef = useRef(0);
  const prevUnlockedTechRef = useRef<GameState['newlyUnlockedTech']>(null);
  const prevEventIdRef = useRef<string | null>(null);
  const prevPlayerWarIdsRef = useRef<Set<string>>(new Set());

  // Initialize optional CrazyGames SDK v3 bridge (safe no-op when absent)
  useEffect(() => {
    let unsubMute: (() => void) | undefined;
    void crazyGames.init().then(() => {
      crazyGames.loadingStop();
      unsubMute = crazyGames.onPlatformMuteChange((muted) => {
        soundFX.setPlatformMuted(muted);
      });
    });
    return () => {
      unsubMute?.();
    };
  }, []);

  // Track active gameplayStart / gameplayStop for CrazyGames SDK v3
  useEffect(() => {
    const activePlay =
      game.screen === 'playing' && !game.isPaused && !game.gameOver && !settingsOpen && !game.activeEvent;
    if (activePlay) {
      crazyGames.gameplayStart();
    } else {
      crazyGames.gameplayStop();
    }
  }, [game.screen, game.isPaused, game.gameOver, game.activeEvent, settingsOpen]);

  // Persist and apply all user settings to DOM + audio immediately
  useEffect(() => {
    saveSettings(settings);
    applySettingsToDOM(settings);
  }, [settings]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next: GameSettings = { ...prev, ...patch };
      saveSettings(next);
      applySettingsToDOM(next);
      if (patch.language) {
        saveLanguage(patch.language);
      }
      return next;
    });
    if (
      patch.language !== undefined ||
      patch.muted !== undefined ||
      patch.graphicsQuality !== undefined
    ) {
      setGame((prev) => ({
        ...prev,
        ...(patch.language !== undefined ? { language: patch.language } : {}),
        ...(patch.muted !== undefined ? { audioMuted: patch.muted } : {}),
        ...(patch.graphicsQuality !== undefined ? { graphicsQuality: patch.graphicsQuality } : {}),
      }));
    }
  }, []);

  const handleResetSettings = useCallback(() => {
    const defaults = getDefaultSettings(settingsRef.current.language);
    setSettings(defaults);
    saveSettings(defaults);
    applySettingsToDOM(defaults);
    setGame((prev) => ({
      ...prev,
      audioMuted: defaults.muted,
      graphicsQuality: defaults.graphicsQuality,
      speed: defaults.defaultSpeed,
    }));
  }, []);

  // Play achievement, tech unlock, event notice & war horn SFX strictly once outside state updaters (StrictMode-safe!)
  useEffect(() => {
    if (game.screen !== 'playing') {
      prevAchDoneRef.current = game.achievements.filter((a) => a.completed).length;
      prevUnlockedTechRef.current = game.newlyUnlockedTech ?? null;
      prevEventIdRef.current = game.activeEvent?.id ?? null;
      prevPlayerWarIdsRef.current = new Set();
      return;
    }
    const doneCount = game.achievements.filter((a) => a.completed).length;
    if (doneCount > prevAchDoneRef.current) {
      soundFX.playAchievement();
      crazyGames.happytime();
    }
    prevAchDoneRef.current = doneCount;

    if (game.newlyUnlockedTech && game.newlyUnlockedTech !== prevUnlockedTechRef.current) {
      soundFX.playTechChime();
    }
    prevUnlockedTechRef.current = game.newlyUnlockedTech ?? null;

    const curEventId = game.activeEvent?.id ?? null;
    if (curEventId && curEventId !== prevEventIdRef.current) {
      soundFX.playEventNotice();
    }
    prevEventIdRef.current = curEventId;

    const curWars = new Set(
      game.diplomaticPlays
        .filter(
          (p) =>
            p.phase === 'war' &&
            (p.initiatorId === game.playerNationId || p.targetId === game.playerNationId)
        )
        .map((p) => p.id)
    );
    for (const id of curWars) {
      if (!prevPlayerWarIdsRef.current.has(id)) {
        soundFX.playWarHorn();
        break;
      }
    }
    prevPlayerWarIdsRef.current = curWars;
  }, [game.screen, game.achievements, game.newlyUnlockedTech, game.activeEvent, game.diplomaticPlays, game.playerNationId]);

  const handleCompleteTutorial = useCallback(() => {
    setCompletedTutorial(true);
    setTutorialDone(true);
  }, []);

  const handleReplayTutorial = useCallback(() => {
    setCompletedTutorial(false);
    setTutorialDone(false);
    handleUpdateSettings({ showTutorial: true });
    setSettingsOpen(false);
  }, [handleUpdateSettings]);

  // Smooth Day-by-Day Simulation Tick Loop (speed directly controls ms per calendar day!)
  useEffect(() => {
    const blockedByEvent = Boolean(game.activeEvent && settings.autoPauseEvents);
    if (game.screen !== 'playing' || game.isPaused || blockedByEvent || game.gameOver || settingsOpen) {
      return;
    }
    const dayIntervals: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 900,
      2: 500,
      3: 300,
      4: 180,
      5: 95,
    };
    const intervalMs = dayIntervals[game.speed] ?? 450;
    const timer = window.setInterval(() => {
      const cur = gameRef.current;
      const curDay = cur.currentDay ?? 0;
      if (curDay < 6) {
        soundFX.playClockTick(cur.speed);
      }
      setGame((prev) => {
        const d = prev.currentDay ?? 0;
        if (d < 6) {
          return { ...prev, currentDay: d + 1 };
        }
        const prevPlayerPlays = new Set(
          prev.diplomaticPlays
            .filter((p) => p.initiatorId === prev.playerNationId || p.targetId === prev.playerNationId)
            .map((p) => `${p.id}:${p.phase}`)
        );
        const next = applyWeeklyTick(prev);
        const s = settingsRef.current;
        const newEventFired = !prev.activeEvent && Boolean(next.activeEvent) && s.autoPauseEvents;
        const newWarOrPlay =
          s.autoPauseWar &&
          next.diplomaticPlays.some(
            (p) =>
              (p.initiatorId === next.playerNationId || p.targetId === next.playerNationId) &&
              !prevPlayerPlays.has(`${p.id}:${p.phase}`)
          );
        const shouldPause = newEventFired || newWarOrPlay;
        return {
          ...next,
          currentDay: 0,
          language: s.language,
          ...(shouldPause ? { isPaused: true } : {}),
        };
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [game.screen, game.isPaused, game.speed, game.activeEvent, game.gameOver, settings.autoPauseEvents, settingsOpen]);

  // Automatic idle local save using user's chosen autosave frequency
  useEffect(() => {
    const intervalWeeks = autosaveWeeksInterval(settings.autosaveFrequency);
    if (intervalWeeks <= 0 || game.screen !== 'playing' || game.currentWeek <= 0 || game.currentWeek % intervalWeeks !== 0) {
      return;
    }
    const saveTask = () => {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(gameRef.current));
        setHasSavedGame(true);
      } catch {
        // ignore storage quota errors
      }
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(saveTask, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(saveTask, 250);
    return () => window.clearTimeout(timer);
  }, [game.currentWeek, game.screen, settings.autosaveFrequency]);

  // Keyboard shortcuts (synced with Controls tab in SettingsModal)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inField = ['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName);

      // Ctrl/Cmd + S saves immediately in game
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        if (game.screen === 'playing') {
          e.preventDefault();
          try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(gameRef.current));
            setHasSavedGame(true);
            setSavedToast(true);
            soundFX.playSave();
            window.setTimeout(() => setSavedToast(false), 1800);
          } catch {
            // ignore
          }
        }
        return;
      }

      if (e.code === 'Comma' && !inField) {
        e.preventDefault();
        soundFX.playClick();
        setSettingsOpen((prev) => !prev);
        return;
      }

      if (e.code === 'Escape' && settingsOpen) {
        soundFX.playClick();
        setSettingsOpen(false);
        return;
      }

      if (game.screen !== 'playing' || settingsOpen) return;

      if (e.code === 'Space' && !inField) {
        e.preventDefault();
        setGame((prev) => {
          soundFX.playPauseToggle(!prev.isPaused);
          return { ...prev, isPaused: !prev.isPaused };
        });
      } else if (!inField && !e.metaKey && !e.ctrlKey && !e.altKey && ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
        const nextSpeed = Number(e.code.replace('Digit', '')) as 1 | 2 | 3 | 4 | 5;
        soundFX.playSpeedChange(nextSpeed);
        setGame((prev) => ({ ...prev, speed: nextSpeed, isPaused: false }));
      } else if (!inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tabMap: Record<string, ActiveTab> = {
          KeyO: 'overview',
          KeyG: 'politics',
          KeyB: 'buildings',
          KeyM: 'market',
          KeyK: 'budget',
          KeyP: 'pops',
          KeyT: 'technology',
          KeyD: 'diplomacy',
        };
        if (tabMap[e.code]) {
          e.preventDefault();
          soundFX.playTab();
          setActiveBattlePlayId(null);
          setSelectedJournalEntry(null);
          setSelectedCharacter(null);
          setArmyDrawerOpen(false);
          const nextTab = tabMap[e.code];
          const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
          const isWideTab = nextTab === 'politics' || nextTab === 'technology';
          setGame((prev) => ({
            ...prev,
            activeTab: nextTab,
            selectedStateId: isMobile || isWideTab ? null : prev.selectedStateId,
          }));
          setPanelOpen(true);
        } else if (e.code === 'KeyF') {
          e.preventDefault();
          try {
            if (document.fullscreenElement) {
              void document.exitFullscreen?.();
            } else {
              void document.documentElement.requestFullscreen?.();
            }
          } catch {
            // ignore fullscreen errors
          }
        }
      }

      if (e.code === 'Escape') {
        if (dioramaStateId) {
          soundFX.playCityGate();
          setDioramaStateId(null);
        } else if (activeBattlePlayId) {
          soundFX.playClick();
          setActiveBattlePlayId(null);
        } else if (draftTreatyTargetId) {
          soundFX.playClick();
          setDraftTreatyTargetId(null);
        } else if (inspectNationId) {
          soundFX.playClick();
          setInspectNationId(null);
        } else if (armyDrawerOpen) {
          soundFX.playClick();
          setArmyDrawerOpen(false);
        } else if (objectivesOpen) {
          soundFX.playClick();
          setObjectivesOpen(false);
        } else if (selectedCharacter) {
          soundFX.playClick();
          setSelectedCharacter(null);
        } else if (selectedJournalEntry) {
          soundFX.playClick();
          setSelectedJournalEntry(null);
        } else {
          setPanelOpen(false);
          setGame((prev) => ({ ...prev, selectedStateId: null, newlyUnlockedTech: null }));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game.screen, settingsOpen, dioramaStateId, activeBattlePlayId, draftTreatyTargetId, inspectNationId, armyDrawerOpen, objectivesOpen, selectedCharacter, selectedJournalEntry]);

  const handleSaveGame = useCallback(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
      setHasSavedGame(true);
      setSavedToast(true);
      soundFX.playSave();
      window.setTimeout(() => setSavedToast(false), 1800);
    } catch {
      // ignore storage quota errors
    }
  }, [game]);

  const hydrateAndLoadSave = useCallback((raw: string): boolean => {
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.nations || !parsed.states || !parsed.nations[parsed.playerNationId]) {
      return false;
    }
    // Backward-compatibility hydration for older v1 saves
    Object.values(parsed.nations).forEach((n) => {
      if (!n.consumptionTaxes) n.consumptionTaxes = [];
      if (!Number.isFinite(n.loanBalance)) n.loanBalance = 0;
      if (!n.tradeRoutes) n.tradeRoutes = [];
      if (!n.constructionQueue) n.constructionQueue = [];
      if (!n.unlockedTechs) n.unlockedTechs = [];
      if (!Array.isArray(n.queuedTechIds)) n.queuedTechIds = [];
      if (!Array.isArray(n.mobilizationOptions)) n.mobilizationOptions = [];
      if (!Array.isArray(n.commanders)) n.commanders = [];
      if (!n.market) n.market = {} as GameState['nations'][string]['market'];
      Object.values(n.market).forEach((mg) => {
        if (mg && !Array.isArray(mg.priceHistory)) {
          mg.priceHistory = [mg.basePrice || mg.currentPrice, mg.currentPrice];
        }
        if (mg && !Number.isFinite(mg.prevPrice)) {
          mg.prevPrice = mg.currentPrice;
        }
      });
    });
    Object.values(parsed.states).forEach((st) => {
      if (!Array.isArray(st.decrees)) st.decrees = [];
      if (!Array.isArray(st.buildings)) st.buildings = [];
      st.buildings = st.buildings.map((b) => ({
        ...b,
        activeMethodIndex: Number.isFinite(b.activeMethodIndex) ? b.activeMethodIndex : 0,
        occupancy: Number.isFinite(b.occupancy) ? Math.max(0.1, Math.min(1, b.occupancy)) : 0.9,
        subsidized: Boolean(b.subsidized),
        weeklyProfit: Number.isFinite(b.weeklyProfit) ? b.weeklyProfit : 0,
      }));
    });
    recalcAllEconomies(parsed.nations, parsed.states, {
      stepPrices: false,
      diplomaticPlays: Array.isArray(parsed.diplomaticPlays) ? parsed.diplomaticPlays : [],
    });
    const curSettings = settingsRef.current;
    // Always preserve the player's persisted language, audio, and graphics preferences!
    soundFX.volume = curSettings.sfxVolume;
    soundFX.muted = curSettings.muted;
    const safeSpeed = ([1, 2, 3, 4, 5].includes(parsed.speed) ? parsed.speed : curSettings.defaultSpeed) as 1 | 2 | 3 | 4 | 5;
    setGame({
      ...parsed,
      language: curSettings.language,
      audioMuted: curSettings.muted,
      screen: 'playing',
      isPaused: true,
      speed: safeSpeed,
      currentWeek: Number.isFinite(parsed.currentWeek) && parsed.currentWeek >= 0 ? Math.floor(parsed.currentWeek) : 0,
      currentDay:
        Number.isFinite(parsed.currentDay) && (parsed.currentDay as number) >= 0 && (parsed.currentDay as number) <= 6
          ? Math.floor(parsed.currentDay as number)
          : 0,
      activeEvent: parsed.activeEvent ?? null,
      triggeredEventIds: Array.isArray(parsed.triggeredEventIds) ? parsed.triggeredEventIds : [],
      diplomaticPlays: Array.isArray(parsed.diplomaticPlays) ? parsed.diplomaticPlays : [],
      journalEntries: Array.isArray(parsed.journalEntries)
        ? parsed.journalEntries
        : createInitialJournalEntries(parsed.playerNationId),
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements
        : createInitialAchievements(parsed.playerNationId),
      graphicsQuality: curSettings.graphicsQuality || parsed.graphicsQuality || loadSavedGraphicsQuality(),
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    });
    soundFX.playDiplomaticFanfare();
    void tryLockLandscape();
    return true;
  }, []);

  const handleResumeSaved = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      if (!hydrateAndLoadSave(raw)) {
        localStorage.removeItem(SAVE_KEY);
        setHasSavedGame(false);
      }
    } catch {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch {
        // ignore
      }
      setHasSavedGame(false);
    }
  };

  const handleExportSave = useCallback((): boolean => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      const data = raw ?? JSON.stringify(gameRef.current);
      if (!data) return false;
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `crown-steam-1836-${gameRef.current.playerNationId}-w${gameRef.current.currentWeek}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleImportSave = useCallback((jsonText: string): boolean => {
    try {
      const ok = hydrateAndLoadSave(jsonText);
      if (!ok) return false;
      localStorage.setItem(SAVE_KEY, jsonText);
      setHasSavedGame(true);
      return true;
    } catch {
      return false;
    }
  }, [hydrateAndLoadSave]);

  const handleDeleteSaved = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore storage errors
    }
    setHasSavedGame(false);
  }, []);

  const tryLockLandscape = async () => {
    try {
      const ori = screen.orientation as unknown as { lock?: (o: string) => Promise<void> } | undefined;
      if (ori?.lock) {
        await ori.lock('landscape');
      }
    } catch {
      // Orientation lock requires fullscreen or supported mobile browser
    }
  };

  const handleStartNation = (nationId: string) => {
    const s = settingsRef.current;
    const fresh = buildFreshGameState(nationId, s.language);
    fresh.screen = 'playing';
    fresh.isPaused = true;
    fresh.speed = s.defaultSpeed;
    fresh.audioMuted = s.muted;
    fresh.graphicsQuality = s.graphicsQuality;
    setGame(fresh);
    setPanelOpen(false);
    setDioramaStateId(null);
    soundFX.volume = s.sfxVolume;
    soundFX.muted = s.muted;
    soundFX.playDiplomaticFanfare();
    void tryLockLandscape();
  };

  const handleChangeGraphics = useCallback((q: GraphicsQuality) => {
    soundFX.playClick();
    saveGraphicsQuality(q);
    handleUpdateSettings({ graphicsQuality: q });
  }, [handleUpdateSettings]);

  const handleCycleGraphics = useCallback(() => {
    soundFX.playClick();
    const idx = GRAPHICS_ORDER.indexOf(settingsRef.current.graphicsQuality);
    const next = GRAPHICS_ORDER[(idx + 1) % GRAPHICS_ORDER.length];
    saveGraphicsQuality(next);
    handleUpdateSettings({ graphicsQuality: next });
  }, [handleUpdateSettings]);

  const handleSelectTab = (tab: ActiveTab) => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
    const isWideTab = tab === 'politics' || tab === 'technology';
    const nextOpen = game.activeTab === tab ? !panelOpen : true;
    soundFX.playPanelToggle(nextOpen);
    setActiveBattlePlayId(null);
    setSelectedJournalEntry(null);
    setSelectedCharacter(null);
    setArmyDrawerOpen(false);
    setPanelOpen(nextOpen);
    if (nextOpen && (isMobile || isWideTab)) {
      setGame((prev) => ({ ...prev, activeTab: tab, selectedStateId: null }));
    } else {
      setGame((prev) => ({ ...prev, activeTab: tab }));
    }
  };

  const handleOpenTab = (tab: ActiveTab) => {
    soundFX.playTab();
    setActiveBattlePlayId(null);
    setSelectedJournalEntry(null);
    setSelectedCharacter(null);
    setArmyDrawerOpen(false);
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
    const isWideTab = tab === 'politics' || tab === 'technology';
    setGame((prev) => ({
      ...prev,
      activeTab: tab,
      selectedStateId: isMobile || isWideTab ? null : prev.selectedStateId,
    }));
    setPanelOpen(true);
  };

  const handleSelectNationCountry = useCallback((nationId: string) => {
    soundFX.playClick();
    setGame((prev) => {
      const capState = Object.values(prev.states).find((s) => s.ownerId === nationId && s.isCapital);
      const anyState = Object.values(prev.states).find((s) => s.ownerId === nationId);
      const targetState = capState || anyState;
      if (!targetState) return prev;
      if (typeof window !== 'undefined' && window.innerWidth < 1024) setPanelOpen(false);
      return { ...prev, selectedStateId: targetState.id };
    });
  }, []);

  const handleSelectState = useCallback((id: string | null) => {
    soundFX.playClick();
    if (id && typeof window !== 'undefined' && window.innerWidth < 1024) setPanelOpen(false);
    setGame((prev) => ({ ...prev, selectedStateId: id }));
  }, []);

  const handleSetMapMode = useCallback((mode: GameState['mapMode']) => {
    soundFX.playTab();
    setGame((prev) => ({ ...prev, mapMode: mode }));
  }, []);

  const handleToggleMapTheme = useCallback(() => {
    soundFX.playClick();
    setMapTheme((prev) => (prev === 'paper' ? 'terrain' : 'paper'));
  }, []);

  const handleQueueBuilding = useCallback((stateId: string, buildingTypeId: BuildingTypeId) => {
    const snap = gameRef.current;
    const pSnap = snap.nations[snap.playerNationId];
    const stSnap = snap.states[stateId];
    const bDef = BUILDINGS[buildingTypeId];
    if (!pSnap || !stSnap || !bDef || stSnap.ownerId !== pSnap.id) {
      soundFX.playError();
      return;
    }
    if (buildingTypeId === 'railway' && !pSnap.unlockedTechs.includes('railways')) {
      soundFX.playError();
      return;
    }
    if (bDef.requiresResourceCap) {
      const cap = getStateDepositCap(stSnap, bDef.requiresResourceCap);
      const curLv = stSnap.buildings.find((b) => b.typeId === buildingTypeId)?.level || 0;
      const queuedLv = pSnap.constructionQueue.filter(
        (c) => c.stateId === stateId && c.buildingTypeId === buildingTypeId
      ).length;
      if (cap <= 0 || curLv + queuedLv >= cap) {
        soundFX.playError();
        return;
      }
    }
    soundFX.playBuildingSound(buildingTypeId);
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      const st = prev.states[stateId];
      if (!p || !st || st.ownerId !== p.id) return prev;
      p.constructionQueue.push({
        id: `build_${Date.now()}_${Math.random()}`,
        stateId,
        buildingTypeId,
        progress: 0,
        totalCost: BUILDINGS[buildingTypeId].cost,
        isPrivate: false,
      });
      recalcAllEconomies(nations, prev.states);
      return { ...prev, nations };
    });
  }, []);

  const handleCancelConstruction = (itemId: string) => {
    soundFX.playClick();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      p.constructionQueue = p.constructionQueue.filter((item) => item.id !== itemId);
      recalcAllEconomies(nations, prev.states);
      return { ...prev, nations };
    });
  };

  const handleChangeMethod = (stateId: string, buildingTypeId: BuildingTypeId, methodIndex: number) => {
    soundFX.playSteamHiss();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const states = structuredClone(prev.states);
      const st = states[stateId];
      const b = st?.buildings.find((item) => item.typeId === buildingTypeId);
      if (!b) return prev;
      b.activeMethodIndex = methodIndex;
      recalcAllEconomies(nations, states);
      return { ...prev, nations, states };
    });
  };

  const handleToggleSubsidy = (stateId: string, buildingTypeId: BuildingTypeId) => {
    soundFX.playClick();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const states = structuredClone(prev.states);
      const st = states[stateId];
      const b = st?.buildings.find((item) => item.typeId === buildingTypeId);
      if (!b) return prev;
      b.subsidized = !b.subsidized;
      recalcAllEconomies(nations, states);
      return { ...prev, nations, states };
    });
  };

  const handleToggleIGGov = (igId: InterestGroupId) => {
    soundFX.playClick();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      const ig = p?.interestGroups.find((g) => g.id === igId);
      if (!ig || !p) return prev;
      ig.inGovernment = !ig.inGovernment;
      recalcAllEconomies(nations, prev.states);
      return { ...prev, nations };
    });
  };

  const handleEnactLaw = (lawId: LawId) => {
    soundFX.playLawPassed();
    setGame((prev) => startLawEnactment(prev, lawId));
  };

  const handleCancelEnactment = () => {
    soundFX.playClick();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      if (nations[prev.playerNationId]) {
        nations[prev.playerNationId].activeEnactment = null;
      }
      return { ...prev, nations };
    });
  };

  const handleCreateTradeRoute = (goodId: GoodId, partnerId: string, direction: 'import' | 'export') => {
    soundFX.playCoin();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      p.tradeRoutes.push({
        id: `tr_${Date.now()}_${Math.random()}`,
        goodId,
        partnerId,
        direction,
        level: 1,
        volume: 14,
        weeklyProfit: 120,
      });
      recalcAllEconomies(nations, prev.states);
      return { ...prev, nations };
    });
  };

  const handleRemoveTradeRoute = (routeId: string) => {
    soundFX.playClick();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      p.tradeRoutes = p.tradeRoutes.filter((r) => r.id !== routeId);
      recalcAllEconomies(nations, prev.states);
      return { ...prev, nations };
    });
  };

  const handleFiscalChange = (field: 'taxLevel' | 'govWagesLevel' | 'milWagesLevel', level: TaxLevel) => {
    soundFX.playTaxCoin();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      p[field] = level;
      recalcAllEconomies(nations, prev.states);
      return { ...prev, nations };
    });
  };

  const handleSelectTech = (techId: string) => {
    soundFX.playQuill();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      p.activeTechId = techId;
      p.techProgress = 0;
      return { ...prev, nations };
    });
  };

  const handleRelationDelta = (targetId: string, delta: number) => {
    soundFX.playClick();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const rel = nations[prev.playerNationId]?.relations[targetId];
      if (rel) {
        rel.score = Math.max(-100, Math.min(100, rel.score + delta));
      }
      return { ...prev, nations };
    });
  };

  const handleSignPact = (targetId: string, pact: 'trade_agreement' | 'defensive_pact' | 'alliance' | 'rivalry') => {
    soundFX.playTreatySeal();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const rel = nations[prev.playerNationId]?.relations[targetId];
      if (rel) {
        rel.pact = pact;
        rel.score = pact === 'rivalry' ? Math.max(-100, rel.score - 25) : Math.min(100, rel.score + 10);
      }
      return { ...prev, nations };
    });
  };

  const handleToggleRivalry = (targetId: string) => {
    soundFX.playGavel();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      const tgt = nations[targetId];
      const rel = p?.relations[targetId];
      if (!p || !tgt || !rel) return prev;
      const ending = rel.pact === 'rivalry';
      rel.pact = ending ? 'none' : 'rivalry';
      rel.score = ending ? Math.min(100, rel.score + 15) : Math.max(-100, rel.score - 30);
      const tgtName = prev.language === 'ar' ? tgt.nameAr.split('(')[0].trim() : tgt.nameEn;
      const notifications = [
        {
          id: `riv_${Date.now()}`,
          week: prev.currentWeek,
          dateLabel: formatGameDate(prev.currentWeek, prev.language),
          textAr: ending ? `تم إنهاء الخصومة مع ${tgtName}` : `تم إعلان خصومة رسمية ضد ${tgtName}`,
          textEn: ending ? `Ended rivalry with ${tgtName}` : `Declared formal rivalry against ${tgtName}`,
          type: 'diplomacy' as const,
        },
        ...prev.notifications,
      ].slice(0, 35);
      return { ...prev, nations, notifications };
    });
  };

  const handleTakeLoan = (amount: number) => {
    const cleanAmount = Math.round(amount);
    if (cleanAmount <= 0) return;
    soundFX.playTaxCoin();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      const currentLoan = Math.max(0, p.loanBalance || 0);
      const overdraft = p.treasury < 0 ? Math.abs(p.treasury) : 0;
      const remainingCredit = Math.max(0, p.maxDebt - (currentLoan + overdraft));
      const actualLoan = Math.min(cleanAmount, Math.floor(remainingCredit));
      if (actualLoan <= 0) return prev;
      p.loanBalance = currentLoan + actualLoan;
      p.treasury += actualLoan;
      recalcAllEconomies(nations, prev.states);
      const amtLabel = `£${formatNumber(actualLoan, true)}`;
      const notifications = [
        {
          id: `loan_${Date.now()}`,
          week: prev.currentWeek,
          dateLabel: formatGameDate(prev.currentWeek, prev.language, prev.currentDay ?? 0),
          textAr: `تم إصدار سندات دين والحصول على قرض بقيمة ${amtLabel}`,
          textEn: `Issued sovereign bonds for ${amtLabel}`,
          type: 'economy' as const,
        },
        ...prev.notifications,
      ].slice(0, 35);
      return { ...prev, nations, notifications };
    });
  };

  const handleRepayLoan = (amount: number | 'all') => {
    soundFX.playCoin();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      const currentLoan = Math.max(0, p.loanBalance || 0);
      const availableCash = Math.max(0, Math.floor(p.treasury));
      if (currentLoan <= 0 || availableCash <= 0) return prev;
      const requested = amount === 'all' ? currentLoan : Math.round(amount);
      const paid = Math.min(currentLoan, availableCash, Math.max(0, requested));
      if (paid <= 0) return prev;
      p.loanBalance = Math.max(0, currentLoan - paid);
      p.treasury -= paid;
      recalcAllEconomies(nations, prev.states);
      const amtLabel = `£${formatNumber(paid, true)}`;
      const notifications = [
        {
          id: `repay_${Date.now()}`,
          week: prev.currentWeek,
          dateLabel: formatGameDate(prev.currentWeek, prev.language, prev.currentDay ?? 0),
          textAr: `تم سداد ${amtLabel} من أصل الديون الوطنية`,
          textEn: `Repaid ${amtLabel} of sovereign debt`,
          type: 'economy' as const,
        },
        ...prev.notifications,
      ].slice(0, 35);
      return { ...prev, nations, notifications };
    });
  };

  const handleDeclareBankruptcy = () => {
    soundFX.playGavel();
    setGame((prev) => {
      const nations = structuredClone(prev.nations);
      const p = nations[prev.playerNationId];
      if (!p) return prev;
      p.loanBalance = 0;
      p.treasury = Math.max(0, p.treasury);
      p.prestige = Math.max(10, p.prestige - 60);
      recalcAllEconomies(nations, prev.states);
      const notifications = [
        {
          id: `bankrupt_${Date.now()}`,
          week: prev.currentWeek,
          dateLabel: formatGameDate(prev.currentWeek, prev.language, prev.currentDay ?? 0),
          textAr: 'تم إعلان إفلاس الخزانة وإعادة جدولة الديون (-60 هيبة)',
          textEn: 'Declared state bankruptcy & restructured debt (-60 Prestige)',
          type: 'economy' as const,
        },
        ...prev.notifications,
      ].slice(0, 35);
      return { ...prev, nations, notifications };
    });
  };

  const handleLaunchPlay = (
    targetId: string,
    wargoal: 'conquer_state' | 'open_market' | 'humiliate',
    stateId?: string
  ) => {
    soundFX.playBugleCall();
    window.setTimeout(() => soundFX.playArtilleryBoom(), 260);
    setGame((prev) => ({
      ...launchDiplomaticPlay(prev, targetId, wargoal, stateId),
      activeTab: 'diplomacy',
    }));
    setActiveBattlePlayId(null);
    setPanelOpen(true);
  };

  const handleOpenBattle = useCallback((playId: string) => {
    soundFX.playBugleCall();
    window.setTimeout(() => soundFX.playFireCrackle(), 220);
    setPanelOpen(false);
    setGame((prev) => {
      const existing = prev.diplomaticPlays.find((p) => p.id === playId);
      if (!existing) return prev;
      if (existing.phase !== 'war' || !existing.activeBattle) {
        return escalatePlayToWar(prev, playId);
      }
      return prev;
    });
    setActiveBattlePlayId(playId);
  }, []);

  const handleEscalateWar = useCallback((playId: string) => {
    soundFX.playWarHorn();
    window.setTimeout(() => soundFX.playArtilleryBoom(), 280);
    setGame((prev) => escalatePlayToWar(prev, playId));
    setPanelOpen(false);
    setActiveBattlePlayId(playId);
  }, []);

  const handleSetFrontOrder = useCallback((playId: string, order: FrontOrder) => {
    soundFX.playBattleOrder();
    setGame((prev) => setPlayFrontOrder(prev, playId, order));
  }, []);

  const handleReinforceBattle = useCallback((playId: string) => {
    soundFX.playMarchDrum();
    setGame((prev) => reinforcePlayBattle(prev, playId));
  }, []);

  const handleTriggerVolley = useCallback((playId: string) => {
    soundFX.playArtilleryBoom();
    window.setTimeout(() => soundFX.playVolleyFire(), 130);
    window.setTimeout(() => soundFX.playFireCrackle(), 280);
    setGame((prev) => triggerBattleVolley(prev, playId));
  }, []);

  const handleToggleDecree = useCallback((stateId: string, decreeId: DecreeId) => {
    soundFX.playDecreeStamp();
    setGame((prev) => toggleStateDecree(prev, stateId, decreeId));
  }, []);

  const handleAdjustInstitution = useCallback((instId: InstitutionId, delta: 1 | -1) => {
    soundFX.playDecreeStamp();
    setGame((prev) => adjustInstitutionLevel(prev, instId, delta));
  }, []);

  const handleToggleConsumptionTax = useCallback((goodId: GoodId) => {
    soundFX.playTaxCoin();
    setGame((prev) => toggleConsumptionTax(prev, goodId));
  }, []);

  const handleSetTariffStance = useCallback((stance: TariffStance) => {
    soundFX.playTaxCoin();
    setGame((prev) => setTariffStance(prev, stance));
  }, []);

  const handleSetIGStance = useCallback((igId: InterestGroupId, stance: 'bolster' | 'suppress') => {
    soundFX.playGavel();
    setGame((prev) => setInterestGroupStance(prev, igId, stance));
  }, []);

  const handleMobilizePlay = (playId: string) => {
    soundFX.playMarchDrum();
    setGame((prev) => {
      const plays = structuredClone(prev.diplomaticPlays);
      const dp = plays.find((p) => p.id === playId);
      if (dp) {
        if (dp.initiatorId === prev.playerNationId) dp.mobilizedInitiator = true;
        if (dp.targetId === prev.playerNationId) dp.mobilizedTarget = true;
      }
      return { ...prev, diplomaticPlays: plays };
    });
  };

  const handleCycleSpeed = () => {
    const speeds: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];
    setGame((prev) => {
      const idx = speeds.indexOf(prev.speed);
      const nextSpeed = speeds[(idx + 1) % speeds.length];
      soundFX.playSpeedChange(nextSpeed);
      return { ...prev, speed: nextSpeed, isPaused: false };
    });
  };

  if (game.screen === 'title') {
    return (
      <>
        <TitleScreen
          language={settings.language}
          nations={game.nations}
          states={game.states}
          hasSavedGame={hasSavedGame}
          savedGameSummary={savedGameSummary}
          graphicsQuality={settings.graphicsQuality}
          audioMuted={settings.muted}
          achievements={game.achievements}
          onChangeGraphics={handleChangeGraphics}
          onSelectLanguage={(lang) => handleUpdateSettings({ language: lang })}
          onToggleMute={() => handleUpdateSettings({ muted: !settingsRef.current.muted })}
          onOpenSettings={() => setSettingsOpen(true)}
          onStartNation={handleStartNation}
          onResumeSaved={handleResumeSaved}
          onDeleteSaved={handleDeleteSaved}
        />
        <SettingsModal
          open={settingsOpen}
          settings={settings}
          hasSavedGame={hasSavedGame}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={handleUpdateSettings}
          onResetDefaults={handleResetSettings}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          onDeleteSave={handleDeleteSaved}
          onReplayTutorial={handleReplayTutorial}
        />
        <OfflineIndicator language={settings.language} />
      </>
    );
  }

  const playerNation = game.nations[game.playerNationId];
  const playerStates = Object.values(game.states).filter((s) => s.ownerId === game.playerNationId);
  const rankPosition =
    Object.values(game.nations)
      .sort((a, b) => b.prestige - a.prestige)
      .findIndex((n) => n.id === game.playerNationId) + 1;
  const copy = t(game.language);
  const achievementsDone = game.achievements.filter((a) => a.completed).length;
  const achievementsTotal = game.achievements.length;

  return (
    <div
      dir={game.language === 'ar' ? 'rtl' : 'ltr'}
      className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#1A100B] text-[#F2EBDC]"
    >
      {/* Full-Viewport Victoria 3 Antique Parchment / Relief Terrain World Atlas */}
      <div className="vic-map-stage absolute inset-0 overflow-hidden">
      <VictoriaAtlasMap
        language={game.language}
        mapMode={game.mapMode}
        mapTheme={mapTheme}
        graphicsQuality={game.graphicsQuality}
        isPaused={game.isPaused}
        playerNationId={game.playerNationId}
        nations={game.nations}
        states={game.states}
        diplomaticPlays={game.diplomaticPlays}
        selectedStateId={game.selectedStateId}
        onSelectState={handleSelectState}
        onSelectNationCountry={handleSelectNationCountry}
        onSetMapMode={handleSetMapMode}
        onToggleMapTheme={handleToggleMapTheme}
        onQueueBuilding={handleQueueBuilding}
        onLaunchPlayFromState={(targetNationId, targetStateId) =>
          handleLaunchPlay(targetNationId, 'conquer_state', targetStateId)
        }
        onImproveRelations={(targetId) => handleRelationDelta(targetId, 15)}
        onOpenDiplomacy={() => handleOpenTab('diplomacy')}
        onEnterProvince3D={(stId) => {
          const st = game.states[stId];
          const id = stId.toLowerCase();
          if (['alexandria', 'home_counties', 'normandy_north', 'bordeaux', 'marseille', 'ireland', 'wales', 'venetia', 'crimea', 'thessaloniki', 'hejaz', 'massachusetts', 'california', 'new_york', 'kyushu', 'osaka', 'hokkaido', 'rumelia_istanbul', 'finland', 'east_prussia'].includes(id)) {
            soundFX.playCityAmbience('port');
          } else if (['lancashire', 'rhineland', 'silesia', 'pennsylvania', 'bohemia'].includes(id)) {
            soundFX.playCityAmbience('industry');
          } else if (['upper_egypt', 'lower_egypt', 'iraq', 'levant_syria', 'sudan_khartoum'].includes(id)) {
            soundFX.playCityAmbience('desert');
          } else if (['ingria_petersburg', 'moscow'].includes(id)) {
            soundFX.playCityAmbience('snow');
          } else if (['kanto_edo', 'kansai_kyoto'].includes(id)) {
            soundFX.playCityAmbience('sakura');
          } else if (st?.isCapital) {
            soundFX.playCityAmbience('capital');
          } else {
            soundFX.playCityGate();
          }
          setDioramaStateId(stId);
        }}
        onOpenBattle={handleOpenBattle}
        onToggleDecree={handleToggleDecree}
      />
      </div>

      {/* Floating Top Bar Overlay (Compact on Mobile, Single-Row on Landscape Phone, Dual-Cluster on Desktop lg+) */}
      <div className="vic-top-overlay vic-hud-scale pointer-events-none absolute top-2 start-2 end-2 lg:start-2.5 lg:end-2.5 flex items-start justify-between gap-2 lg:gap-4 z-30">
        <VictoriaMobileTopBar
          language={game.language}
          nation={playerNation}
          rankPosition={rankPosition}
          currentWeek={game.currentWeek}
          currentDay={game.currentDay ?? 0}
          isPaused={game.isPaused}
          speed={game.speed}
          audioMuted={game.audioMuted}
          savedToast={savedToast}
          graphicsQuality={game.graphicsQuality}
          achievementsDone={achievementsDone}
          achievementsTotal={achievementsTotal}
          onCycleGraphics={handleCycleGraphics}
          onOpenTab={handleOpenTab}
          onInspectRuler={() => {
            soundFX.playClick();
            const m = PLAYABLE_NATION_META[playerNation.id];
            setPanelOpen(false);
            setSelectedJournalEntry(null);
            setSelectedCharacter({
              nameAr: m?.rulerAr || playerNation.nameAr,
              nameEn: m?.rulerEn || playerNation.nameEn,
              roleAr: m?.rulerTitleAr || 'رأس الدولة',
              roleEn: m?.rulerTitleEn || 'Ruler',
              nationId: playerNation.id,
              igId: playerNation.interestGroups.find((g) => g.inGovernment)?.id,
              ideologyAr: 'تقليدي / وطني',
              ideologyEn: 'Traditionalist',
              popularity: 42,
              age: 48,
              traitsAr: ['ذو هيبة', 'سياسي محنك'],
              traitsEn: ['Charismatic', 'Experienced'],
              isCommander: false,
            });
          }}
          onTogglePause={() => {
            setGame((prev) => {
              soundFX.playPauseToggle(!prev.isPaused);
              return { ...prev, isPaused: !prev.isPaused };
            });
          }}
          onCycleSpeed={handleCycleSpeed}
          onSaveGame={handleSaveGame}
          onToggleMute={() => handleUpdateSettings({ muted: !settingsRef.current.muted })}
          onToggleLang={() => handleUpdateSettings({ language: nextLanguage(settingsRef.current.language) })}
          onOpenSettings={() => {
            soundFX.playClick();
            setSettingsOpen(true);
          }}
          onReturnTitle={() => {
            soundFX.playClick();
            setGame((prev) => ({ ...prev, screen: 'title', isPaused: true }));
          }}
        />

        <VictoriaTopLeftCluster
          language={game.language}
          nation={playerNation}
          rankPosition={rankPosition}
          diplomaticPlays={game.diplomaticPlays}
          achievementsDone={achievementsDone}
          achievementsTotal={achievementsTotal}
          onOpenTab={handleOpenTab}
          onInspectRuler={() => {
            soundFX.playClick();
            const m = PLAYABLE_NATION_META[playerNation.id];
            setPanelOpen(false);
            setSelectedJournalEntry(null);
            setSelectedCharacter({
              nameAr: m?.rulerAr || playerNation.nameAr,
              nameEn: m?.rulerEn || playerNation.nameEn,
              roleAr: m?.rulerTitleAr || 'رأس الدولة',
              roleEn: m?.rulerTitleEn || 'Ruler',
              nationId: playerNation.id,
              igId: playerNation.interestGroups.find((g) => g.inGovernment)?.id,
              ideologyAr: 'تقليدي / وطني',
              ideologyEn: 'Traditionalist',
              popularity: 42,
              age: 48,
              traitsAr: ['ذو هيبة', 'سياسي محنك'],
              traitsEn: ['Charismatic', 'Experienced'],
              isCommander: false,
            });
          }}
        />

        <VictoriaTopRightClock
          language={game.language}
          nation={playerNation}
          currentWeek={game.currentWeek}
          currentDay={game.currentDay ?? 0}
          isPaused={game.isPaused}
          speed={game.speed}
          audioMuted={game.audioMuted}
          savedToast={savedToast}
          graphicsQuality={game.graphicsQuality}
          onCycleGraphics={handleCycleGraphics}
          onTogglePause={() => {
            setGame((prev) => {
              soundFX.playPauseToggle(!prev.isPaused);
              return { ...prev, isPaused: !prev.isPaused };
            });
          }}
          onSetSpeed={(s) => {
            soundFX.playSpeedChange(s);
            setGame((prev) => ({ ...prev, speed: s, isPaused: false }));
          }}
          onSaveGame={handleSaveGame}
          onToggleMute={() => handleUpdateSettings({ muted: !settingsRef.current.muted })}
          onToggleLang={() => handleUpdateSettings({ language: nextLanguage(settingsRef.current.language) })}
          onOpenSettings={() => {
            soundFX.playClick();
            setSettingsOpen(true);
          }}
          onReturnTitle={() => {
            soundFX.playClick();
            setGame((prev) => ({ ...prev, screen: 'title', isPaused: true }));
          }}
          onOpenBuildings={() => handleOpenTab('buildings')}
          onCancelConstruction={handleCancelConstruction}
        />
      </div>

      {/* Floating Left Rail of Circular Medallions (Desktop lg+) */}
      <div className="vic-hud-scale pointer-events-none hidden lg:flex absolute top-[76px] start-2.5 bottom-16 items-center z-30">
        <VictoriaLeftRail
          language={game.language}
          activeTab={game.activeTab}
          panelOpen={panelOpen}
          onSelectTab={handleSelectTab}
        />
      </div>

      {/* Floating Ornate Slate-Blue Header Panel (Full-Sheet on Portrait, Side-Docked on Landscape Phone & Desktop) */}
      {panelOpen && (
        <section
          className={`vic-panel-sheet vic-hud-scale absolute inset-x-0 top-[86px] bottom-[60px] w-full rounded-none lg:inset-x-auto lg:top-[76px] lg:start-[64px] lg:bottom-[68px] lg:rounded-md vic-panel vic-brass-corners flex flex-col overflow-hidden z-30 transition-[width] duration-200 ${
            game.activeTab === 'politics' || game.activeTab === 'technology'
              ? 'vic-panel-sheet-wide lg:w-[min(46vw,840px)]'
              : 'lg:w-[35vw] lg:min-w-[340px] lg:max-w-[560px]'
          }`}
        >
          <div className="vic-header-ribbon px-4 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2 shrink-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#F5DC93] tracking-wide whitespace-normal break-normal">
              {game.activeTab === 'overview'
                ? game.language === 'ar'
                  ? playerNation.nameAr
                  : playerNation.nameEn
                : copy.tabs[game.activeTab]}
            </h2>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close panel"
              className="w-8 h-8 rounded-full border border-[#C5A25C]/75 bg-[#1B2628] hover:bg-[#2B3D40] flex items-center justify-center text-[#F5EBD4] shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="vic-panel-sheet-body flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4">
            {game.activeTab === 'overview' && (
              <CountryDossierPanel
                language={game.language}
                nation={playerNation}
                allNations={game.nations}
                rankPosition={rankPosition}
                journalEntries={game.journalEntries}
                achievements={game.achievements}
                notifications={game.notifications}
                onCancelConstruction={handleCancelConstruction}
                onInspectJournal={(je) => {
                  soundFX.playTab();
                  setPanelOpen(false);
                  setSelectedCharacter(null);
                  setSelectedJournalEntry(je);
                }}
                onInspectRuler={() => {
                  soundFX.playClick();
                  const m = PLAYABLE_NATION_META[playerNation.id];
                  setPanelOpen(false);
                  setSelectedJournalEntry(null);
                  setSelectedCharacter({
                    nameAr: m?.rulerAr || playerNation.nameAr,
                    nameEn: m?.rulerEn || playerNation.nameEn,
                    roleAr: 'رأس الدولة',
                    roleEn: 'Ruler',
                    nationId: playerNation.id,
                    igId: playerNation.interestGroups.find((g) => g.inGovernment)?.id,
                    ideologyAr: 'تقليدي / وطني',
                    ideologyEn: 'Traditionalist',
                    popularity: 42,
                    age: 48,
                    traitsAr: ['ذو هيبة', 'سياسي محنك'],
                    traitsEn: ['Charismatic', 'Experienced'],
                    isCommander: false,
                  });
                }}
              />
            )}
            {game.activeTab === 'politics' && (
              <PoliticsPanel
                language={game.language}
                nation={playerNation}
                states={playerStates}
                onToggleIGGov={handleToggleIGGov}
                onEnactLaw={handleEnactLaw}
                onCancelEnactment={handleCancelEnactment}
                onAdjustInstitution={handleAdjustInstitution}
                onSetIGStance={handleSetIGStance}
                onToggleDecree={handleToggleDecree}
                onSuppressMovement={(movId) => {
                  soundFX.playGavel();
                  setGame((prev) => suppressPoliticalMovement(prev, movId));
                }}
              />
            )}
            {game.activeTab === 'budget' && (
              <BudgetPanel
                language={game.language}
                nation={playerNation}
                states={Object.values(game.states)}
                onSetTaxLevel={(lv) => handleFiscalChange('taxLevel', lv)}
                onSetGovWages={(lv) => handleFiscalChange('govWagesLevel', lv)}
                onSetMilWages={(lv) => handleFiscalChange('milWagesLevel', lv)}
                onToggleConsumptionTax={handleToggleConsumptionTax}
                onTakeLoan={handleTakeLoan}
                onRepayLoan={handleRepayLoan}
                onDeclareBankruptcy={handleDeclareBankruptcy}
              />
            )}
            {game.activeTab === 'buildings' && (
              <BuildingsPanel
                language={game.language}
                nation={playerNation}
                states={playerStates}
                onQueueBuilding={handleQueueBuilding}
                onChangeMethod={handleChangeMethod}
                onToggleSubsidy={handleToggleSubsidy}
              />
            )}
            {game.activeTab === 'market' && (
              <EconomyMarketPanel
                language={game.language}
                nation={playerNation}
                allNations={game.nations}
                onCreateTradeRoute={handleCreateTradeRoute}
                onRemoveTradeRoute={handleRemoveTradeRoute}
                onSetTariffStance={handleSetTariffStance}
              />
            )}
            {game.activeTab === 'pops' && (
              <PopsPanel
                language={game.language}
                nation={playerNation}
                states={game.states}
              />
            )}
            {game.activeTab === 'technology' && (
              <TechnologyPanel
                language={game.language}
                nation={playerNation}
                onSelectTech={handleSelectTech}
                onQueueTech={(techId) => {
                  soundFX.playClick();
                  setGame((prev) => queueTech(prev, techId));
                }}
                onRemoveQueuedTech={(techId) => {
                  soundFX.playClick();
                  setGame((prev) => removeQueuedTech(prev, techId));
                }}
              />
            )}
            {game.activeTab === 'diplomacy' && (
              <DiplomacyMilitaryPanel
                language={game.language}
                playerNation={playerNation}
                allNations={game.nations}
                states={game.states}
                diplomaticPlays={game.diplomaticPlays}
                currentWeek={game.currentWeek}
                onImproveRelations={(id) => handleRelationDelta(id, 15)}
                onDamageRelations={(id) => handleRelationDelta(id, -20)}
                onSignPact={handleSignPact}
                onLaunchPlay={handleLaunchPlay}
                onMobilizePlay={handleMobilizePlay}
                onOpenBattle={handleOpenBattle}
                onEscalateWar={handleEscalateWar}
                onSetFrontOrder={handleSetFrontOrder}
                onSwayPlay={(id) => {
                  soundFX.playTreatySeal();
                  setGame((prev) => swayDiplomaticPlay(prev, id));
                }}
                onBackDown={(id) => {
                  soundFX.playGavel();
                  setGame((prev) => backDownPlay(prev, id));
                }}
                onProposePeace={(id, mode) => {
                  soundFX.playTreatySeal();
                  setGame((prev) => proposePeace(prev, id, mode));
                }}
                onCapitulate={(id) => {
                  soundFX.playGavel();
                  setGame((prev) => capitulateWar(prev, id));
                }}
                onSetRivalry={(targetId) => {
                  soundFX.playGavel();
                  setGame((prev) => setRivalry(prev, targetId));
                }}
                onToggleEmbargo={(targetId) => {
                  soundFX.playClick();
                  setGame((prev) => toggleEmbargo(prev, targetId));
                }}
                onDeclareIndependence={() => {
                  soundFX.playWarHorn();
                  setGame((prev) => declareIndependence(prev));
                }}
                onAddSecondaryDemand={(playId, wargoal, stateId) => {
                  soundFX.playClick();
                  setGame((prev) => addSecondaryDemand(prev, playId, wargoal, stateId));
                }}
                onSupportPlaySide={(playId, side, supporterId) => {
                  soundFX.playTreatySeal();
                  setGame((prev) => supportPlaySide(prev, playId, side, supporterId));
                }}
                onOpenTreatyDraft={(id) => {
                  soundFX.playQuill();
                  setInspectNationId(null);
                  setDraftTreatyTargetId(id);
                }}
                onInspectCountry={(id) => {
                  soundFX.playTab();
                  setPanelOpen(false);
                  setObjectivesOpen(false);
                  setInspectNationId(id);
                }}
                onOpenStrategicObjectives={() => {
                  soundFX.playClick();
                  setPanelOpen(false);
                  setInspectNationId(null);
                  setObjectivesOpen(true);
                }}
                activeObjectiveStateId={activeObjectiveStateId}
              />
            )}
          </div>
        </section>
      )}

      {/* Floating Right-Side Outliner & Bottom-Right News Chronicle */}
      <div className="vic-hud-scale pointer-events-none absolute top-[106px] end-2.5 bottom-3 flex flex-col justify-between items-end z-20">
        <VictoriaRightOutliner
          language={game.language}
          nation={playerNation}
          allNations={game.nations}
          journalEntries={game.journalEntries}
          notifications={game.notifications}
          onOpenTab={handleOpenTab}
          onInspectJournal={(je) => {
            soundFX.playTab();
            setPanelOpen(false);
            setSelectedCharacter(null);
            setSelectedJournalEntry(je);
          }}
          onOpenArmyDrawer={() => {
            soundFX.playMarchDrum();
            setPanelOpen(false);
            setSelectedCharacter(null);
            setSelectedJournalEntry(null);
            setInspectNationId(null);
            setArmyDrawerOpen(true);
          }}
          onInspectCountry={(id) => {
            soundFX.playTab();
            setPanelOpen(false);
            setArmyDrawerOpen(false);
            setObjectivesOpen(false);
            setInspectNationId(id);
          }}
          onInspectCommander={() => {
            soundFX.playClick();
            const af = playerNation.interestGroups.find((g) => g.id === 'armed_forces');
            setPanelOpen(false);
            setArmyDrawerOpen(false);
            setSelectedJournalEntry(null);
            setSelectedCharacter({
              nameAr: af?.leaderAr || 'قائد الجيش الإمبراطوري',
              nameEn: af?.leaderEn || 'Imperial General',
              roleAr: 'قائد لواء',
              roleEn: 'Brigadier General',
              nationId: playerNation.id,
              igId: 'armed_forces',
              ideologyAr: 'عسكري إصلاحي',
              ideologyEn: 'Liberal / Reformist',
              popularity: 34,
              age: 41,
              traitsAr: ['استراتيجي', 'انضباط صارم'],
              traitsEn: ['Charismatic', 'Offensive Planner'],
              isCommander: true,
              battalions: playerNation.battalions,
            });
          }}
        />
      </div>

      {/* Floating Bottom-Center Iconic 5-Lens Medallion Bar */}
      <VictoriaBottomLensBar
        language={game.language}
        activeTab={game.activeTab}
        panelOpen={panelOpen}
        onSelectLens={handleSelectTab}
        onOpenArmyDrawer={() => {
          soundFX.playMarchDrum();
          setPanelOpen(false);
          setSelectedCharacter(null);
          setSelectedJournalEntry(null);
          setInspectNationId(null);
          setObjectivesOpen(false);
          setArmyDrawerOpen(true);
        }}
      />

      {/* Event / Victory Modal */}
      <EventModal
        language={game.language}
        event={game.activeEvent}
        gameOver={game.gameOver}
        playerNation={playerNation}
        onChoose={(evId, chId) => {
          soundFX.playGavel();
          setGame((prev) => resolveEventChoice(prev, evId, chId));
        }}
        onRestart={() => {
          const s = settingsRef.current;
          const fresh = buildFreshGameState(game.playerNationId, s.language);
          fresh.speed = s.defaultSpeed;
          fresh.audioMuted = s.muted;
          fresh.graphicsQuality = s.graphicsQuality;
          setGame(fresh);
        }}
      />

      {/* Victoria 3 Tech Unlocked Popup Modal */}
      {game.newlyUnlockedTech && !game.activeEvent && (
        <TechUnlockedModal
          language={game.language}
          techId={game.newlyUnlockedTech.techId}
          nation={playerNation}
          onClose={() => {
            soundFX.playClick();
            setGame((prev) => ({ ...prev, newlyUnlockedTech: null }));
          }}
          onOpenTechTree={() => handleOpenTab('technology')}
        />
      )}

      {/* Victoria 3 Journal Entry Left Drawer */}
      {selectedJournalEntry && (
        <JournalEntryDrawer
          language={game.language}
          entry={game.journalEntries.find((j) => j.id === selectedJournalEntry.id) || selectedJournalEntry}
          nation={playerNation}
          onClose={() => {
            soundFX.playClick();
            setSelectedJournalEntry(null);
          }}
          onOpenOverview={() => handleOpenTab('overview')}
        />
      )}

      {/* Victoria 3 Character / General Inspector Drawer */}
      {selectedCharacter && (
        <CharacterInspectorDrawer
          language={game.language}
          character={selectedCharacter}
          nation={playerNation}
          onClose={() => {
            soundFX.playClick();
            setSelectedCharacter(null);
          }}
        />
      )}

      {/* Victoria 3 Foreign Country Diplomacy Sheet (Image 4) */}
      {inspectNationId && game.nations[inspectNationId] && (
        <ForeignCountryDossierModal
          language={game.language}
          playerNation={playerNation}
          targetNation={game.nations[inspectNationId]}
          allNations={game.nations}
          diplomaticPlays={game.diplomaticPlays}
          onClose={() => {
            soundFX.playClick();
            setInspectNationId(null);
          }}
          onImproveRelations={(id) => handleRelationDelta(id, 15)}
          onDamageRelations={(id) => handleRelationDelta(id, -20)}
          onToggleRivalry={handleToggleRivalry}
          onOpenTreatyDraft={(id) => {
            soundFX.playQuill();
            setDraftTreatyTargetId(id);
          }}
          onLaunchWarPlay={(id) => {
            const firstSt = Object.values(game.states).find((s) => s.ownerId === id);
            handleLaunchPlay(id, 'conquer_state', firstSt?.id);
          }}
        />
      )}

      {/* Victoria 3 3-Column Treaty Drafting Screen (Image 1) */}
      {draftTreatyTargetId && game.nations[draftTreatyTargetId] && (
        <TreatyDraftModal
          language={game.language}
          playerNation={playerNation}
          targetNation={game.nations[draftTreatyTargetId]}
          onClose={() => {
            soundFX.playClick();
            setDraftTreatyTargetId(null);
          }}
          onSubmitTreaty={(targetId, payload) => {
            soundFX.playWaxSeal();
            setGame((prev) => {
              const nations = structuredClone(prev.nations);
              const p = nations[prev.playerNationId];
              const tgt = nations[targetId];
              if (!p || !tgt) return prev;
              p.treasury += payload.moneyDelta;
              tgt.treasury -= payload.moneyDelta;
              const rel = p.relations[targetId];
              if (rel) {
                rel.score = Math.min(100, rel.score + payload.relationBonus);
                if (payload.pact) rel.pact = payload.pact;
              }
              recalcAllEconomies(nations, prev.states);
              const notifications = [
                {
                  id: `treaty_${Date.now()}`,
                  week: prev.currentWeek,
                  dateLabel: formatGameDate(prev.currentWeek, prev.language),
                  textAr: `تم توقيع ${payload.titleAr}`,
                  textEn: `Signed ${payload.titleEn}`,
                  type: 'diplomacy' as const,
                },
                ...prev.notifications,
              ].slice(0, 35);
              return { ...prev, nations, notifications };
            });
          }}
        />
      )}

      {/* Victoria 3 Designate Strategic Objectives Drawer (Image 3) */}
      {objectivesOpen && (
        <StrategicObjectivesDrawer
          language={game.language}
          playerNation={playerNation}
          states={game.states}
          allNations={game.nations}
          activeObjectiveStateId={activeObjectiveStateId}
          onSelectObjective={(stId) => {
            soundFX.playBattleOrder();
            setActiveObjectiveStateId(stId);
          }}
          onClose={() => {
            soundFX.playClick();
            setObjectivesOpen(false);
          }}
        />
      )}

      {/* Victoria 3 Army Formation Drawer (1st [Nation] Army) */}
      {armyDrawerOpen && (
        <ArmyFormationDrawer
          language={game.language}
          nation={playerNation}
          states={playerStates}
          onClose={() => {
            soundFX.playClick();
            setArmyDrawerOpen(false);
          }}
          onToggleMobilization={(optId) => {
            soundFX.playClick();
            setGame((prev) => toggleMobilizationOption(prev, optId));
          }}
          onRecruitUnit={(kind) => {
            soundFX.playCoin();
            setGame((prev) => recruitUnit(prev, kind));
          }}
          onRecruitCommander={(role) => {
            soundFX.playTreatySeal();
            setGame((prev) => recruitCommander(prev, role));
          }}
          onInspectCommander={() => {
            soundFX.playClick();
            const af = playerNation.interestGroups.find((g) => g.id === 'armed_forces');
            setArmyDrawerOpen(false);
            setSelectedCharacter({
              nameAr: af?.leaderAr || 'قائد الجيش الإمبراطوري',
              nameEn: af?.leaderEn || 'Imperial General',
              roleAr: 'قائد لواء',
              roleEn: 'Brigadier General',
              nationId: playerNation.id,
              igId: 'armed_forces',
              ideologyAr: 'عسكري إصلاحي',
              ideologyEn: 'Liberal / Reformist',
              popularity: 34,
              age: 41,
              traitsAr: ['استراتيجي', 'انضباط صارم'],
              traitsEn: ['Charismatic', 'Offensive Planner'],
              isCommander: true,
              battalions: playerNation.battalions,
            });
          }}
          onOpenObjectives={() => {
            soundFX.playClick();
            setArmyDrawerOpen(false);
            setObjectivesOpen(true);
          }}
        />
      )}

      {/* Victoria 3 Active Battle Side Panel (Live frontline & stripes visible beside it!) */}
      {(() => {
        const battlePlay = activeBattlePlayId
          ? game.diplomaticPlays.find((p) => p.id === activeBattlePlayId)
          : undefined;
        if (!battlePlay || !battlePlay.activeBattle) return null;
        return (
          <BattleViewModal
            language={game.language}
            currentWeek={game.currentWeek}
            currentDay={game.currentDay ?? 0}
            playerNationId={game.playerNationId}
            play={battlePlay}
            battle={battlePlay.activeBattle}
            nations={game.nations}
            onSetOrder={handleSetFrontOrder}
            onReinforce={handleReinforceBattle}
            onTriggerVolley={handleTriggerVolley}
            onClose={() => {
              soundFX.playClick();
              setActiveBattlePlayId(null);
            }}
          />
        );
      })()}

      {/* Full-Viewport 3D Isometric Close-Up City & Province Diorama */}
      {dioramaStateId && game.states[dioramaStateId] && game.nations[game.states[dioramaStateId].ownerId] && (
        <ProvinceDioramaView
          language={game.language}
          state={game.states[dioramaStateId]}
          nation={game.nations[game.states[dioramaStateId].ownerId]}
          isPlayerOwned={game.states[dioramaStateId].ownerId === game.playerNationId}
          graphicsQuality={game.graphicsQuality}
          onChangeGraphics={handleChangeGraphics}
          onQueueBuilding={handleQueueBuilding}
          onClose={() => {
            soundFX.playCityGate();
            setDioramaStateId(null);
          }}
        />
      )}

      {/* Non-blocking Mobile-Only Rotate Banner (hidden on desktop and respects Tutorial Hints setting) */}
      {settings.showTutorial && !dismissRotateHint && (
        <div className="vic-portrait-hint pointer-events-none fixed bottom-[calc(max(4px,var(--sa-bottom))+62px)] inset-x-2 z-20 justify-center">
          <div className="pointer-events-auto vic-brass-bar rounded-md px-3 py-2 flex items-center gap-2.5 shadow-xl max-w-[360px] w-full">
            <RotateCw className="w-4 h-4 text-[#FFE69D] shrink-0 vic-rotate-icon-anim" />
            <span className="text-[11px] font-semibold text-[#F5EBD4] flex-1 leading-tight">
              {pickText(game.language, {
                en: 'Rotate device for a wider landscape view.',
                ar: 'أدر هاتفك للعرض للحصول على رؤية أوسع.',
                es: 'Gira el dispositivo a horizontal.',
                zh: '建议横屏以获得更宽视野。',
              })}
            </span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await document.documentElement.requestFullscreen?.();
                } catch {
                  // ignore if blocked inside iframe
                }
                await tryLockLandscape();
                setDismissRotateHint(true);
              }}
              className="vic-btn-gold px-2.5 py-1.5 min-h-[30px] rounded text-[10.5px] font-bold shrink-0"
            >
              {pickText(game.language, { en: 'Rotate', ar: 'تدوير', es: 'Girar', zh: '横屏' })}
            </button>
            <button
              type="button"
              onClick={() => setDismissRotateHint(true)}
              aria-label="Dismiss rotate hint"
              className="w-7 h-7 rounded-full border border-[#C5A25C]/55 bg-[#1B2628] flex items-center justify-center text-[#F5EBD4] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <TutorialOverlay
        visible={
          game.screen === 'playing' &&
          settings.showTutorial &&
          !tutorialDone &&
          !settingsOpen &&
          !game.activeEvent &&
          !dioramaStateId &&
          !activeBattlePlayId
        }
        language={game.language}
        activeTab={game.activeTab}
        panelOpen={panelOpen}
        onOpenTab={handleOpenTab}
        onStartTime={() => setGame((prev) => ({ ...prev, isPaused: false }))}
        onComplete={handleCompleteTutorial}
        onSkip={handleCompleteTutorial}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        hasSavedGame={hasSavedGame}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onResetDefaults={handleResetSettings}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onDeleteSave={handleDeleteSaved}
        onReplayTutorial={handleReplayTutorial}
      />

      <OfflineIndicator language={game.language} />
    </div>
  );
}
