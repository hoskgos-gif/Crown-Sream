import React, { useEffect, useState } from 'react';
import { Crown } from 'lucide-react';
import { PLAYABLE_NATION_META } from '../data/atlasConfig';

interface RulerPortraitProps {
  nationId: string;
  className?: string;
  alt?: string;
  rounded?: 'full' | 'md' | 'sm';
  showFallbackCrown?: boolean;
  ornateFrame?: boolean;
}

/**
 * Framed Victorian ruler portrait with an optional antique brass laurel-wreath
 * medallion frame and teal velvet backdrop (original SVG vector filigree).
 */
export const RulerPortrait: React.FC<RulerPortraitProps> = ({
  nationId,
  className = 'w-12 h-12',
  alt,
  rounded = 'full',
  showFallbackCrown = true,
  ornateFrame = false,
}) => {
  const meta = PLAYABLE_NATION_META[nationId];
  const src = meta?.rulerPortrait;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const radClass =
    rounded === 'full' ? 'rounded-full' : rounded === 'md' ? 'rounded-md' : 'rounded';

  const portraitInner = !src || failed ? (
    <div
      className={`${ornateFrame ? 'w-full h-full' : className} ${radClass} vic-portrait-ring flex items-center justify-center text-[#F0D48B] shrink-0 overflow-hidden`}
    >
      {showFallbackCrown && <Crown className="w-1/2 h-1/2 opacity-90" />}
    </div>
  ) : (
    <img
      src={src}
      alt={alt || meta?.rulerEn || nationId}
      decoding="async"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${ornateFrame ? 'w-full h-full' : `${className} border border-[#D4AF60]/85 shadow-md`} ${radClass} object-cover object-top bg-[#1C3238] shrink-0`}
    />
  );

  if (!ornateFrame) {
    return portraitInner;
  }

  return (
    <div className={`relative ${className} shrink-0 select-none`}>
      {/* Inner teal velvet inset + portrait */}
      <div className={`w-full h-full p-[3px] ${radClass} vic-portrait-ring overflow-hidden`}>
        {portraitInner}
      </div>
      {/* Original antique brass laurel wreath & crown finial SVG overlay */}
      <svg
        viewBox="0 0 80 80"
        className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`rp-gold-${nationId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8E2A4" />
            <stop offset="50%" stopColor="#C89E4A" />
            <stop offset="100%" stopColor="#7C5A21" />
          </linearGradient>
        </defs>
        <circle
          cx="40"
          cy="40"
          r="35.5"
          fill="none"
          stroke={`url(#rp-gold-${nationId})`}
          strokeWidth="2.8"
        />
        <circle
          cx="40"
          cy="40"
          r="32.2"
          fill="none"
          stroke="rgba(255,244,206,0.45)"
          strokeWidth="0.7"
          strokeDasharray="2 2.4"
        />
        {/* Left & right laurel leaf arcs */}
        <path
          d="M12 52c-3-8-2-17 3-24M14 57c3 5 8 9 14 12"
          fill="none"
          stroke={`url(#rp-gold-${nationId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M68 52c3-8 2-17-3-24M66 57c-3 5-8 9-14 12"
          fill="none"
          stroke={`url(#rp-gold-${nationId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Lower crest clasp */}
        <path
          d="M32 71h16l-2.5 5h-11z"
          fill={`url(#rp-gold-${nationId})`}
          stroke="#3E2A10"
          strokeWidth="0.8"
        />
        <circle cx="40" cy="73.2" r="2" fill="#FFF1C2" />
        {/* Top jewel finial */}
        <circle cx="40" cy="4.6" r="3" fill={`url(#rp-gold-${nationId})`} stroke="#3B270E" strokeWidth="0.8" />
      </svg>
    </div>
  );
};
