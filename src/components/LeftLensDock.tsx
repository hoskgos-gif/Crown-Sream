import React from 'react';
import {
  Landmark,
  Coins,
  Factory,
  Scale,
  Users,
  Lightbulb,
  Swords,
  ScrollText,
} from 'lucide-react';
import { t } from '../data/i18n';
import { ActiveTab, Language } from '../types/game';

interface LeftLensDockProps {
  language: Language;
  activeTab: ActiveTab;
  panelOpen: boolean;
  onSelectTab: (tab: ActiveTab) => void;
}

const NAV_ITEMS: { id: ActiveTab; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', icon: ScrollText },
  { id: 'politics', icon: Landmark },
  { id: 'budget', icon: Coins },
  { id: 'buildings', icon: Factory },
  { id: 'market', icon: Scale },
  { id: 'pops', icon: Users },
  { id: 'technology', icon: Lightbulb },
  { id: 'diplomacy', icon: Swords },
];

export const LeftLensDock: React.FC<LeftLensDockProps> = ({
  language,
  activeTab,
  panelOpen,
  onSelectTab,
}) => {
  const copy = t(language);

  return (
    <aside className="w-16 lg:w-20 bg-[#11171F] border-e border-[#C8A45D]/20 flex flex-col items-center py-3 gap-1.5 shrink-0 z-20 overflow-y-auto">
      {NAV_ITEMS.map(({ id, icon: Icon }) => {
        const isActive = panelOpen && activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`w-14 lg:w-[70px] py-2.5 px-1 rounded-md flex flex-col items-center justify-center gap-1 transition-colors ${
              isActive
                ? 'bg-[#C8A45D]/20 border border-[#C8A45D]/60 text-[#F0D594]'
                : 'text-[#9AA5B4] hover:text-[#EAE4D6] hover:bg-white/5 border border-transparent'
            }`}
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight text-center font-medium whitespace-normal break-normal">
              {copy.tabs[id]}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
