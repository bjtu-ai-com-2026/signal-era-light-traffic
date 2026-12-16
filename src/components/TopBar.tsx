import { MessageCircleQuestion, Torus, Volume2, VolumeX, Waves } from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import { useGame } from '../state/GameProvider';
import type { Route } from '../state/useHashRoute';

export interface TopBarProps {
  route: Route;
  onNavigate: (route: Route) => void;
  onAsk: () => void;
}

export default function TopBar({ route, onNavigate, onAsk }: TopBarProps) {
  const { state, toggleMute, cardCount } = useGame();
  const inChapter = route !== 'home' && route !== 'ritual';

  return (
    <header
      className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-hairline px-3 sm:px-4"
      style={{ background: 'rgba(18,27,46,0.92)', backdropFilter: 'blur(8px)' }}
    >
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="flex shrink-0 items-center gap-1.5 rounded-lg px-1 py-1 transition-colors hover:bg-subtle sm:gap-2 sm:px-1.5"
        title="返回章节首页"
      >
        <Waves size={18} strokeWidth={1.9} className="text-signal-blue" />
        <span className="text-[13.5px] font-bold tracking-tight text-ink-primary sm:text-[14.5px]">信号纪元</span>
        <span className="readout hidden text-[11px] text-ink-muted sm:inline">Light Traffic</span>
      </button>

      <nav className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto">
        {CHAPTERS.map((c) => {
          const active = route === c.id;
          const done = state.chapters[c.id].completed;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onNavigate(c.id)}
              title={`${c.titleZh} · ${c.mentorLabel}`}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-1.5 py-1.5 text-[11.5px] font-medium transition-colors duration-150 sm:px-2 sm:text-[12px] ${
                active
                  ? 'bg-signal-blue/8 text-signal-blue'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
              }`}
            >
              <span className="readout sm:hidden">{String(c.index).padStart(2, '0')}</span>
              <span className="hidden sm:inline">{c.navLabel}</span>
              {done ? <span className="h-1.5 w-1.5 rounded-full bg-signal-emerald" /> : null}
            </button>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-1">
        <span className="readout hidden rounded-full bg-subtle px-2.5 py-1 text-[11px] text-ink-secondary lg:inline">
          知识卡 {cardCount}/10
        </span>
        <button
          type="button"
          onClick={toggleMute}
          className="rounded-lg p-2 text-ink-secondary transition-colors hover:bg-subtle"
          title={state.muted ? '开启声音' : '静音'}
          aria-pressed={!state.muted}
        >
          {state.muted ? <VolumeX size={16} strokeWidth={1.75} /> : <Volume2 size={16} strokeWidth={1.75} />}
        </button>
        {inChapter ? (
          <button
            type="button"
            onClick={onAsk}
            className="btn btn-quiet !px-2.5 !py-1.5 !text-[12px]"
            title="向大师追问"
          >
            <MessageCircleQuestion size={14} strokeWidth={1.75} />
            <span className="hidden sm:inline">向大师追问</span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onNavigate('ritual')}
          className="btn btn-quiet !px-2.5 !py-1.5 !text-[12px]"
          title="铁戒指纪念章"
        >
          <Torus size={14} strokeWidth={1.75} className="text-signal-indigo" />
          <span className="hidden md:inline">铁戒指纪念章</span>
        </button>
      </div>
    </header>
  );
}