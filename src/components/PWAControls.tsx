import React, { useState } from 'react';
import { Download, Wifi, WifiOff, Share, X, Check, Copy, Smartphone, ExternalLink } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import { Language } from '../types/game';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
  variant?: 'default' | 'mini';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  compact = false,
  variant = 'default',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const isInIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  if (isInstalled && !isInIframe) {
    return null;
  }

  const labelAr = compact ? 'تثبيت' : 'تثبيت اللعبة كتطبيق';
  const labelEn = compact ? 'Install' : 'Install App';

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const buttonClasses =
    variant === 'mini'
      ? 'h-6 px-1.5 rounded bg-[#2B2012] border border-[#E5C785]/70 flex items-center gap-1 text-[9.5px] font-bold text-[#FFE69D] hover:bg-[#3A2B18] whitespace-nowrap'
      : compact
        ? 'vic-brass-bar px-2 py-1 rounded text-[10px] font-bold text-[#FFE69D] border border-[#E5C785]/70 flex items-center gap-1 hover:border-[#FFF0B8] whitespace-nowrap'
        : 'vic-btn-gold px-3 py-1.5 sm:px-3.5 sm:py-2 rounded text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shadow-md transition-transform hover:scale-[1.02]';

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title={language === 'ar' ? 'تثبيت اللعبة كتطبيق يعمل بدون إنترنت' : 'Install game as an offline app'}
        className={buttonClasses}
      >
        <Download className={variant === 'mini' ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        <span>{language === 'ar' ? labelAr : labelEn}</span>
      </button>

      {showGuide && (
        <div
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="vic-panel max-w-md w-full rounded-md overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vic-header-ribbon px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone className="w-4 h-4 text-[#F5DC93] shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-[#F5DC93] whitespace-normal break-normal">
                  {language === 'ar' ? 'تثبيت «التاج والبخار 1836» كتطبيق' : 'Install Crown & Steam as an App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="w-7 h-7 rounded-full border border-[#C5A25C]/60 bg-[#1B2628] flex items-center justify-center text-[#F5EBD4] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 text-xs sm:text-sm text-[#DED6C4] leading-relaxed">
              {isInIframe && (
                <div className="rounded bg-amber-950/60 border border-amber-400/50 p-2.5 text-[11px] sm:text-xs text-amber-100 flex items-start gap-2">
                  <ExternalLink className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    {language === 'ar'
                      ? 'لإظهار نافذة التثبيت التلقائية، افتح رابط اللعبة في تبويب متصفح مستقل (Chrome أو Safari) ثم اضغط تثبيت.'
                      : 'To trigger native installation, open the game link directly in a standalone Chrome or Safari tab.'}
                  </span>
                </div>
              )}

              {isIOS ? (
                <div className="space-y-2.5">
                  <div className="font-bold text-[#F5DC93]">
                    {language === 'ar' ? 'طريقة التثبيت على iPhone / iPad:' : 'How to install on iPhone / iPad:'}
                  </div>
                  <p className="flex items-center gap-2">
                    <Share className="w-4 h-4 text-[#E5C785] shrink-0" />
                    <span>
                      {language === 'ar'
                        ? '1. اضغط على زر المشاركة (Share) أسفل متصفح Safari.'
                        : '1. Tap the Share button in Safari.'}
                    </span>
                  </p>
                  <p>
                    {language === 'ar'
                      ? '2. مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                      : '2. Scroll down and select "Add to Home Screen".'}
                  </p>
                  <p>
                    {language === 'ar'
                      ? '3. اضغط «إضافة» (Add) وستظهر أيقونة اللعبة على شاشتك.'
                      : '3. Tap "Add" to place the game icon on your home screen.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="font-bold text-[#F5DC93]">
                    {language === 'ar' ? 'طريقة التثبيت على Android / الكمبيوتر:' : 'How to install on Android / Desktop:'}
                  </div>
                  <p>
                    {language === 'ar'
                      ? '1. افتح اللعبة في متصفح Chrome أو Edge.'
                      : '1. Open the game in Chrome or Edge.'}
                  </p>
                  <p>
                    {language === 'ar'
                      ? '2. اضغط على قائمة النقاط الثلاث (⋮) أعلى المتصفح.'
                      : '2. Tap the three-dot menu (⋮) in your browser.'}
                  </p>
                  <p>
                    {language === 'ar'
                      ? '3. اختر «تثبيت التطبيق» (Install app) أو «إضافة إلى الشاشة الرئيسية».'
                      : '3. Choose "Install app" or "Add to Home Screen".'}
                  </p>
                </div>
              )}

              <div className="text-[11px] text-[#B8B09C] border-t border-white/10 pt-2.5">
                {language === 'ar'
                  ? 'بعد التثبيت ستعمل اللعبة بملء الشاشة وبدون إنترنت مع حفظ تلقائي لتقدمك.'
                  : 'Once installed, the game launches fullscreen and works completely offline with auto-saving.'}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="vic-brass-bar flex-1 py-2 px-3 rounded text-xs font-bold text-[#F5DC93] flex items-center justify-center gap-1.5 hover:border-[#FFE69D]"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copied
                      ? language === 'ar'
                        ? 'تم نسخ الرابط!'
                        : 'Link Copied!'
                      : language === 'ar'
                        ? 'نسخ رابط اللعبة'
                        : 'Copy Game Link'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="vic-btn-gold flex-1 py-2 px-3 rounded font-bold text-xs"
                >
                  {language === 'ar' ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface OfflineIndicatorProps {
  language: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language }) => {
  const isOnline = useOnlineStatus();
  const [showBackOnline, setShowBackOnline] = useState(false);
  const prevOnlineRef = React.useRef(isOnline);

  React.useEffect(() => {
    if (!prevOnlineRef.current && isOnline) {
      setShowBackOnline(true);
      const timer = window.setTimeout(() => setShowBackOnline(false), 2600);
      prevOnlineRef.current = isOnline;
      return () => window.clearTimeout(timer);
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline]);

  if (isOnline && !showBackOnline) {
    return null;
  }

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed bottom-16 lg:bottom-3 start-3 z-50 vic-brass-bar px-3 py-1.5 rounded-full flex items-center gap-2 text-[11px] font-bold text-[#F5DC93] shadow-lg pointer-events-none"
    >
      {isOnline ? (
        <>
          <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{language === 'ar' ? 'متصل بالإنترنت — كل الصور محدثة' : 'Back Online — Ready & synced'}</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{language === 'ar' ? 'وضع بدون إنترنت — يتم اللعب محليًا' : 'Offline Mode — Playing locally'}</span>
        </>
      )}
    </div>
  );
};
