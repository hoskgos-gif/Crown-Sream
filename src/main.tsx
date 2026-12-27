import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

import { warmOfflineArtwork } from './utils/offlineAssets';

if ('serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (registration && navigator.onLine) {
          void registration.update().catch(() => {});
        }
      },
      onRegisterError() {
        // Silently ignore inside restricted iframes or offline cold loads
      },
    });
  } catch {
    // ignore
  }
}

warmOfflineArtwork();

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || String(error) };
  }

  componentDidCatch(error: Error) {
    console.error('Crown & Steam runtime error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen w-full flex items-center justify-center bg-[#1A100B] text-[#F2EBDC] p-6"
        >
          <div className="max-w-md w-full vic-panel rounded-md p-6 space-y-4 text-center">
            <h1 className="font-display text-xl font-bold text-[#F5DC93]">حدث خطأ أثناء تشغيل اللعبة</h1>
            <p className="text-xs text-[#CFC6B2] break-normal">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('crown_steam_1836_save_v1');
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="vic-btn-gold px-5 py-2.5 rounded text-sm font-bold"
            >
              إعادة تشغيل اللعبة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
