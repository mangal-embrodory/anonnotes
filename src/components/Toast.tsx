interface ToastProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
}

export function Toast({ message, actionLabel, onAction, onDismiss }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-7 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)]"
    >
      <div className="animate-modal-in flex items-center gap-3 rounded-xl bg-[#1A1A1D] border border-[#323236] px-4 py-3 text-[13px] text-[#F2F2F2]">
        <span className="truncate">{message}</span>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={() => {
              onAction();
              onDismiss();
            }}
            className="font-medium text-[#F2F2F2] underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
