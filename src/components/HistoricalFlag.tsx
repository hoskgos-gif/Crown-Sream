import React from 'react';

interface HistoricalFlagProps {
  nationId: string;
  className?: string;
  title?: string;
}

/**
 * Crisp inline SVG historical flags of ~1836 (Victorian Era)
 * Covers all 9 playable powers + key minor/ambient nations on the atlas.
 */
export const HistoricalFlag: React.FC<HistoricalFlagProps> = ({
  nationId,
  className = 'w-9 h-6',
  title,
}) => {
  const common = {
    viewBox: '0 0 60 40',
    className: `${className} block shrink-0 overflow-hidden rounded-[2px] border border-[#C5A25C]/70 shadow-sm`,
    role: 'img' as const,
    'aria-label': title || nationId,
  };

  switch (nationId) {
    // United Kingdom (1836 Union Jack)
    case 'gbr':
    case '124':
    case '036':
    case '554':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#012169" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="8" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="3.5" />
          <path d="M30,0 V40 M0,20 H60" stroke="#FFFFFF" strokeWidth="12" />
          <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="7" />
        </svg>
      );

    // France (1836 July Monarchy Tricolor)
    case 'fra':
      return (
        <svg {...common}>
          <rect width="20" height="40" fill="#002654" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#CE1126" />
        </svg>
      );

    // Kingdom of Prussia (1836 black bands & stylized Prussian eagle)
    case 'pru':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#F6F4EE" />
          <rect width="60" height="7" fill="#171717" />
          <rect y="33" width="60" height="7" fill="#171717" />
          {/* Stylized Prussian Heraldic Eagle */}
          <g fill="#151515" transform="translate(30,20)">
            <ellipse rx="4.2" ry="6.2" />
            <circle cy="-7.2" r="2.3" />
            <path d="M-3,-2 C-9,-7 -13,-4 -15,1 C-10,0 -7,2 -4,4 Z" />
            <path d="M3,-2 C9,-7 13,-4 15,1 C10,0 7,2 4,4 Z" />
            <path d="M-2,6 L-4,10 L0,8 L4,10 L2,6 Z" />
            <circle cy="-10.3" r="1.4" fill="#D4AF37" />
          </g>
        </svg>
      );

    // Austrian Empire (Habsburg Black-Gold bicolor)
    case 'aus':
      return (
        <svg {...common}>
          <rect width="60" height="20" fill="#151515" />
          <rect y="20" width="60" height="20" fill="#E8B923" />
        </svg>
      );

    // Russian Empire (White-Blue-Red tricolor)
    case 'rus':
      return (
        <svg {...common}>
          <rect width="60" height="13.4" fill="#F5F5F5" />
          <rect y="13.4" width="60" height="13.3" fill="#0039A6" />
          <rect y="26.7" width="60" height="13.3" fill="#D52B1E" />
        </svg>
      );

    // Ottoman Empire (1836 crimson with white crescent & 8-pointed star)
    case 'tur':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#C41E22" />
          <circle cx="24" cy="20" r="10.5" fill="#FFFFFF" />
          <circle cx="27" cy="20" r="8.3" fill="#C41E22" />
          <polygon
            points="39,14.5 40.5,18.2 44.5,18.5 41.3,21 42.3,24.8 39,22.6 35.7,24.8 36.7,21 33.5,18.5 37.5,18.2"
            fill="#FFFFFF"
          />
        </svg>
      );

    // Egypt (Muhammad Ali Pasha Khedivate — crimson with crescent & 3 stars)
    case 'egy':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#9E1B24" />
          <circle cx="22" cy="20" r="10.5" fill="#FFFFFF" />
          <circle cx="25.2" cy="20" r="8.2" fill="#9E1B24" />
          {/* 3 distinctive Khedivate stars */}
          <polygon points="36,13.5 37,16 39.5,16 37.5,17.5 38.2,20 36,18.5 33.8,20 34.5,17.5 32.5,16 35,16" fill="#FFFFFF" />
          <polygon points="43,20 44,22.5 46.5,22.5 44.5,24 45.2,26.5 43,25 40.8,26.5 41.5,24 39.5,22.5 42,22.5" fill="#FFFFFF" />
          <polygon points="36,24.5 37,27 39.5,27 37.5,28.5 38.2,31 36,29.5 33.8,31 34.5,28.5 32.5,27 35,27" fill="#FFFFFF" />
        </svg>
      );

    // United States (1836 25-star flag)
    case 'usa':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#B22234" />
          {[1, 3, 5, 7, 9, 11].map((i) => (
            <rect key={i} y={i * (40 / 13)} width="60" height={40 / 13} fill="#FFFFFF" />
          ))}
          <rect width="26" height={7 * (40 / 13)} fill="#223B72" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <circle
                key={`${row}-${col}`}
                cx={3.2 + col * 4.8}
                cy={3.2 + row * 4.7}
                r="0.95"
                fill="#FFFFFF"
              />
            ))
          )}
        </svg>
      );

    // Japan (Hinomaru crimson sun disc on warm ivory)
    case 'jap':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#F7F4EB" />
          <circle cx="30" cy="20" r="11" fill="#BC002D" />
        </svg>
      );

    // Spain (1836 Red-Gold-Red with royal crest)
    case '724':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#AA151B" />
          <rect y="10" width="60" height="20" fill="#F1BF00" />
          <circle cx="20" cy="20" r="4.5" fill="#AA151B" stroke="#6E4E15" strokeWidth="0.8" />
        </svg>
      );

    // Portugal (1836 Constitutional Blue-White)
    case '620':
      return (
        <svg {...common}>
          <rect width="30" height="40" fill="#003D82" />
          <rect x="30" width="30" height="40" fill="#FFFFFF" />
          <rect x="24" y="13" width="12" height="14" rx="2" fill="#C8102E" stroke="#EAB308" strokeWidth="1.2" />
        </svg>
      );

    // Italy / Sardinia-Piedmont
    case '380':
      return (
        <svg {...common}>
          <rect width="20" height="40" fill="#008C45" />
          <rect x="20" width="20" height="40" fill="#F4F5F0" />
          <rect x="40" width="20" height="40" fill="#CD212A" />
          <rect x="26" y="15" width="8" height="10" fill="#CD212A" stroke="#003D82" strokeWidth="1.2" />
          <path d="M30,16 V24 M27,20 H33" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      );

    // Sweden
    case '752':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#005293" />
          <rect x="17" width="8" height="40" fill="#FECB00" />
          <rect y="16" width="60" height="8" fill="#FECB00" />
        </svg>
      );

    // Norway
    case '578':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#BA0C2F" />
          <rect x="16" width="10" height="40" fill="#FFFFFF" />
          <rect y="15" width="60" height="10" fill="#FFFFFF" />
          <rect x="18.5" width="5" height="40" fill="#00205B" />
          <rect y="17.5" width="60" height="5" fill="#00205B" />
        </svg>
      );

    // Netherlands
    case '528':
      return (
        <svg {...common}>
          <rect width="60" height="13.4" fill="#AE1C28" />
          <rect y="13.4" width="60" height="13.3" fill="#FFFFFF" />
          <rect y="26.7" width="60" height="13.3" fill="#21468B" />
        </svg>
      );

    // Belgium
    case '056':
      return (
        <svg {...common}>
          <rect width="20" height="40" fill="#171717" />
          <rect x="20" width="20" height="40" fill="#FDDA24" />
          <rect x="40" width="20" height="40" fill="#EF3340" />
        </svg>
      );

    // Switzerland
    case '756':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#D52B1E" />
          <rect x="26" y="8" width="8" height="24" fill="#FFFFFF" />
          <rect x="18" y="16" width="24" height="8" fill="#FFFFFF" />
        </svg>
      );

    // Great Qing (Imperial Yellow with Azure Dragon emblem)
    case '156':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#E8BA2E" />
          <circle cx="15" cy="14" r="4" fill="#C41E22" />
          <path
            d="M18,29 C26,18 35,31 44,17 C47,12 42,10 38,13 C33,17 29,24 22,22"
            fill="none"
            stroke="#1D4B8F"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="44" cy="16" r="2.2" fill="#1D4B8F" />
        </svg>
      );

    // British India (Red Ensign with Union Jack canton & Star)
    case '356':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#B8292F" />
          <rect width="28" height="20" fill="#012169" />
          <path d="M0,0 L28,20 M28,0 L0,20" stroke="#FFFFFF" strokeWidth="3.5" />
          <path d="M14,0 V20 M0,10 H28" stroke="#FFFFFF" strokeWidth="5.5" />
          <path d="M14,0 V20 M0,10 H28" stroke="#C8102E" strokeWidth="3" />
          <circle cx="44" cy="22" r="6" fill="#E5B94C" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      );

    // Persia (Qajar Lion & Sun tricolor)
    case '364':
      return (
        <svg {...common}>
          <rect width="60" height="13.4" fill="#239F40" />
          <rect y="13.4" width="60" height="13.3" fill="#FFFFFF" />
          <rect y="26.7" width="60" height="13.3" fill="#DA0000" />
          <circle cx="30" cy="20" r="4.5" fill="#E6B422" />
        </svg>
      );

    // Empire of Brazil (1836)
    case '076':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#009739" />
          <polygon points="30,5 54,20 30,35 6,20" fill="#FEDD00" />
          <circle cx="30" cy="20" r="6" fill="#002776" />
        </svg>
      );

    // Mexico (1836)
    case '484':
      return (
        <svg {...common}>
          <rect width="20" height="40" fill="#006847" />
          <rect x="20" width="20" height="40" fill="#FFFFFF" />
          <rect x="40" width="20" height="40" fill="#CE1126" />
          <circle cx="30" cy="20" r="4" fill="#7D5428" />
        </svg>
      );

    // Greece
    case '300':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#0D5EAF" />
          {[1, 3, 5, 7].map((i) => (
            <rect key={i} y={i * (40 / 9)} width="60" height={40 / 9} fill="#FFFFFF" />
          ))}
          <rect width="22" height="22" fill="#0D5EAF" />
          <rect x="8.5" width="5" height="22" fill="#FFFFFF" />
          <rect y="8.5" width="22" height="5" fill="#FFFFFF" />
        </svg>
      );

    // Algeria (Emirate of Abdelkader ~1836)
    case '012':
      return (
        <svg {...common}>
          <rect width="30" height="40" fill="#006233" />
          <rect x="30" width="30" height="40" fill="#FFFFFF" />
          <circle cx="30" cy="20" r="8" fill="#D21034" />
          <circle cx="32.5" cy="20" r="6.3" fill="#FFFFFF" />
        </svg>
      );

    // Denmark
    case '208':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#C60C30" />
          <rect x="17" width="7" height="40" fill="#FFFFFF" />
          <rect y="16.5" width="60" height="7" fill="#FFFFFF" />
        </svg>
      );

    // Morocco
    case '504':
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#C1272D" />
          <circle cx="30" cy="20" r="6.5" fill="none" stroke="#006233" strokeWidth="2.2" />
        </svg>
      );

    // Argentina
    case '032':
      return (
        <svg {...common}>
          <rect width="60" height="13.4" fill="#74ACDF" />
          <rect y="13.4" width="60" height="13.3" fill="#FFFFFF" />
          <rect y="26.7" width="60" height="13.3" fill="#74ACDF" />
          <circle cx="30" cy="20" r="3.6" fill="#F6B40E" />
        </svg>
      );

    // Neutral Parchment Emblem fallback
    default:
      return (
        <svg {...common}>
          <rect width="60" height="40" fill="#D5C8A8" />
          <rect x="4" y="4" width="52" height="32" fill="none" stroke="#7A653E" strokeWidth="1.5" />
          <circle cx="30" cy="20" r="6" fill="#7A653E" opacity="0.6" />
        </svg>
      );
  }
};
