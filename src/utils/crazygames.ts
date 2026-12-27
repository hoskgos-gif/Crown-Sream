/**
 * Isolated CrazyGames SDK v3 integration layer.
 * - Safe no-op whenever the SDK is absent (local dev, itch.io zip, offline PWA).
 * - Syncs platform mute state without altering player's saved preferences.
 * - Never throws or blocks game startup.
 */

interface CrazyGamesGameAPI {
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  happytime?: () => void;
  loadingStart?: () => void;
  loadingStop?: () => void;
  settings?: {
    muteAudio?: boolean;
  };
  addSettingsChangeListener?: (listener: (settings: { muteAudio?: boolean }) => void) => void;
}

interface CrazyGamesSDKv3 {
  init?: () => Promise<void> | void;
  game?: CrazyGamesGameAPI;
}

function getRawSDK(): CrazyGamesSDKv3 | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { CrazyGames?: { SDK?: CrazyGamesSDKv3 } };
  return w.CrazyGames?.SDK ?? null;
}

class CrazyGamesBridge {
  private initialized = false;
  private isPlaying = false;
  private muteListeners = new Set<(muted: boolean) => void>();

  isAvailable(): boolean {
    return Boolean(getRawSDK()?.game);
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    const sdk = getRawSDK();
    if (!sdk) return;
    try {
      await sdk.init?.();
      const gameApi = sdk.game;
      if (gameApi?.settings && typeof gameApi.settings.muteAudio === 'boolean') {
        this.notifyMute(gameApi.settings.muteAudio);
      }
      gameApi?.addSettingsChangeListener?.((s) => {
        if (typeof s?.muteAudio === 'boolean') {
          this.notifyMute(s.muteAudio);
        }
      });
    } catch {
      // SDK not ready or running outside CrazyGames — continue gracefully
    }
  }

  private notifyMute(muted: boolean) {
    this.muteListeners.forEach((fn) => {
      try {
        fn(muted);
      } catch {
        // ignore listener error
      }
    });
  }

  onPlatformMuteChange(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    const sdk = getRawSDK();
    if (typeof sdk?.game?.settings?.muteAudio === 'boolean') {
      listener(sdk.game.settings.muteAudio);
    }
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  loadingStart(): void {
    try {
      getRawSDK()?.game?.loadingStart?.();
    } catch {
      // safe no-op
    }
  }

  loadingStop(): void {
    try {
      getRawSDK()?.game?.loadingStop?.();
    } catch {
      // safe no-op
    }
  }

  gameplayStart(): void {
    if (this.isPlaying) return;
    this.isPlaying = true;
    try {
      getRawSDK()?.game?.gameplayStart?.();
    } catch {
      // safe no-op
    }
  }

  gameplayStop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    try {
      getRawSDK()?.game?.gameplayStop?.();
    } catch {
      // safe no-op
    }
  }

  happytime(): void {
    try {
      getRawSDK()?.game?.happytime?.();
    } catch {
      // safe no-op
    }
  }
}

export const crazyGames = new CrazyGamesBridge();
