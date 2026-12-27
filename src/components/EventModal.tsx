import React, { useEffect, useState } from 'react';
import { Award, ScrollText, Sparkles } from 'lucide-react';
import { t } from '../data/i18n';
import { ActiveEvent, Language, NationData } from '../types/game';
import { formatNumber } from '../engine/simulation';
import { HistoricalFlag } from './HistoricalFlag';

interface EventModalProps {
  language: Language;
  event: ActiveEvent | null;
  gameOver: boolean;
  playerNation: NationData;
  onChoose: (eventId: string, choiceId: string) => void;
  onRestart: () => void;
}

/** Graceful offline Victorian engraving fallback if an external event image fails to load */
const EventArtworkFallback: React.FC<{ nationId: string; title: string }> = ({ nationId, title }) => (
  <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#334654] via-[#4C5C58] to-[#232B29]">
    <svg viewBox="0 0 360 280" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="evSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2E4A62" />
          <stop offset="55%" stopColor="#6D8490" />
          <stop offset="100%" stopColor="#C9A875" />
        </linearGradient>
      </defs>
      <rect width="360" height="280" fill="url(#evSky)" />
      {/* Distant classical capitol */}
      <rect x="65" y="138" width="230" height="90" fill="#B6AA92" opacity="0.9" />
      <polygon points="55,138 180,82 305,138" fill="#8C806A" />
      <path d="M125,88 A55,48 0 0,1 235,88 Z" fill="#6F786E" />
      {[85, 112, 139, 166, 193, 220, 247, 274].map((x) => (
        <rect key={x} x={x} y="142" width="8" height="78" fill="#DDD2BC" />
      ))}
      {/* Plaza & silhouettes */}
      <rect x="0" y="218" width="360" height="62" fill="#2A2622" />
      {[42, 74, 108, 148, 195, 228, 265, 300, 326].map((x, idx) => {
        const h = 38 + (idx % 3) * 7;
        return (
          <g key={x} fill={idx % 2 === 0 ? '#1B1A1E' : '#352A26'}>
            <circle cx={x} cy={222 - h} r="6.5" />
            <rect x={x - 7} y={228 - h} width="14" height={h} rx="3" />
          </g>
        );
      })}
      {/* Soft vignette */}
      <rect width="360" height="280" fill="none" stroke="#C5A25C" strokeWidth="6" opacity="0.45" />
    </svg>
    <div className="absolute top-3 start-3 flex items-center gap-2 px-2.5 py-1 rounded bg-[#141D20]/85 border border-[#C5A25C]/55">
      <HistoricalFlag nationId={nationId} className="w-6 h-4" />
      <span className="text-[10.5px] font-display font-bold text-[#F5DC93] whitespace-normal break-normal">{title}</span>
    </div>
  </div>
);

