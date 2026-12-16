import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Boxes, RotateCcw, Satellite, Sparkles } from 'lucide-react';
import ChapterSummaryModal from '../../components/ChapterSummaryModal';
import InsightCheck from '../../components/InsightCheck';
import KnowledgeCardModal from '../../components/KnowledgeCardModal';
import MentorHintBar from '../../components/MentorHintBar';
import SegmentedControl from '../../components/SegmentedControl';
import SocraticHint, { SocraticHintPanel } from '../../components/SocraticHint';
import StudyWorkbench from '../../components/StudyWorkbench';
import { CHAPTER_BY_ID } from '../../data/chapters';
import { CARD_BY_ID } from '../../data/knowledgeCards';
import { audioEngine, sfx } from '../../engine/audio';
import {
  cubeCodewords,
  decodeHamming74,
  encodeHamming74,
  hammingDistance,
  minPairwiseDistance,
  nearestCodewords,
  PARITY_CIRCLES,
  type Bit,
} from '../../engine/dsp';
import { localMentor } from '../../mentors';
import { useGame } from '../../state/GameProvider';
import { briefFor } from '../../data/actAsks';
import type { SimulationSnapshot } from '../../types/mentor';
import type { LevelProps } from '../types';
import { useLesson } from '../useLesson';

const CHAPTER = CHAPTER_BY_ID.hamming;
const CARDS = { prep1: 'hamming-distance', prep2: 'hamming-syndrome' } as const;

const SET_A = cubeCodewords(2);
const SET_B = cubeCodewords(3);
/** 全程同一条受损码字，切换码字集时保留，便于直接对照 */
const RECEIVED = [0, 0, 1];

const SINGLE = [1, 2, 4];
const DOUBLE = [3, 5, 6];
const RESCUE_FRAMES = 2;
const DATA: Bit[] = [1, 0, 1, 1];

const CIRCLES = [
  { cx: 76, cy: 74, r: 46, color: '#2563eb', label: 'C1', lx: 30, ly: 22 },
  { cx: 124, cy: 74, r: 46, color: '#34d399', label: 'C2', lx: 170, ly: 22 },
  { cx: 100, cy: 112, r: 46, color: '#d97706', label: 'C3', lx: 100, ly: 178 },
];
const BIT_POS: Record<number, { x: number; y: number }> = {
  1: { x: 50, y: 62 },
  2: { x: 150, y: 62 },
  3: { x: 100, y: 54 },
  4: { x: 100, y: 142 },
  5: { x: 66, y: 112 },
  6: { x: 134, y: 112 },
  7: { x: 100, y: 92 },
};
const PROBE_COLUMNS = [
  [1, 1, 1, 1],
  [0, 1, 1, 0],
];

function projectVertex(b: number[]): { x: number; y: number } {
  return { x: 58 + b[0] * 68 + b[2] * 34, y: 148 - b[1] * 68 - b[2] * 26 };
}
const VERTICES: number[][] = Array.from({ length: 8 }, (_, n) => [
  (n >> 2) & 1,
  (n >> 1) & 1,
  n & 1,
]);
const EDGES: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < 8; i += 1) {
    for (let j = i + 1; j < 8; j += 1) {
      if (hammingDistance(VERTICES[i], VERTICES[j]) === 1) out.push([i, j]);
    }
  }
  return out;
})();

const CHALLENGE = {
  prep1: '同一条受损码字，两套合法码字集给出了完全不同的判决。差别到底在哪里？',
  prep2: '只有「1 的个数变成奇数」的圆才会报警。先练两题悟出规律，再去救火星图像。',
} as const;

const TITLE = {
  prep1: '4-1 · 为什么合法码字不能挤太近？',
  prep2: '4-2 · 三圆侦探与火星救援',
} as const;

