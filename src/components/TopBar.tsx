import type { NavSection } from '../types';

interface TopBarProps {
  mode: 'landing' | 'setup' | 'workspace';
  activeSection?: NavSection;
  onSelectSection?: (section: NavSection) => void;
  onPrimaryAction: () => void;
  primaryLabel: string;
  isBusy?: boolean;
}

export function TopBar({
  mode,
  activeSection = 'today',
  onSelectSection,
  onPrimaryAction,
  primaryLabel,
  isBusy = false,
}: TopBarProps) {
  const navItems: { id: NavSection; label: string }[] = [
    { id: 'today', label: '오늘 공책' },
    { id: 'pomodoro', label: '뽀모도로' },
    { id: 'weekly', label: '주간 기록' },
    { id: 'settings', label: '가족 설정' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F7F7F5]/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            if (mode === 'workspace' && onSelectSection) {
              e.preventDefault();
              onSelectSection('today');
            }
          }}
          className="text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
        >
          하루공책
        </a>

        {mode === 'workspace' && onSelectSection ? (
          <nav
            aria-label="주요 메뉴"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-blue-800 border-blue-800 font-semibold'
                      : 'text-zinc-600 border-transparent hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : mode === 'landing' ? (
          <nav
            aria-label="기능 안내"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
          >
            <a
              href="#features"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              공부 계획
            </a>
            <a
              href="#features"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              공부 시간 기록
            </a>
            <a
              href="#features"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              뽀모도로 타이머
            </a>
            <a
              href="#features"
              className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              엄마·아이 연결
            </a>
          </nav>
        ) : (
          <div className="hidden md:block" />
        )}

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={onPrimaryAction}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {primaryLabel}
          </button>
        </div>
      </div>

      {mode === 'workspace' && onSelectSection && (
        <nav
          aria-label="모바일 메뉴"
          className="md:hidden border-t border-zinc-200 bg-white px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
