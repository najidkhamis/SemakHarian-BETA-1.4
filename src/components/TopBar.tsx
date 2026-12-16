import { ArrowLeft } from 'lucide-react';

interface TopBarProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightLabel?: string;
  onRightAction?: () => void;
  rightIsStaticBadge?: boolean;
}

export function TopBar({
  title = 'SemakHarian',
  showBack = false,
  onBack,
  rightLabel = 'Tukar Mod',
  onRightAction,
  rightIsStaticBadge = false,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 w-full bg-surface/95 backdrop-blur-md border-b border-outline-variant/60">
      <div className="flex justify-between items-center gap-4 w-full px-5 max-w-5xl mx-auto h-14">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali"
              className="w-11 h-11 -ml-2.5 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface active:scale-95 transition-all duration-150 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <span className="font-display text-lg font-bold tracking-tight text-on-surface truncate">
            {title}
          </span>
        </div>

        {rightLabel && (
          rightIsStaticBadge || !onRightAction ? (
            <span className="text-sm font-medium text-primary whitespace-nowrap shrink-0">
              {rightLabel}
            </span>
          ) : (
            <button
              type="button"
              onClick={onRightAction}
              className="min-h-[44px] px-3 py-2 -mr-2 rounded-lg text-sm font-medium text-primary hover:bg-surface-container-low active:scale-95 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {rightLabel}
            </button>
          )
        )}
      </div>
    </header>
  );
}