export default function Ch4Hamming({ onNavigate, onAsk, onActChange }: LevelProps) {
  const lesson = useLesson('hamming', CARDS);
  const { awardEgg, state } = useGame();
  const act = lesson.act;

  const [setId, setSetId] = useState<'A' | 'B'>('A');
  const [received3, setReceived3] = useState<number[]>(RECEIVED);
  const [stage, setStage] = useState<'drill' | 'rescue'>('drill');
  const [puzzles, setPuzzles] = useState<number[]>([1, 3]);
  const [seenAmbiguous, setSeenAmbiguous] = useState(false);
  const [seenUnique, setSeenUnique] = useState(false);

  const [disc, setDisc] = useState<Bit[]>(() => encodeHamming74(DATA));
  const [fault, setFault] = useState<number | null>(null);
  const [solved2, setSolved2] = useState(0);
  const [repaired, setRepaired] = useState(0);
  const [wrongClicks, setWrongClicks] = useState(0);
  const [wrongNote, setWrongNote] = useState<string | null>(null);
  const [twoBit, setTwoBit] = useState<{ corrected: number; data: Bit[] } | null>(null);
  const [mentorLine, setMentorLine] = useState<string>(briefFor('hamming', 'prep1').opening);
  const [pulsePos, setPulsePos] = useState<number | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((t) => window.clearTimeout(t));
      pending.length = 0;
    };
  }, []);

  const codewords = setId === 'A' ? SET_A : SET_B;
  const dMin = minPairwiseDistance(codewords);
  const nearest = useMemo(
    () => (received3 ? nearestCodewords(received3, codewords) : null),
    [received3, codewords],
  );

  const decoded = useMemo(() => decodeHamming74(disc), [disc]);
  const circleOdd = PARITY_CIRCLES.map(
    (members) => members.reduce((acc, pos) => acc ^ disc[pos - 1], 0) === 1,
  );
  const dataIntact = !decoded.hadError;
  const dataMatches = decoded.data.every((b, i) => b === DATA[i]);

  useEffect(() => () => audioEngine.stopAll(), []);

  const inject = useCallback((pos: number) => {
    const base = encodeHamming74(DATA);
    const bad = [...base] as Bit[];
    bad[pos - 1] = (bad[pos - 1] ^ 1) as Bit;
    setDisc(bad);
    setFault(pos);
    setWrongNote(null);
  }, []);

  // 跨幕切换：彻底清空上一幕残留状态并刷新本幕开场启发语
  useEffect(() => {
    onActChange(act);
    setTwoBit(null);
    setWrongNote(null);
    setPulsePos(null);
    setFlash(null);
    setStage('drill');
    setSolved2(0);
    setRepaired(0);
    setWrongClicks(0);
    setMentorLine(briefFor('hamming', act).opening);
    localMentor.resetReactions('hamming');
    setDisc(encodeHamming74(DATA));
    setFault(null);
    if (act === 'prep1') {
      setReceived3(RECEIVED);
      setSeenAmbiguous(false);
      setSeenUnique(false);
    }
  }, [act, onActChange]);

  // 逐题/逐帧注入新故障（不清空刚刚的修复确认）
  useEffect(() => {
    if (act !== 'prep2') return;
    if (stage === 'drill' && solved2 < puzzles.length) inject(puzzles[solved2]);
    if (stage === 'rescue' && repaired < RESCUE_FRAMES && !twoBit) {
      inject(repaired === 0 ? 6 : 7);
    }
  }, [act, stage, solved2, puzzles, repaired, twoBit, inject]);

  useEffect(() => {
    if (act !== 'prep1' || !nearest) return;
    if (setId === 'A' && !nearest.unique) setSeenAmbiguous(true);
    if (setId === 'B' && nearest.unique && nearest.distance === 1) setSeenUnique(true);
  }, [act, nearest, setId]);

  const snapshot: SimulationSnapshot = {
    chapterId: 'hamming',
    stage: act,
    params: { setId },
    metrics: {
      ambiguous: Boolean(nearest && !nearest.unique),
      uniqueNearest: Boolean(nearest && nearest.unique && nearest.distance === 1),
      wrongClicks,
      repaired: stage === 'rescue' ? repaired : solved2,
      twoBitDemo: Boolean(twoBit),
      dMin,
    },
    bossCleared: act === 'prep2' && stage === 'rescue' && repaired >= RESCUE_FRAMES,
  };
  const signature = JSON.stringify([act, snapshot.params, snapshot.metrics]);

  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => {
      void localMentor.reactToState(snapshot).then((m) => {
        if (alive && m) setMentorLine(m.text);
      });
    }, 500);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
    // signature 是 params/metrics 的稳定序列化，避免每帧刷新导师
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const clickBit = (pos: number): void => {
    if (fault === null || twoBit) return;
    setPulsePos(pos);
    later(() => setPulsePos((p) => (p === pos ? null : p)), 320);
    if (pos !== fault) {
      setWrongClicks((n) => n + 1);
      const inOdd = CIRCLES.filter((_, i) => circleOdd[i] && PARITY_CIRCLES[i].includes(pos));
      const inEven = CIRCLES.filter((_, i) => !circleOdd[i] && PARITY_CIRCLES[i].includes(pos));
      setWrongNote(
        inEven.length > 0
          ? `这个位置落在 ${inEven.map((c) => c.label).join(' / ')} 里，而这些圆是正常的绿灯——绿灯说明它没问题。再看看红圆的交集。`
          : inOdd.length === 0
            ? '这个位置不在任何红圆里，改它不会让任何一个圆恢复偶数。'
            : `它只在 ${inOdd.map((c) => c.label).join(' / ')} 里，可报警的圆不止这些。要同时解释所有红圆才行。`,
      );
      sfx.tick();
      return;
    }
    const repairedWord = disc.map((b, i) => (i === pos - 1 ? ((b ^ 1) as Bit) : b)) as Bit[];
    setDisc(repairedWord);
    setFault(null);
    setWrongNote(null);
    setFlash(decodeHamming74(repairedWord).data.join(''));
    later(() => setFlash(null), 1600);
    sfx.lockIn();
    if (stage === 'drill') {
      setSolved2((n) => n + 1);
    } else {
      const next = repaired + 1;
      setRepaired(next);
      if (next >= RESCUE_FRAMES && wrongClicks === 0) awardEgg('zero-error-defuser');
    }
  };

  const runTwoBitDemo = (): void => {
    const base = encodeHamming74(DATA);
    const bad = [...base] as Bit[];
    bad[0] = (bad[0] ^ 1) as Bit;
    bad[1] = (bad[1] ^ 1) as Bit;
    const result = decodeHamming74(bad);
    setDisc(result.corrected);
    setFault(null);
    setTwoBit({ corrected: result.errorPos1Based, data: result.data });
    sfx.tick();
  };

  const resetAct = (): void => {
    sfx.tick();
    lesson.resetAct();
    setWrongNote(null);
    setTwoBit(null);
    setWrongClicks(0);
    if (act === 'prep1') {
      setReceived3(RECEIVED);
      setSetId('A');
      setSeenAmbiguous(false);
      setSeenUnique(false);
    } else {
      // 重来时随机抽选不同位置，避免死记顺序
      const single = SINGLE[Math.floor(Math.random() * SINGLE.length)];
      const double = DOUBLE[Math.floor(Math.random() * DOUBLE.length)];
      setPuzzles([single, double]);
      setStage('drill');
      setSolved2(0);
      setRepaired(0);
      inject(single);
    }
  };

  /* ── 主舞台 ─────────────────────────────────── */

  const cubeStage = (
    <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="relative h-[250px] rounded-xl border border-hairline bg-canvas lg:h-[285px]">
        <svg viewBox="0 0 210 190" className="h-full w-full" role="group" aria-label="3 比特码字立方体">
          {EDGES.map(([i, j]) => {
            const a = projectVertex(VERTICES[i]);
            const b = projectVertex(VERTICES[j]);
            const back = VERTICES[i][2] === 1 && VERTICES[j][2] === 1;
            return (
              <line
                key={`${i}-${j}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={back ? 'rgba(148,163,184,0.26)' : 'rgba(148,163,184,0.5)'}
                strokeWidth={back ? 1 : 1.4}
                strokeDasharray={VERTICES[i][2] !== VERTICES[j][2] ? '3 3' : undefined}
              />
            );
          })}
          {nearest
            ? nearest.words.map((w) => {
                const from = projectVertex(received3);
                const to = projectVertex(w);
                const good = nearest.unique;
                const color = good ? '#34d399' : '#fb7185';
                return (
                  <line
                    key={`link-${w.join('')}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={color}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 8px ${color})` }}
                  />
                );
              })
            : null}
          {VERTICES.map((v, i) => {
            const p = projectVertex(v);
            const legal = codewords.some((w) => hammingDistance(w, v) === 0);
            const isReceived = received3 !== null && hammingDistance(v, received3) === 0;
            return (
              <g
                key={i}
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => {
                  setReceived3(v);
                  sfx.tick();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setReceived3(v);
                    sfx.tick();
                  }
                }}
                aria-label={`顶点 ${v.join('')}${legal ? '，合法码字' : ''}`}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="13"
                  fill={legal ? 'rgba(52,211,153,0.14)' : '#0e1626'}
                  stroke={isReceived ? '#38bdf8' : legal ? '#34d399' : 'rgba(148,163,184,0.4)'}
                  strokeWidth={isReceived ? 2.6 : 1.5}
                  style={{
                    filter: isReceived
                      ? 'drop-shadow(0 0 7px rgba(56,189,248,0.85))'
                      : legal
                        ? 'drop-shadow(0 0 5px rgba(52,211,153,0.55))'
                        : undefined,
                  }}
                />
                <text
                  x={p.x}
                  y={p.y + 3.6}
                  textAnchor="middle"
                  fill={legal ? '#a7f3d0' : '#a6b4cc'}
                  style={{ font: '700 10px ui-monospace, monospace' }}
                >
                  {v.join('')}
                </text>
              </g>
            );
          })}
        </svg>
        <span className="label-micro pointer-events-none absolute left-3 top-2.5 flex items-center gap-1.5">
          <Boxes size={11} strokeWidth={1.75} />
          绿圈 = 合法码字 · 蓝圈 = 收到的 {received3.join('')}
        </span>
        <span
          className="readout pointer-events-none absolute bottom-2 left-3 text-[10.5px] font-semibold"
          style={{ color: nearest?.unique ? '#34d399' : '#fb7185' }}
        >
          {nearest?.unique
            ? `仅差 ${nearest.distance} 步 · 唯一还原！`
            : `${nearest?.words.length ?? 0} 个并列 ${nearest?.distance ?? 0} 步 · 分不清！`}
        </span>
      </div>

      <div className="flex flex-col rounded-xl border border-hairline bg-surface p-3 lg:h-[285px]">
        <div className="label-micro mb-2">收到码字到各合法码字的步数</div>
        {received3 === null ? (
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            点一个顶点，或按「接收一个受损码字」，看看接收机会怎么判决。
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              {codewords.map((w) => {
                const d = hammingDistance(w, received3);
                const best = nearest !== null && d === nearest.distance;
                return (
                  <div
                    key={w.join('')}
                    className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5"
                    style={{
                      borderColor: best ? 'rgba(56,189,248,0.45)' : 'var(--border-hairline)',
                      background: best ? 'rgba(56,189,248,0.08)' : 'transparent',
                    }}
                  >
                    <span className="readout text-[12.5px] font-bold text-ink-primary">
                      {w.join('')}
                    </span>
                    <span className="readout ml-auto text-[12px] text-ink-secondary">{d} 步</span>
                  </div>
                );
              })}
            </div>
            <p
              className="mt-2.5 rounded-lg px-2.5 py-2 text-[12.5px] leading-relaxed"
              style={{
                background: nearest?.unique ? 'rgba(52,211,153,0.1)' : 'rgba(251,113,133,0.1)',
                color: nearest?.unique ? '#a7f3d0' : '#fecdd3',
              }}
            >
              {nearest?.unique
                ? `只有一个码字离得最近 → 接收机可以唯一判回 ${nearest.words[0].join('')}`
                : `${nearest?.words.length ?? 0} 个合法码字并列最近 → 接收机无法判决`}
            </p>
          </>
        )}
        <div className="readout mt-2.5 border-t border-hairline pt-2 text-[11px] text-ink-muted">
          本码字集最小距离 d_min = {dMin} · 合法码字 {codewords.length} 个
        </div>
      </div>
    </div>
  );

  const discStage = (
    <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="overflow-hidden rounded-xl border border-hairline bg-canvas">
        <div className="border-b border-hairline bg-subtle/60 px-3 py-1.5 text-center">
          <span className="text-[12px] font-semibold text-ink-primary">
            每个圆内「1」的个数必须是偶数
          </span>
        </div>
        <div className="h-[250px] lg:h-[285px]">
        <svg viewBox="0 0 200 190" className="h-full w-full" role="group" aria-label="三圆奇偶校验盘">
          {CIRCLES.map((c, i) => (
            <g key={c.label}>
              <circle
                cx={c.cx}
                cy={c.cy}
                r={c.r}
                fill={circleOdd[i] ? 'rgba(251,113,133,0.09)' : `${c.color}14`}
                stroke={circleOdd[i] ? '#fb7185' : c.color}
                strokeWidth={circleOdd[i] ? 2.2 : 1.6}
                strokeOpacity={circleOdd[i] ? 0.95 : 0.7}
                style={{
                  filter: circleOdd[i]
                    ? 'drop-shadow(0 0 8px rgba(251,113,133,0.7))'
                    : `drop-shadow(0 0 5px ${c.color}66)`,
                }}
              />
              <text
                x={c.lx}
                y={c.ly}
                textAnchor="middle"
                fill={circleOdd[i] ? '#fb7185' : '#34d399'}
                style={{ font: '700 9px ui-monospace, monospace' }}
              >
                {c.label} {circleOdd[i] ? '奇数·出错' : '偶数·正常'}
              </text>
            </g>
          ))}
          {[1, 2, 3, 4, 5, 6, 7].map((pos) => {
            const p = BIT_POS[pos];
            const value = disc[pos - 1];
            return (
              <g
                key={pos}
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => clickBit(pos)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') clickBit(pos);
                }}
                aria-label={`第 ${pos} 位，当前值 ${value}`}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={pulsePos === pos ? 14 : 12}
                  fill="#0e1626"
                  stroke={value ? '#38bdf8' : 'rgba(148,163,184,0.42)'}
                  strokeWidth={value ? 2.2 : 1.4}
                  style={{
                    transition: 'r 160ms cubic-bezier(0.22,1,0.36,1)',
                    filter:
                      pulsePos === pos
                        ? 'drop-shadow(0 0 12px rgba(56,189,248,0.95))'
                        : value
                          ? 'drop-shadow(0 0 6px rgba(56,189,248,0.6))'
                          : undefined,
                  }}
                />
                <text
                  x={p.x}
                  y={p.y + 3.6}
                  textAnchor="middle"
                  fill={value ? '#e0f2fe' : '#6c7d9b'}
                  style={{ font: '700 11px ui-monospace, monospace' }}
                >
                  {value}
                </text>
                <text
                  x={pos === 3 ? p.x + 15 : p.x}
                  y={pos === 3 ? p.y - 9 : p.y - 15}
                  textAnchor="middle"
                  fill="#6c7d9b"
                  style={{ font: '500 7px ui-monospace, monospace' }}
                >
                  {pos}
                </text>
              </g>
            );
          })}
        </svg>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="rounded-xl border border-hairline bg-surface p-3">
          <div className="label-micro mb-2 flex items-center gap-1.5">
            <Satellite size={11} strokeWidth={1.75} />
            火星探测器图像
          </div>
          <div className="flex gap-1.5">
            {PROBE_COLUMNS.map((col, ci) => (
              <div key={ci} className="flex flex-col gap-1.5">
                {col.map((cell, ri) => {
                  const lit = stage === 'rescue' && repaired > ci && cell === 1;
                  return (
                    <span
                      key={ri}
                      className="h-4 w-4 rounded-[3px] transition-colors duration-300"
                      style={{ background: lit ? '#a78bfa' : 'rgba(148,163,184,0.12)', boxShadow: lit ? '0 0 10px rgba(167,139,250,0.75)' : 'none' }}
                    />
                  );
                })}
              </div>
            ))}
            <div className="ml-2 min-w-0 flex-1">
              <p className="readout text-[11px] text-ink-secondary">
                {stage === 'rescue' ? `已修复 ${repaired}/${RESCUE_FRAMES} 帧` : `训练 ${solved2}/${puzzles.length} 题`}
              </p>
              <p className="mt-1 text-[11.5px] leading-snug text-ink-muted">
                {stage === 'rescue' ? '每救回一帧，就点亮一列像素。' : '连对两题，顿悟后进入火星救援。'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-3">
          <div className="label-micro mb-1.5">原始数据位（实战中锁定，不可误触）</div>
          <div className="readout text-[15px] font-bold tracking-[0.2em] text-ink-primary">
            {DATA.join(' ')}
          </div>
          <p
            className="mt-1.5 text-[11.5px] leading-snug"
            style={{ color: dataIntact ? '#34d399' : '#fb7185' }}
          >
            {dataIntact
              ? '三个圆全为偶数：译码器认为没有错误'
              : '有圆报警：译码器检出了错误，等待你定位受损比特'}
          </p>
          {flash !== null ? (
            <p className="readout animate-fade mt-1 text-[11.5px] font-semibold leading-snug text-signal-emerald">
              本帧已修复 ✓ 译出 {flash}（与原始一致）
            </p>
          ) : fault === null ? (
            <p
              className="readout mt-1 text-[11.5px] leading-snug"
              style={{ color: dataMatches ? '#34d399' : '#fb7185' }}
            >
              实际译出 {decoded.data.join('')}
              {dataMatches ? '（与原始一致）' : '（与原始不符！）'}
            </p>
          ) : null}
        </div>

        {wrongNote ? (
          <p className="animate-rise rounded-xl border border-signal-amber/30 bg-signal-amber/6 px-3 py-2 text-[12.5px] leading-relaxed text-ink-secondary">
            {wrongNote}
          </p>
        ) : null}

        {twoBit ? (
          <div className="animate-rise rounded-xl border border-signal-crimson/35 bg-signal-crimson/5 px-3 py-2.5">
            <div className="label-micro !text-signal-crimson">2 位错边界演示</div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-primary">
              同时打翻第 1、2 位后，译码器非常自信地「纠正」了第 {twoBit.corrected} 位——
              结果数据变成了 <span className="readout font-bold">{twoBit.data.join('')}</span>，
              与原始 <span className="readout font-bold">{DATA.join('')}</span> 完全不同。
            </p>
            <p className="mt-1.5 text-[12.5px] font-semibold text-signal-crimson">
              汉明(7,4) 能纠 1 位错；遇到 2 位错，它会误纠。
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );

  /* ── 操作条 ─────────────────────────────────── */

  const card = lesson.cardId ? CARD_BY_ID[lesson.cardId] : null;
  const readyForInsight =
    act === 'prep1' ? seenAmbiguous && seenUnique : solved2 >= puzzles.length;
  const hintCard = act === 'prep1' ? CARD_BY_ID[CARDS.prep1] : CARD_BY_ID[CARDS.prep2];
  const insightCard = hintCard;
  const activeHints = act === 'prep2' && stage === 'rescue' ? hintCard.bossHints : hintCard.hints;

  const controls = (
    <div className="paper-card p-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {act === 'prep1' ? (
          <>
            <SegmentedControl
              ariaLabel="合法码字集"
              options={[
                { value: 'A', label: '码字集 甲（d=2）' },
                { value: 'B', label: '码字集 乙（d=3）' },
              ]}
              value={setId}
              onChange={setSetId}
            />
            <span className="readout text-[12px] text-ink-secondary">
              当前收到 <span className="font-bold text-signal-blue">{received3.join('')}</span>
            </span>
          </>
        ) : stage === 'rescue' && repaired >= RESCUE_FRAMES && !twoBit ? (
          <button type="button" className="btn btn-primary" onClick={runTwoBitDemo}>
            <Sparkles size={14} strokeWidth={1.75} />
            如果同时错了 2 位会怎样？
          </button>
        ) : stage === 'rescue' && twoBit ? (
          <button
            type="button"
            className="btn btn-verify"
            onClick={() => lesson.finishChapter(wrongClicks === 0 && !lesson.usedHints)}
          >
            记住这个边界，完成本章
            <ArrowRight size={14} strokeWidth={1.75} />
          </button>
        ) : (
          <span className="text-[12.5px] text-ink-secondary">
            {stage === 'drill'
              ? '直接点你推理出的那一位。点错会告诉你它落在哪些圆里。'
              : '盲测进行中：只靠红绿圆的交集判断，画面上没有任何位号答案。'}
          </span>
        )}

        <button type="button" className="btn btn-quiet" onClick={resetAct}>
          <RotateCcw size={14} strokeWidth={1.75} />
          重来
        </button>

        <div className="ml-auto">
          <SocraticHint level={lesson.hintLevel} onReveal={lesson.revealHint} />
        </div>

        {act === 'prep1' || stage === 'drill' ? (
          <button
            type="button"
            className="btn btn-verify"
            disabled={!readyForInsight}
            onClick={lesson.markReady}
            title={readyForInsight ? '进入顿悟验证' : '先完成本关的探索'}
          >
            验证我的发现
          </button>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      <StudyWorkbench
        chapter={CHAPTER}
        steps={[
          {
            id: 'prep1',
            label: '探索 1 · 码距几何',
            done: Boolean(state.cards[CARDS.prep1]),
          },
          {
            id: 'prep2',
            label: '探索 2 · 三圆侦探与火星救援',
            done: state.chapters.hamming.completed,
          },
        ]}
        activeStep={act}
        onStep={(id) => lesson.goTo(id as 'prep1' | 'prep2')}
        title={act === 'prep1' ? TITLE.prep1 : TITLE.prep2}
        challenge={act === 'prep1' ? CHALLENGE.prep1 : CHALLENGE.prep2}
        stage={act === 'prep1' ? cubeStage : discStage}
        controls={controls}
        hintPanel={<SocraticHintPanel hints={activeHints} level={lesson.hintLevel} />}
        insight={
          lesson.phase === 'insight' ? (
            <InsightCheck question={insightCard.insight} onPass={lesson.passInsight} />
          ) : null
        }
        hintBar={<MentorHintBar mentorId="hamming" message={mentorLine} onAsk={onAsk} />}
      />

      {lesson.phase === 'card' && card ? (
        <KnowledgeCardModal
          card={card}
          independent={!lesson.usedHints}
          onClose={lesson.closeCard}
          onNext={() => {
            lesson.closeCard();
            if (act === 'prep1') lesson.goTo('prep2');
            else {
              setStage('rescue');
              setRepaired(0);
              setWrongClicks(0);
            }
          }}
          nextLabel={act === 'prep1' ? '记住了，进入下一关' : '继续实战：抢救火星图像'}
        />
      ) : null}

      {lesson.summaryOpen ? (
        <ChapterSummaryModal
          chapterId="hamming"
          onClose={lesson.closeSummary}
          onNext={() => {
            lesson.closeSummary();
            onNavigate('shannon');
          }}
        />
      ) : null}
    </>
  );
}