import { BarChart2, Bookmark, Layers, PlaySquare } from 'lucide-react';
import type { ViewMode } from '../types';

interface MobileBottomNavProps {
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
}

const NAV_TABS: ReadonlyArray<{
  key: ViewMode;
  label: string;
  icon: typeof Layers;
}> = [
  { key: 'posts', label: 'Posts', icon: Layers },
  { key: 'polls', label: 'Polls', icon: BarChart2 },
  { key: 'reels', label: 'Reels', icon: PlaySquare },
  { key: 'my', label: 'My', icon: Bookmark },
];

export function MobileBottomNav({
  activeView,
  onSelectView,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[60px] bg-[#0B0B0C]/94 backdrop-blur-md border-t border-[#262629] grid grid-cols-4 items-center px-2"
    >
      {NAV_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeView === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectView(tab.key)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              isActive
                ? 'text-[#F2F2F2]'
                : 'text-[#6E6E74] hover:text-[#D4D4D8]'
            }`}
          >
            <Icon
              className={`w-[19px] h-[19px] ${isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'}`}
              aria-hidden="true"
            />
            <span className="text-[10.5px] font-medium leading-none">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
