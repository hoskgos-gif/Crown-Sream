/**
 * Pre-warms all core game artwork into Cache Storage & browser image cache
 * during idle time so images display instantly in BOTH online and offline play.
 */
export const GAME_ARTWORK_URLS = [
  './src/assets/images/victorian_title_backdrop_1797290476436.jpg',
  './src/assets/images/event_parliament_debate_1797290477004.jpg',
  './src/assets/images/event_industrial_revolution_1797290477826.jpg',
  './src/assets/images/event_diplomatic_congress_1797290479758.jpg',
  './src/assets/images/ruler_william_iv_1797937314460.jpg',
  './src/assets/images/ruler_louis_philippe_1797937314736.jpg',
  './src/assets/images/ruler_friedrich_wilhelm_iii_1797937317946.jpg',
  './src/assets/images/ruler_ferdinand_i_1797937318002.jpg',
  './src/assets/images/ruler_nicholas_i_1797937315882.jpg',
  './src/assets/images/ruler_mahmud_ii_1797937339082.jpg',
  './src/assets/images/ruler_muhammad_ali_1797937338348.jpg',
  './src/assets/images/ruler_andrew_jackson_1797937339428.jpg',
  './src/assets/images/ruler_tokugawa_ienari_1797937340156.jpg',
] as const;

const ARTWORK_CACHE_NAME = 'game-artwork-cache-v2';

export function warmOfflineArtwork(): void {
  if (typeof window === 'undefined') return;

  const run = () => {
    // 1. Warm Cache Storage directly if available
    if ('caches' in window && typeof navigator !== 'undefined' && navigator.onLine) {
      caches
        .open(ARTWORK_CACHE_NAME)
        .then(async (cache) => {
          for (const url of GAME_ARTWORK_URLS) {
            try {
              const existing = await cache.match(url);
              if (!existing) {
                const res = await fetch(url, { cache: 'force-cache' });
                if (res.ok) await cache.put(url, res);
              }
            } catch {
              // ignore individual offline/network errors
            }
          }
        })
        .catch(() => {
          // ignore storage quota or iframe restrictions
        });
    }

    // 2. Warm browser decoded image cache lazily (low priority)
    GAME_ARTWORK_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    });
  };

  const w = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(run, { timeout: 3000 });
  } else {
    window.setTimeout(run, 1200);
  }
}
