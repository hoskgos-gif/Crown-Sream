import React from 'react';
import { ActiveTab, BuildingTypeId } from '../types/game';

/**
 * Original multi-tone illustrated Victorian emblems crafted specifically for
 * Crown & Steam 1836 (left sidebar medallions, top bar resources, building vignettes).
 * Lightweight inline SVGs — zero network requests, crisp at any Retina DPR.
 */

/* -------------------------------------------------------------------------- */
/* 1. Left Sidebar Illustrated Round Emblems                                  */
/* -------------------------------------------------------------------------- */
export const NavMedallionIcon: React.FC<{ tab: ActiveTab; className?: string }> = ({
  tab,
  className = 'w-6 h-6',
}) => {
  switch (tab) {
    case 'overview':
      // Classical marble & gilt parliament facade
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="vi-ov-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5DE9B" />
              <stop offset="100%" stopColor="#B88E40" />
            </linearGradient>
          </defs>
          <path d="M4 13L16 5l12 8H4z" fill="url(#vi-ov-g)" stroke="#402C14" strokeWidth="1" />
          <rect x="6" y="13.5" width="20" height="10.5" fill="#2A3E52" stroke="#D8B86E" strokeWidth="0.8" />
          <rect x="8.5" y="14.5" width="2.4" height="8.5" fill="#EFE2C2" />
          <rect x="12.9" y="14.5" width="2.4" height="8.5" fill="#EFE2C2" />
          <rect x="17.1" y="14.5" width="2.4" height="8.5" fill="#EFE2C2" />
          <rect x="21.2" y="14.5" width="2.4" height="8.5" fill="#EFE2C2" />
          <rect x="4" y="24" width="24" height="2.8" rx="0.6" fill="url(#vi-ov-g)" />
          <circle cx="16" cy="9.6" r="1.4" fill="#3B2414" />
        </svg>
      );
    case 'politics':
      // Sovereign scales & decree scroll
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="14.8" y="6" width="2.4" height="19" fill="#E8CA7A" stroke="#3E2A12" strokeWidth="0.7" />
          <rect x="9.5" y="24" width="13" height="3" rx="1" fill="#C79F4B" stroke="#3E2A12" strokeWidth="0.7" />
          <path d="M6 10.5h20" stroke="#F6E2A2" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M8.5 10.5L5.5 18.5h6L8.5 10.5z" fill="none" stroke="#DFC070" strokeWidth="1" />
          <path d="M23.5 10.5l-3 8h6l-3-8z" fill="none" stroke="#DFC070" strokeWidth="1" />
          <path d="M4.8 18.5a3.7 2.8 0 0 0 7.4 0z" fill="#D5B263" stroke="#422D14" strokeWidth="0.7" />
          <path d="M19.8 18.5a3.7 2.8 0 0 0 7.4 0z" fill="#D5B263" stroke="#422D14" strokeWidth="0.7" />
          <circle cx="16" cy="6.5" r="2.2" fill="#FFF0BD" stroke="#6E4E1B" strokeWidth="0.8" />
        </svg>
      );
    case 'budget':
      // Stacked sovereign gold coins & ledger bar
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="12.5" cy="22.5" rx="7" ry="3" fill="#B5852E" stroke="#3D290E" strokeWidth="0.8" />
          <path d="M5.5 18.5v4a7 3 0 0 0 14 0v-4z" fill="#D4A64A" stroke="#3D290E" strokeWidth="0.7" />
          <ellipse cx="12.5" cy="18.5" rx="7" ry="3" fill="#F2D27C" stroke="#5A3E14" strokeWidth="0.7" />
          <path d="M13 13v4a6.8 2.8 0 0 0 13.6 0v-4z" fill="#C49234" stroke="#3D290E" strokeWidth="0.7" />
          <ellipse cx="19.8" cy="13" rx="6.8" ry="2.8" fill="#FFE6A0" stroke="#5A3E14" strokeWidth="0.7" />
          <path d="M18.2 12.2h3.1m-1.55-.9v1.8" stroke="#5A3E14" strokeWidth="0.9" strokeLinecap="round" />
        </svg>
      );
    case 'buildings':
      // Brick steam factory with smokestack & gear
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="22.5" cy="6.8" r="2.6" fill="#DCE2E8" opacity="0.78" />
          <circle cx="25.2" cy="5.1" r="1.9" fill="#EEF2F5" opacity="0.65" />
          <path d="M19.5 19V8.5h4V19z" fill="#9A4E36" stroke="#2C1912" strokeWidth="0.8" />
          <rect x="19" y="8" width="5" height="2" fill="#D8B66C" />
          <path d="M5 26V14.5l5.5 3.5v-3.5l5.5 3.5v-3.5L26.5 19v7z" fill="#B66242" stroke="#2B1810" strokeWidth="0.9" />
          <rect x="7.5" y="20" width="3" height="3.2" fill="#FBE091" stroke="#3D2912" strokeWidth="0.5" />
          <rect x="12.5" y="20" width="3" height="3.2" fill="#FBE091" stroke="#3D2912" strokeWidth="0.5" />
          <rect x="17.5" y="20" width="3" height="3.2" fill="#FBE091" stroke="#3D2912" strokeWidth="0.5" />
          <rect x="22" y="20.5" width="2.8" height="5.5" fill="#2A3A4A" />
        </svg>
      );
    case 'market':
      // Shipping crate, wheat sheaf & trade coin
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M6 12l10-4.5L26 12v10.5L16 27 6 22.5z" fill="#BA8B4E" stroke="#3D2812" strokeWidth="0.9" />
          <path d="M6 12l10 4.8L26 12" fill="none" stroke="#F0D08A" strokeWidth="1" />
          <path d="M16 16.8V27" stroke="#5E401E" strokeWidth="1.2" />
          <path d="M10.5 9.8l10 4.6" stroke="#6E4A22" strokeWidth="1.4" />
          <circle cx="23.5" cy="21.5" r="4.5" fill="#F2CF70" stroke="#4D3410" strokeWidth="0.9" />
          <text x="23.5" y="23.7" textAnchor="middle" fontSize="6" fontWeight="800" fill="#4A3210">£</text>
        </svg>
      );
    case 'diplomacy':
      // Crossed cavalry sabres & crimson wax seal
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 24L23 7" stroke="#DCE5EC" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 24L9 7" stroke="#B9C7D4" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8.5 19.5l4 4M23.5 19.5l-4 4" stroke="#E8C66D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="18.5" r="5" fill="#8C2832" stroke="#F0CE7A" strokeWidth="1" />
          <path d="M16 15.8l1 2.1 2.3.3-1.6 1.6.4 2.2L16 20.9 13.9 22l.4-2.2-1.6-1.6 2.3-.3z" fill="#F7E3A6" />
        </svg>
      );
    case 'technology':
      // Brass oil lamp / incandescent bulb with sun rays
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 3v3M7.5 6.8l2 2M24.5 6.8l-2 2M4 15h3M25 15h3" stroke="#FFE8A3" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M16 8.2a6.5 6.5 0 0 0-4 11.6c.7.6 1.2 1.5 1.3 2.4h5.4c.1-.9.6-1.8 1.3-2.4A6.5 6.5 0 0 0 16 8.2z" fill="#F8DC81" stroke="#5A3F12" strokeWidth="0.9" />
          <path d="M14 16.5c.8-2.2 3.2-2.2 4 0" fill="none" stroke="#9A5C12" strokeWidth="1" />
          <rect x="13" y="22.4" width="6" height="2.4" rx="0.8" fill="#8C99A6" stroke="#222C36" strokeWidth="0.6" />
          <rect x="13.8" y="24.8" width="4.4" height="2.1" rx="0.8" fill="#63707E" />
        </svg>
      );
    case 'pops':
      // Victorian citizenry silhouettes in brass tone
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="9.5" cy="12" r="3" fill="#C9A86A" stroke="#362612" strokeWidth="0.6" />
          <path d="M4.5 24.5c.2-4 2.5-6.5 5-6.5s4.8 2.5 5 6.5z" fill="#5E7B8C" stroke="#1F2E38" strokeWidth="0.7" />
          <circle cx="22.5" cy="12" r="3" fill="#C9A86A" stroke="#362612" strokeWidth="0.6" />
          <path d="M17.5 24.5c.2-4 2.5-6.5 5-6.5s4.8 2.5 5 6.5z" fill="#7B5642" stroke="#2A1A12" strokeWidth="0.7" />
          <circle cx="16" cy="10.2" r="3.6" fill="#F1D599" stroke="#3A2810" strokeWidth="0.7" />
          <path d="M10.2 25.5c.3-5 2.9-8.2 5.8-8.2s5.5 3.2 5.8 8.2z" fill="#2F4A61" stroke="#DFC070" strokeWidth="0.9" />
          <rect x="14.5" y="10" width="3" height="0.6" fill="#3A2810" opacity="0.2" />
        </svg>
      );
  }
};