export const EventModal: React.FC<EventModalProps> = ({
  language,
  event,
  gameOver,
  playerNation,
  onChoose,
  onRestart,
}) => {
  const copy = t(language);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [event?.id]);

  if (gameOver) {
    return (
      <div className="vic-treaty-backdrop fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-lg w-full vic-panel rounded-md overflow-hidden text-center">
          <div className="vic-header-ribbon px-6 py-4 flex items-center justify-center gap-2">
            <Award className="w-5 h-5 text-[#F5DC93]" />
            <h2 className="font-display text-2xl font-bold text-[#F5DC93]">{copy.victoryTitle}</h2>
          </div>
          <div className="p-6 space-y-5">
            <p className="text-sm text-[#DED6C4]">{copy.victoryDesc}</p>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="vic-card p-3 rounded">
                <div className="text-[#B8B09C]">{copy.gdp}</div>
                <div className="font-mono-nums font-bold text-[#E5C785] mt-1">
                  £{formatNumber(playerNation.gdp, true)}
                </div>
              </div>
              <div className="vic-card p-3 rounded">
                <div className="text-[#B8B09C]">{copy.sol}</div>
                <div className="font-mono-nums font-bold text-[#F5EBD4] mt-1">{playerNation.sol}</div>
              </div>
              <div className="vic-card p-3 rounded">
                <div className="text-[#B8B09C]">{copy.prestige}</div>
                <div className="font-mono-nums font-bold text-[#F5EBD4] mt-1">{playerNation.prestige}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onRestart}
              className="vic-btn-gold w-full py-3 rounded font-display font-bold text-sm"
            >
              {copy.playAgain}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!event) return null;

  const title = language === 'ar' ? event.titleAr : event.titleEn;
  const desc = language === 'ar' ? event.descAr : event.descEn;
  const nationName = language === 'ar' ? playerNation.nameAr.split('(')[0].trim() : playerNation.nameEn;

  return (
    <div className="vic-treaty-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
      {/* Authentic Victoria 3 Split Event Window (matching "The Popularity Contest") */}
      <div className="vic-event-modal max-w-3xl w-full rounded-md overflow-hidden border-2 border-[#B99852] shadow-[0_24px_64px_rgba(0,0,0,0.85)] bg-gradient-to-b from-[#2A373B] via-[#1C262A] to-[#141B1E] max-h-[92dvh] flex flex-col">
        {/* Ornate Slate-Blue & Brass Event Title Bar */}
        <div className="px-5 py-3 bg-gradient-to-r from-[#1A2932] via-[#263C49] to-[#1A2932] border-b-2 border-[#B99852] flex items-center justify-between gap-3 shrink-0">
          <div className="w-8 shrink-0 hidden sm:flex items-center justify-center text-[#E5C785]">
            <ScrollText className="w-4 h-4" />
          </div>
          <div className="text-center flex-1 min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5DC93] tracking-wide whitespace-normal break-normal">
              {title}
            </h2>
            <div className="text-[11px] text-[#B9C5C8] flex items-center justify-center gap-1.5 mt-0.5">
              <span>{language === 'ar' ? `حدث تاريخي في` : `Event in`}</span>
              <HistoricalFlag nationId={playerNation.id} className="w-4 h-2.5 inline-block" />
              <span className="text-[#F5EBD4] font-semibold">{nationName}</span>
            </div>
          </div>
          <div className="w-8 shrink-0 hidden sm:flex items-center justify-center text-[#E5C785]">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>

        {/* Two-Column Split Body: Painting Left, Editorial Prose & Choices Right */}
        <div className="vic-event-grid flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left Framed Victorian Painting */}
          <div className="md:col-span-6 p-3 sm:p-4 md:pe-2 flex flex-col">
            <div className="vic-event-art relative flex-1 min-h-[190px] sm:min-h-[250px] rounded overflow-hidden border-2 border-[#A88A4A]/70 shadow-inner bg-[#12191C]">
              {!imgError && event.imageUrl ? (
                <img
                  src={event.imageUrl}
                  alt={title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <EventArtworkFallback nationId={playerNation.id} title={nationName} />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1315]/75 via-transparent to-[#0D1315]/20" />
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(0,0,0,0.55)]" />
            </div>
          </div>

          {/* Right Historical Narrative & Choice Buttons */}
          <div className="md:col-span-6 p-3.5 sm:p-4 md:ps-3 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <p className="text-[13.5px] sm:text-sm text-[#E9E2D2] leading-relaxed font-map border-b border-[#C5A25C]/20 pb-3">
                {desc}
              </p>
              <p className="text-[11.5px] text-[#AEB8B8] italic leading-relaxed">
                {language === 'ar'
                  ? `يتطلع مستشارو ${nationName} إلى قراركم الحاسم الذي سيترك أثره في ميزان القوى والشارع.`
                  : `Advisors across ${nationName} await your decisive decree, knowing its echoes will shape the realm.`}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {event.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onChoose(event.id, ch.id)}
                  className="group w-full text-start px-3.5 py-2.5 rounded border border-[#6E9BB3]/55 bg-gradient-to-b from-[#2A424F] to-[#1B2C35] hover:from-[#345364] hover:to-[#223844] hover:border-[#F0D58C] transition-all shadow-md active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] sm:text-[13px] font-bold text-[#F5EFE0] group-hover:text-[#FFE9A6]">
                      {language === 'ar' ? ch.labelAr : ch.labelEn}
                    </span>
                    <span className="text-[#E5C785] text-xs opacity-70 group-hover:opacity-100">▸</span>
                  </div>
                  <div className="text-[11px] text-[#DFC37E] mt-1 font-semibold leading-snug">
                    {language === 'ar' ? ch.effectTextAr : ch.effectTextEn}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
