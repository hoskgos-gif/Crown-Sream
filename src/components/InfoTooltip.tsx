import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Info } from 'lucide-react';

export interface TooltipLine {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'accent';
  /** Optional nested breakdown tooltip card shown when hovering or focusing this row */
  detail?: {
    title?: string;
    text: string;
    lines?: Array<{ label: string; value: string; tone?: 'neutral' | 'positive' | 'negative' | 'accent' }>;
  };
}

interface InfoTooltipProps {
  title?: string;
  text: string;
  lines?: TooltipLine[];
  className?: string;
  iconOnly?: boolean;
  children?: React.ReactNode;
}

/**
 * Portal-rendered Victorian antique walnut & brass tooltip with support for
 * nested breakdown sub-cards. Clamps cleanly inside the viewport on both
 * desktop hover and mobile tap without clipping surrounding UI.
 */
export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  title,
  text,
  lines,
  className = '',
  iconOnly = false,
  children,
}) => {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [nestedIdx, setNestedIdx] = useState<number | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 280,
  });
  const triggerRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const hasNested = Boolean(lines && lines.some((l) => Boolean(l.detail)));

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    if (pinned) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setNestedIdx(null);
    }, 120);
  };

  const updatePos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(296, window.innerWidth - 16);
    const estH = 100 + (lines ? lines.length * 22 : 0);
    const spaceBelow = window.innerHeight - rect.bottom;
    const placedAbove = spaceBelow < estH + 14 && rect.top > estH;
    const top = placedAbove
      ? Math.max(8, rect.top - estH - 6)
      : Math.min(window.innerHeight - estH - 8, rect.bottom + 6);
    let left = rect.left + rect.width / 2 - width / 2;
    left = Math.max(8, Math.min(window.innerWidth - width - 8, left));
    setCoords({ top: Math.max(8, top), left, width });
  };

  useEffect(() => {
    if (!open) return;
    updatePos();
    const onScrollOrResize = () => {
      setOpen(false);
      setPinned(false);
      setNestedIdx(null);
    };
    const onDocDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || cardRef.current?.contains(target)) return;
      setOpen(false);
      setPinned(false);
      setNestedIdx(null);
    };
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('mousedown', onDocDown);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('mousedown', onDocDown);
      clearCloseTimer();
    };
  }, [open]);

  const tooltipsDisabled = () =>
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-hide-tooltips') === 'true';

  const show = () => {
    if (tooltipsDisabled()) return;
    clearCloseTimer();
    updatePos();
    setOpen(true);
  };

  const toneClass = (tone?: 'neutral' | 'positive' | 'negative' | 'accent') => {
    if (tone === 'positive') return 'text-emerald-300';
    if (tone === 'negative') return 'text-red-300';
    if (tone === 'accent') return 'text-[#F5DC93]';
    return 'text-[#F2EBDC]';
  };

  const activeNested = nestedIdx !== null && lines ? lines[nestedIdx]?.detail : undefined;
  const subLeft =
    coords.left + coords.width + 228 <= window.innerWidth - 8
      ? coords.left + coords.width + 6
      : Math.max(8, coords.left - 228);

  return (
    <span
      ref={triggerRef}
      tabIndex={0}
      role="button"
      aria-label={title || text}
      onMouseEnter={show}
      onMouseLeave={scheduleClose}
      onFocus={show}
      onBlur={scheduleClose}
      onClick={(e) => {
        e.stopPropagation();
        if (tooltipsDisabled()) {
          setOpen(false);
          return;
        }
        setOpen((prev) => {
          const next = !prev;
          setPinned(next);
          if (!next) setNestedIdx(null);
          return next;
        });
      }}
      className={`inline-flex items-center gap-1 cursor-help align-middle focus:outline-none ${className}`}
    >
      {children}
      {iconOnly || !children ? (
        <Info className="w-3.5 h-3.5 text-[#D2B066]/80 hover:text-[#F8E2A2] shrink-0 transition-colors" />
      ) : null}
      {open &&
        !tooltipsDisabled() &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              ref={cardRef}
              role="tooltip"
              onMouseEnter={clearCloseTimer}
              onMouseLeave={scheduleClose}
              style={{ top: coords.top, left: coords.left, width: coords.width }}
              className={`fixed z-[120] ${
                hasNested || pinned ? 'pointer-events-auto' : 'pointer-events-none'
              } rounded-md border-[1.5px] border-[#C8A358] bg-[#211A15]/98 shadow-[0_16px_40px_rgba(0,0,0,0.88),inset_0_0_0_1px_rgba(245,220,150,0.2)] overflow-hidden text-[11.5px] leading-snug text-[#EFE6D4]`}
            >
              {title && (
                <div className="vic-header-ribbon px-3 py-1.5 font-display font-bold text-[#F5DC93] text-[12px]">
                  {title}
                </div>
              )}
              <div className="px-3 py-2 space-y-1.5">
                <div className="text-[#DCD2BC]">{text}</div>
                {lines && lines.length > 0 && (
                  <div className="pt-1.5 border-t border-[#C5A25C]/28 space-y-1 font-mono-nums text-[11px]">
                    {lines.map((line, i) => {
                      const hasDetail = Boolean(line.detail);
                      const isSel = nestedIdx === i;
                      return (
                        <div
                          key={`${line.label}-${i}`}
                          onMouseEnter={() => hasDetail && setNestedIdx(i)}
                          onClick={(e) => {
                            if (!hasDetail) return;
                            e.stopPropagation();
                            setNestedIdx((prev) => (prev === i ? null : i));
                          }}
                          className={`flex items-center justify-between gap-3 rounded px-1 py-0.5 ${
                            hasDetail
                              ? `cursor-pointer ${
                                  isSel ? 'bg-[#362B22] ring-1 ring-[#C8A358]/55' : 'hover:bg-[#2E251D]'
                                }`
                              : ''
                          }`}
                        >
                          <span className="text-[#B8B09E] font-sans whitespace-normal break-normal flex items-center gap-1">
                            <span>{line.label}</span>
                            {hasDetail && (
                              <ChevronRight className="w-3 h-3 text-[#DFC070] shrink-0" />
                            )}
                          </span>
                          <span className={`font-bold shrink-0 ${toneClass(line.tone)}`}>
                            {line.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {activeNested && (
              <div
                role="tooltip"
                onMouseEnter={clearCloseTimer}
                onMouseLeave={scheduleClose}
                style={{ top: Math.min(window.innerHeight - 160, coords.top + 28), left: subLeft, width: 222 }}
                className="fixed z-[121] pointer-events-none rounded-md border border-[#E2C278] bg-[#18232E]/98 shadow-[0_14px_34px_rgba(0,0,0,0.88)] overflow-hidden text-[10.5px] leading-snug text-[#EAE2CF]"
              >
                {activeNested.title && (
                  <div className="px-2.5 py-1 bg-[#253647] border-b border-[#C5A25C]/35 font-display font-bold text-[#F5DC93]">
                    {activeNested.title}
                  </div>
                )}
                <div className="px-2.5 py-2 space-y-1">
                  <div className="text-[#D4CCB8]">{activeNested.text}</div>
                  {activeNested.lines && activeNested.lines.length > 0 && (
                    <div className="pt-1 border-t border-[#C5A25C]/25 space-y-0.5 font-mono-nums">
                      {activeNested.lines.map((sub, si) => (
                        <div key={`${sub.label}-${si}`} className="flex items-center justify-between gap-2">
                          <span className="text-[#A8B6C0] font-sans">{sub.label}</span>
                          <span className={`font-bold shrink-0 ${toneClass(sub.tone)}`}>{sub.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>,
          document.body
        )}
    </span>
  );
};