/* -------------------------------------------------------------------------- */
/* 2. Top Bar Resource Illustrated Mini-Icons                                 */
/* -------------------------------------------------------------------------- */
export type ResourceIconKind =
  | 'bureaucracy'
  | 'authority'
  | 'influence'
  | 'treasury'
  | 'gdp'
  | 'literacy'
  | 'sol'
  | 'pop'
  | 'radicals'
  | 'loyalists'
  | 'construction';

export const ResourceEmblem: React.FC<{ kind: ResourceIconKind; className?: string }> = ({
  kind,
  className = 'w-4 h-4',
}) => {
  switch (kind) {
    case 'bureaucracy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M6 4h11l3 3v13H6z" fill="#E9D6A9" stroke="#5A401B" strokeWidth="1.2" />
          <path d="M17 4v3h3" fill="none" stroke="#5A401B" strokeWidth="1" />
          <path d="M9 10h8M9 13.5h8M9 17h5" stroke="#856534" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M14.5 14.5L21 8" stroke="#A63B32" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'authority':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 17L5 7l4.5 4L12 5l2.5 6L19 7l2 10z" fill="#E8B955" stroke="#4D2A10" strokeWidth="1.1" />
          <rect x="3.5" y="17" width="17" height="3" rx="0.8" fill="#8C2632" stroke="#E8C66D" strokeWidth="0.9" />
          <circle cx="12" cy="13.5" r="1.4" fill="#FFF3C4" />
        </svg>
      );
    case 'influence':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M19.5 6.5c-3.5 0-6.2 1.8-7.5 4.2-2.2-1.8-5.5-2.6-8.2-1.7 1.3 2.7 3.7 4.4 6.6 4.7-1.6 1.8-3.4 3.4-5.4 4.3 4.8.7 9.6-1.5 12-5.6 1.2-2 1.9-4.1 2.5-5.9z" fill="#90CFE4" stroke="#1E4A5F" strokeWidth="1.1" />
          <circle cx="16.5" cy="9.2" r="0.8" fill="#102C3A" />
        </svg>
      );
    case 'treasury':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#E8BF58" stroke="#4D3510" strokeWidth="1.3" />
          <circle cx="12" cy="12" r="6.6" fill="none" stroke="#FFF0B8" strokeWidth="0.8" strokeDasharray="1.8 1.4" />
          <text x="12" y="15.8" textAnchor="middle" fontSize="11" fontWeight="800" fill="#4A300C">£</text>
        </svg>
      );
    case 'gdp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="13" width="4.5" height="8" fill="#B59145" stroke="#3D2B10" strokeWidth="0.9" />
          <rect x="9.7" y="9" width="4.5" height="12" fill="#D8B35B" stroke="#3D2B10" strokeWidth="0.9" />
          <rect x="16.5" y="4" width="4.5" height="17" fill="#F4D782" stroke="#3D2B10" strokeWidth="0.9" />
          <path d="M4 11l6-4 5 1 6-5" fill="none" stroke="#7FE09C" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'literacy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 6.5c3.2-.8 6.5-.2 9 1.6v11c-2.5-1.6-5.8-2.2-9-1.4z" fill="#EFE0BD" stroke="#4A351A" strokeWidth="1.1" />
          <path d="M21 6.5c-3.2-.8-6.5-.2-9 1.6v11c2.5-1.6 5.8-2.2 9-1.4z" fill="#DFC89A" stroke="#4A351A" strokeWidth="1.1" />
          <path d="M5.5 10h4M5.5 13h3.5M14.5 10h4M14.5 13h3.5" stroke="#7A5B2C" strokeWidth="0.9" strokeLinecap="round" />
        </svg>
      );
    case 'sol':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M6 12V6a6 6 0 0 1 12 0v6" fill="#C9A258" stroke="#402C10" strokeWidth="1.1" />
          <rect x="4" y="12" width="16" height="4" rx="1" fill="#E8CA79" stroke="#402C10" strokeWidth="1.1" />
          <path d="M6 16v5M18 16v5" stroke="#C9A258" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'pop':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="8" cy="9" r="2.7" fill="#DFBF82" />
          <path d="M3.5 19c.2-3.3 2-5.2 4.5-5.2s4.3 1.9 4.5 5.2z" fill="#5D829C" />
          <circle cx="15.8" cy="8.2" r="3.1" fill="#F2D9A2" />
          <path d="M10.5 20c.3-4 2.4-6.4 5.3-6.4s5 2.4 5.3 6.4z" fill="#32506A" stroke="#DFC070" strokeWidth="0.8" />
        </svg>
      );
    case 'radicals':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#6E2228" stroke="#E06D65" strokeWidth="1.2" />
          <path d="M12 6.5v8m-3.5-3.5L12 14.5l3.5-3.5" fill="none" stroke="#FFD0CA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'loyalists':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#1F513E" stroke="#6ED6A0" strokeWidth="1.2" />
          <path d="M12 17.5v-8m-3.5 3.5L12 9.5l3.5 3.5" fill="none" stroke="#C8F7DC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'construction':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 19l8-8" stroke="#D19D52" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10.5 7.5l6 6-3 3-6-6z" fill="#C4CCD4" stroke="#2D3742" strokeWidth="1" />
          <path d="M13 4.5l6.5 6.5" stroke="#E8C66D" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};

