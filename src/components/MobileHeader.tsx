export function MobileHeader() {
  return (
    <header className="lg:hidden sticky top-0 z-30 bg-[#0B0B0C]/92 backdrop-blur-md border-b border-[#262629]">
      <div className="flex items-center justify-between gap-3 px-4 h-[52px]">
        <h1 className="text-[18px] font-semibold tracking-[-0.03em] text-[#F2F2F2] whitespace-nowrap shrink-0">
          AnonNotes
        </h1>
        <div className="flex items-center gap-1.5 text-[12px] text-[#8A8A8E] whitespace-nowrap shrink-0">
          <span
            className="live-dot inline-block w-1.5 h-1.5 rounded-full bg-[#4ADE80]"
            aria-hidden="true"
          />
          <span>live thoughts</span>
        </div>
      </div>
    </header>
  );
}
