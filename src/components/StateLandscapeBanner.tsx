import React from 'react';
import { StateData } from '../types/game';

/** Scenic painted-style Victorian landscape banner customized per climate/region */
export const StateLandscapeBanner: React.FC<{ state: StateData }> = ({ state }) => {
  const id = state.id.toLowerCase();
  const isDesert = ['egypt', 'iraq', 'hejaz', 'levant', 'sudan', 'tripoli', 'tunisia', 'algiers', 'morocco'].some((k) =>
    id.includes(k)
  );
  const isSnow = ['petersburg', 'moscow', 'finland', 'siberia', 'hokkaido', 'norway', 'sweden'].some((k) =>
    id.includes(k)
  );
  const isCoastal = ['alexandria', 'london', 'home_counties', 'bordeaux', 'marseille', 'normandy', 'venetia', 'crimea', 'thessaloniki', 'massachusetts', 'california', 'new_york', 'osaka', 'kyushu', 'istanbul', 'rumelia', 'ireland', 'wales', 'east_prussia'].some((k) =>
    id.includes(k)
  );
  const isSakura = ['kanto', 'kansai', 'kyoto', 'edo'].some((k) => id.includes(k));
  const isIndustrial = ['lancashire', 'rhineland', 'silesia', 'pennsylvania', 'bohemia'].some((k) =>
    id.includes(k)
  );

  const skyTop = isDesert ? '#4D8BB8' : isSnow ? '#56758E' : isIndustrial ? '#5C656D' : isSakura ? '#7BA3BF' : '#5E93BC';
  const skyBot = isDesert ? '#E8D5B0' : isSnow ? '#D7E5EE' : isIndustrial ? '#B7ACA0' : isSakura ? '#F2D6D8' : '#E2DFCA';
  const hillFar = isDesert ? '#C8A570' : isSnow ? '#95ABB9' : isIndustrial ? '#6A6C6B' : isSakura ? '#74857E' : '#6A8E62';
  const ground = isDesert ? '#DFBA77' : isSnow ? '#DDE8EE' : isIndustrial ? '#595A4F' : isSakura ? '#8A9E62' : '#B5A85C';

  return (
    <svg viewBox="0 0 360 110" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`sky_${state.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
      </defs>
      <rect width="360" height="110" fill={`url(#sky_${state.id})`} />
      {/* Soft painted clouds */}
      <g fill="#FFFFFF" opacity={isIndustrial ? 0.25 : 0.65}>
        <ellipse cx="64" cy="28" rx="34" ry="10" />
        <ellipse cx="86" cy="24" rx="22" ry="9" />
        <ellipse cx="255" cy="22" rx="40" ry="11" />
        <ellipse cx="282" cy="18" rx="24" ry="8" />
      </g>
      {/* Distant hills or ocean */}
      {isCoastal ? (
        <>
          <path d="M0,64 Q75,54 140,63 L140,78 L0,78 Z" fill={hillFar} />
          <rect x="0" y="64" width="360" height="22" fill="#3E7699" />
          <path d="M0,68 Q90,65 180,69 T360,67 L360,72 L0,72 Z" fill="#6AA5C4" opacity="0.45" />
          {/* Sailboats */}
          <polygon points="248,66 254,48 259,66" fill="#F6F0DF" />
          <polygon points="274,67 279,53 284,67" fill="#EAE0C8" />
        </>
      ) : (
        <path d="M0,68 Q65,42 135,58 T265,48 T360,62 L360,82 L0,82 Z" fill={hillFar} />
      )}
      {/* Foreground terrain */}
      <path d="M0,74 Q120,66 240,75 T360,71 L360,110 L0,110 Z" fill={ground} />
      {/* Wheat furrows / desert dunes / snow tracks */}
      {!isSnow && !isCoastal && (
        <g stroke="#7C6D33" strokeWidth="1" opacity="0.28">
          <line x1="0" y1="88" x2="360" y2="82" />
          <line x1="0" y1="98" x2="360" y2="92" />
        </g>
      )}
      {/* Climate landmark silhouettes */}
      {isDesert && (
        <g fill="#B38A4C">
          <polygon points="245,76 278,38 310,76" />
          <polygon points="285,78 308,50 332,78" fill="#C49A5A" />
        </g>
      )}
      {isIndustrial && (
        <g fill="#2E3235">
          <rect x="210" y="54" width="38" height="28" />
          <rect x="220" y="32" width="7" height="24" />
          <rect x="234" y="36" width="7" height="20" />
          <rect x="256" y="48" width="44" height="34" />
          <rect x="270" y="28" width="8" height="22" />
          <circle cx="226" cy="24" r="6" fill="#B6BCC0" opacity="0.55" />
          <circle cx="276" cy="20" r="7" fill="#B6BCC0" opacity="0.5" />
        </g>
      )}
      {isSakura && (
        <g>
          <rect x="52" y="66" width="4" height="16" fill="#4B3429" />
          <circle cx="54" cy="60" r="14" fill="#F2AFC0" opacity="0.92" />
          <rect x="292" y="62" width="5" height="18" fill="#4B3429" />
          <circle cx="294" cy="56" r="16" fill="#ED9DB2" opacity="0.9" />
        </g>
      )}
      {state.isCapital && (
        <g fill="#DFD2B6" stroke="#5A4A2E" strokeWidth="0.6">
          <rect x="132" y="58" width="42" height="22" />
          <path d="M141,58 A12,12 0 0,1 165,58 Z" fill="#C89B49" />
        </g>
      )}
      {/* Bottom warm vignette */}
      <rect y="88" width="360" height="22" fill="#181F20" opacity="0.24" />
    </svg>
  );
};

/** 3 Stylized Victorian Pop Figures matching Victoria 3 State Overview */
export const PopFiguresRow: React.FC = () => (
  <div className="flex items-end justify-center gap-2 h-14 px-1">
    {/* Gentleman / Capitalist */}
    <svg viewBox="0 0 32 54" className="h-12 w-7">
      <rect x="10" y="2" width="12" height="9" rx="1" fill="#1B1F23" />
      <rect x="7" y="10" width="18" height="2.5" rx="1" fill="#1B1F23" />
      <circle cx="16" cy="17" r="4.5" fill="#E3C1A0" />
      <path d="M9,24 Q16,21 23,24 L24,42 L8,42 Z" fill="#2A323A" />
      <path d="M14,24 L16,32 L18,24 Z" fill="#F0E6D2" />
      <rect x="10" y="42" width="4.5" height="10" fill="#1B1F23" />
      <rect x="17.5" y="42" width="4.5" height="10" fill="#1B1F23" />
    </svg>
    {/* Worker / Artisan */}
    <svg viewBox="0 0 32 54" className="h-11 w-7">
      <circle cx="16" cy="17" r="4.5" fill="#C99974" />
      <path d="M10,14 Q16,9 22,14 Z" fill="#4E3828" />
      <path d="M9,24 Q16,21 23,24 L25,44 L7,44 Z" fill="#6F5740" />
      <path d="M12,26 L20,26 L21,42 L11,42 Z" fill="#B5986F" />
      <rect x="10.5" y="44" width="4.2" height="8" fill="#3B2E22" />
      <rect x="17.3" y="44" width="4.2" height="8" fill="#3B2E22" />
    </svg>
    {/* Woman / Farmer */}
    <svg viewBox="0 0 32 54" className="h-11 w-7">
      <circle cx="16" cy="17" r="4.3" fill="#E6C7AA" />
      <path d="M11,15 Q16,10 21,15 Z" fill="#5A3927" />
      <path d="M11,23 L21,23 L25,48 L7,48 Z" fill="#7D4C3E" />
      <path d="M12,24 L20,24 L22,42 L10,42 Z" fill="#E9E2D0" />
      <rect x="12" y="48" width="3.5" height="4" fill="#2A201A" />
      <rect x="16.5" y="48" width="3.5" height="4" fill="#2A201A" />
    </svg>
  </div>
);