/* -------------------------------------------------------------------------- */
/* 3. Illustrated Victorian Building Vignettes (engraved mini-scenes)          */
/* -------------------------------------------------------------------------- */
export const BuildingIllustration: React.FC<{
  typeId: BuildingTypeId;
  className?: string;
}> = ({ typeId, className = 'w-14 h-11' }) => {
  const palette: Record<string, { skyTop: string; skyBot: string; ground: string; accent: string }> = {
    farm: { skyTop: '#36526A', skyBot: '#8FA69A', ground: '#6A7B3B', accent: '#E8C563' },
    logging: { skyTop: '#2E4554', skyBot: '#6C847C', ground: '#4D5D38', accent: '#A67A44' },
    coal_mine: { skyTop: '#232B36', skyBot: '#46515E', ground: '#2A2F36', accent: '#8C99A6' },
    iron_mine: { skyTop: '#2C3745', skyBot: '#5A6775', ground: '#3B4046', accent: '#C8A47C' },
    sulfur_mine: { skyTop: '#3A3A24', skyBot: '#6E6937', ground: '#453F1D', accent: '#E8D258' },
    lead_mine: { skyTop: '#253242', skyBot: '#516278', ground: '#2E3845', accent: '#90B0C8' },
    gold_mine: { skyTop: '#3D2F1C', skyBot: '#7A6136', ground: '#47361C', accent: '#F7D25C' },
    oil_rig: { skyTop: '#1A2630', skyBot: '#394B57', ground: '#1E2124', accent: '#5CD6A0' },
    railway: { skyTop: '#283F54', skyBot: '#7594A8', ground: '#4A433B', accent: '#E6C275' },
    university: { skyTop: '#24364E', skyBot: '#5D7996', ground: '#3D4C3E', accent: '#F0D590' },
    barracks: { skyTop: '#3E2528', skyBot: '#7A4A44', ground: '#3E332C', accent: '#E0826E' },
    arms_factory: { skyTop: '#3B2326', skyBot: '#6B3E3B', ground: '#332626', accent: '#D8A26A' },
    artillery_foundry: { skyTop: '#42221D', skyBot: '#8A4932', ground: '#2D201D', accent: '#F4A95B' },
    construction_sector: { skyTop: '#2C3C4C', skyBot: '#6C8090', ground: '#4A3E32', accent: '#F0C96D' },
    government_admin: { skyTop: '#203247', skyBot: '#506B85', ground: '#333C42', accent: '#EBD18A' },
  };
  const p = palette[typeId] || { skyTop: '#2B3A48', skyBot: '#6A6558', ground: '#3D352E', accent: '#DFBE70' };
  const gid = `bvg-${typeId}`;

  return (
    <svg viewBox="0 0 64 48" className={`${className} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} />
          <stop offset="72%" stopColor={p.skyBot} />
          <stop offset="100%" stopColor={p.ground} />
        </linearGradient>
      </defs>
      <rect width="64" height="48" fill={`url(#${gid})`} />
      {/* Ground horizon */}
      <path d="M0 33q16-4 32 0t32 0v15H0z" fill={p.ground} />

      {/* Category-specific Victorian engraving */}
      {typeId === 'farm' && (
        <>
          <circle cx="50" cy="12" r="5" fill="#F5DE91" opacity="0.88" />
          <path d="M4 42l22-10M14 44l24-11M26 45l24-11M38 46l22-10" stroke="#DFC061" strokeWidth="1.8" opacity="0.85" />
          <path d="M12 31V21l7-5 7 5v10z" fill="#A6553E" stroke="#361E16" strokeWidth="0.9" />
          <rect x="17" y="25" width="4" height="6" fill="#2A1D16" />
          <path d="M31 32V23l3-3 3 3v9z" fill="#C9A258" stroke="#3D2B14" strokeWidth="0.8" />
        </>
      )}

      {typeId === 'logging' && (
        <>
          <path d="M10 34l5-15 5 15zM20 34l6-19 6 19zM42 34l5-16 5 16z" fill="#29402C" stroke="#18261A" strokeWidth="0.7" />
          <rect x="28" y="29" width="12" height="5" fill="#9E6E3E" stroke="#382412" strokeWidth="0.8" />
          <circle cx="29" cy="31.5" r="2.2" fill="#D4A66C" />
          <circle cx="34" cy="31.5" r="2.2" fill="#D4A66C" />
        </>
      )}

      {(typeId === 'coal_mine' || typeId === 'iron_mine' || typeId === 'sulfur_mine' || typeId === 'lead_mine' || typeId === 'gold_mine') && (
        <>
          <path d="M2 35L18 13l14 14 12-10 18 18z" fill="#464E58" stroke="#1B2128" strokeWidth="0.9" />
          <path d="M22 35a10 10 0 0 1 20 0z" fill="#171A1E" stroke={p.accent} strokeWidth="1.4" />
          <path d="M26 26l6-14 6 14M29 18h6" stroke="#C49A52" strokeWidth="1.4" />
          <circle cx="32" cy="14" r="3" fill="none" stroke={p.accent} strokeWidth="1.3" />
          <rect x="27" y="34" width="10" height="5" rx="1" fill={p.accent} stroke="#241C10" strokeWidth="0.8" />
          <circle cx="29.5" cy="40" r="1.4" fill="#1A1D21" />
          <circle cx="34.5" cy="40" r="1.4" fill="#1A1D21" />
        </>
      )}

      {typeId === 'oil_rig' && (
        <>
          <path d="M22 39l10-30 10 30M25 28h14M27.5 19h9M23 35l18-10M41 35L23 25" stroke="#B6C0C8" strokeWidth="1.2" fill="none" />
          <path d="M32 9c-2 2-3 4-3 6 0 2 1.3 3 3 3s3-1 3-3c0-2-1-4-3-6z" fill="#182124" stroke="#5CD6A0" strokeWidth="0.9" />
          <rect x="46" y="29" width="12" height="10" rx="1" fill="#32414A" stroke="#C9A86A" strokeWidth="0.8" />
        </>
      )}

      {typeId === 'railway' && (
        <>
          <path d="M0 36h64" stroke="#D1C2A6" strokeWidth="2.4" />
          <path d="M0 39h64" stroke="#23282E" strokeWidth="1.6" />
          <rect x="14" y="21" width="24" height="12" rx="1.5" fill="#2A3A48" stroke="#E5C785" strokeWidth="0.9" />
          <rect x="36" y="15" width="10" height="18" rx="1" fill="#8C2E34" stroke="#E5C785" strokeWidth="0.8" />
          <rect x="17" y="14" width="4" height="8" fill="#1B232B" />
          <circle cx="19" cy="10" r="3" fill="#E6ECF0" opacity="0.72" />
          <circle cx="24" cy="8" r="2.2" fill="#E6ECF0" opacity="0.58" />
          <circle cx="19" cy="34" r="3.4" fill="#C9A452" stroke="#1E1810" strokeWidth="0.9" />
          <circle cx="29" cy="34" r="3.4" fill="#C9A452" stroke="#1E1810" strokeWidth="0.9" />
          <circle cx="41" cy="34" r="4" fill="#C9A452" stroke="#1E1810" strokeWidth="0.9" />
        </>
      )}

      {typeId === 'university' && (
        <>
          <path d="M12 24L32 10l20 14z" fill={p.accent} stroke="#3B2912" strokeWidth="0.9" />
          <rect x="14" y="24" width="36" height="15" fill="#25364A" stroke="#DFC070" strokeWidth="0.9" />
          <rect x="18" y="26" width="3.5" height="12" fill="#EFE0BE" />
          <rect x="25" y="26" width="3.5" height="12" fill="#EFE0BE" />
          <rect x="32" y="26" width="3.5" height="12" fill="#EFE0BE" />
          <rect x="39" y="26" width="3.5" height="12" fill="#EFE0BE" />
          <rect x="46" y="26" width="3.5" height="12" fill="#EFE0BE" />
          <rect x="11" y="38" width="42" height="3" fill="#C7A252" />
        </>
      )}

      {(typeId === 'barracks' || typeId === 'arms_factory' || typeId === 'artillery_foundry') && (
        <>
          <rect x="10" y="21" width="32" height="17" fill="#6F3530" stroke="#291412" strokeWidth="0.9" />
          <path d="M8 21h36l-4-6H12z" fill="#3B2724" stroke="#C7A252" strokeWidth="0.8" />
          <path d="M40 31l14-6 2 3-14 6z" fill="#283138" stroke="#D8B66C" strokeWidth="0.7" />
          <circle cx="48" cy="33" r="4.5" fill="#A67A3C" stroke="#2E2010" strokeWidth="0.9" />
          <rect x="15" y="26" width="5" height="6" fill="#FBE091" opacity="0.8" />
          <rect x="25" y="26" width="5" height="6" fill="#FBE091" opacity="0.8" />
        </>
      )}

      {(typeId === 'textile' || typeId === 'tooling' || typeId === 'steel_mill' || typeId === 'motor_works' || typeId === 'furniture_workshop' || typeId === 'paper_mill' || typeId === 'construction_sector') && (
        <>
          <circle cx="48" cy="9" r="3.8" fill="#E6ECF0" opacity="0.65" />
          <circle cx="54" cy="7" r="2.8" fill="#F0F4F7" opacity="0.52" />
          <path d="M44 36V12h6v24z" fill="#9E4B35" stroke="#26140E" strokeWidth="0.9" />
          <rect x="43" y="11" width="8" height="2.4" fill="#E5C785" />
          <path d="M8 38V20l10 6v-6l10 6v-6l14 7v11z" fill="#B55B3D" stroke="#26150E" strokeWidth="1" />
          <rect x="12" y="29" width="5" height="5" fill="#FDE49B" stroke="#3B2412" strokeWidth="0.6" />
          <rect x="20" y="29" width="5" height="5" fill="#FDE49B" stroke="#3B2412" strokeWidth="0.6" />
          <rect x="28" y="29" width="5" height="5" fill="#FDE49B" stroke="#3B2412" strokeWidth="0.6" />
          <rect x="35" y="30" width="4.5" height="8" fill="#233240" />
        </>
      )}

      {/* Subtle brass inner vignette frame */}
      <rect x="0.75" y="0.75" width="62.5" height="46.5" fill="none" stroke="rgba(229,199,133,0.45)" strokeWidth="1.2" />
    </svg>
  );
};
