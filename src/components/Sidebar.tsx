import { BarChart2, Bookmark, Layers, PlaySquare, Plus, RotateCcw } from 'lucide-react';
import type { FilterKey, ViewMode } from '../types';
import { MOODS } from '../utils/thoughts';

interface SidebarProps {
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
  onOpenComposer: () => void;
  countsByFilter: Record<FilterKey, number>;
  pollCount: number;
  reportedCount: number;
  onRestoreReported: () => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  activeFilter,
  onSelectFilter,
  onOpenComposer,
  countsByFilter,
  pollCount,
  reportedCount,
  onRestoreReported,
}: SidebarProps) {
  const navItems: ReadonlyArray<{
    key: ViewMode;
    label: string;
    icon: typeof Layers;
    meta?: number;
  }> = [
    { key: 'posts', label: 'Posts', icon: Layers, meta: countsByFilter.all },
    { key: 'polls', label: 'Polls', icon: BarChart2, meta: pollCount },
    { key: 'reels', label: 'Reels', icon: PlaySquare },
    { key: 'my', label: 'My', icon: Bookmark },
  ];

  return (
    <aside
      aria-label="AnonNotes navigation"
      className="hidden lg:flex lg:flex-col lg:justify-between w-[248px] shrink-0 sticky top-0 h-screen border-r border-[#262629] bg-[#0B0B0C] px-5 py-7 overflow-y-auto"
    >
      <div className="flex flex-col">
        {/* Brand lockup */}
        <div className="px-2">
          <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-[#F2F2F2] leading-none">
            AnonNotes
          </h1>
          <div className="mt-2.5 flex items-center gap-2 text-[12px] text-[#8A8A8E]">
            <span
              className="live-dot inline-block w-1.5 h-1.5 rounded-full bg-[#4ADE80]"
              aria-hidden="true"
            />
            <span>live thoughts</span>
          </div>
        </div>

        {/* Primary composer action */}
        <button
          type="button"
          onClick={onOpenComposer}
          className="mt-7 w-full h-11 rounded-xl bg-[#F2F2F2] text-[#0B0B0C] hover:bg-white text-[14px] font-medium flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          <span className="whitespace-nowrap">Write a Thought</span>
        </button>

        {/* Primary 4-tab nav */}
        <nav aria-label="Primary navigation" className="mt-6 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectView(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full h-10 px-3 rounded-lg flex items-center justify-between text-[13.5px] transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#141416] text-[#F2F2F2] border border-[#262629] font-medium'
                    : 'text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#141416]/60 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {typeof item.meta === 'number' && (
                  <span className="tabular-nums text-[12px] text-[#5C5C62]">
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Mood filters */}
        <div className="mt-6 pt-5 border-t border-[#262629]/70">
          <span className="block px-3 mb-2 text-[11.5px] font-medium text-[#5C5C62]">
            Moods
          </span>
          <nav aria-label="Mood filters" className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectFilter('all');
                onSelectView('posts');
              }}
              aria-pressed={activeView === 'posts' && activeFilter === 'all'}
              className={`w-full h-9 px-3 rounded-lg flex items-center justify-between text-[13px] transition-colors duration-150 ${
                activeView === 'posts' && activeFilter === 'all'
                  ? 'bg-[#141416] text-[#F2F2F2] font-medium'
                  : 'text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#141416]/50'
              }`}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeView === 'posts' && activeFilter === 'all'
                      ? 'bg-[#F2F2F2]'
                      : 'bg-[#5C5C62]'
                  }`}
                  aria-hidden="true"
                />
                All
              </span>
              <span className="tabular-nums text-[11.5px] text-[#5C5C62]">
                {countsByFilter.all}
              </span>
            </button>

            {MOODS.map((mood) => {
              const isActive = activeView === 'posts' && activeFilter === mood.key;
              return (
                <button
                  key={mood.key}
                  type="button"
                  onClick={() => {
                    onSelectFilter(mood.key);
                    onSelectView('posts');
                  }}
                  aria-pressed={isActive}
                  className={`w-full h-9 px-3 rounded-lg flex items-center justify-between text-[13px] transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#141416] text-[#F2F2F2] font-medium'
                      : 'text-[#8A8A8E] hover:text-[#F2F2F2] hover:bg-[#141416]/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${mood.dotClass}`}
                      aria-hidden="true"
                    />
                    {mood.label}
                  </span>
                  <span className="tabular-nums text-[11.5px] text-[#5C5C62]">
                    {countsByFilter[mood.key]}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Quiet footer note */}
      <div className="px-2 pt-5 mt-5 border-t border-[#262629]/70 flex flex-col gap-3">
        {reportedCount > 0 && (
          <button
            type="button"
            onClick={onRestoreReported}
            className="w-fit flex items-center gap-1.5 text-[12px] text-[#8A8A8E] hover:text-[#F2F2F2] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Restore {reportedCount} hidden {reportedCount === 1 ? 'post' : 'posts'}
            </span>
          </button>
        )}
        <p className="text-[12px] leading-[1.6] text-[#5C5C62]">
          No names. No profile photos. No login. Your private activity stays on this device.
        </p>
      </div>
    </aside>
  );
}
