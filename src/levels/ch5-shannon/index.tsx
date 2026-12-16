import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins, RotateCcw, TriangleAlert } from 'lucide-react';
import ChapterSummaryModal from '../../components/ChapterSummaryModal';
import ControlSlider from '../../components/ControlSlider';
import InsightCheck from '../../components/InsightCheck';
import KnowledgeCardModal from '../../components/KnowledgeCardModal';
import MentorHintBar from '../../components/MentorHintBar';
import OscilloscopeCanvas from '../../components/OscilloscopeCanvas';
import SocraticHint, { SocraticHintPanel } from '../../components/SocraticHint';
import StudyWorkbench from '../../components/StudyWorkbench';
import { CHAPTER_BY_ID } from '../../data/chapters';
import { CARD_BY_ID } from '../../data/knowledgeCards';
import { audioEngine, sfx } from '../../engine/audio';
import {
  binaryEntropy,
  capacityAsymptote,
  clamp,
  shannonCapacityFromPower,
} from '../../engine/dsp';
import {
  drawDashedPath,
  drawGlowDot,
  drawPhosphorPath,
  drawReadout,
  drawScopeText,
  fillUnderCurve,
  plotBox,
  readoutBottomY,
  readoutTopY,
  SCOPE_COLORS,
} from '../../engine/scope';
import { localMentor } from '../../mentors';
import { useGame } from '../../state/GameProvider';
import { briefFor } from '../../data/actAsks';
import type { SimulationSnapshot } from '../../types/mentor';
import type { LevelProps } from '../types';
import { useLesson } from '../useLesson';
import { buildTossRecord, classifyToss, type TossRecord } from '../tossRecord';

const CHAPTER = CHAPTER_BY_ID.shannon;
const CARDS = { prep1: 'entropy-huffman', prep2: 'shannon-limit' } as const;
const N0 = 1;
const WALL_POWER = 12;
const TARGET_LINE = 20;
const TASK_RATE = 24;
const B_BUDGET = 25;
const P_BUDGET = 30;

const TITLE = {
  prep1: '5-1 · 猜硬币与惊讶度',
  prep2: '5-2 · 无限带宽陷阱',
  boss: '5-3 · 带宽与功率的真实权衡',
} as const;

const CHALLENGE = {
  prep1: '把硬币拉到 0.50 附近抛 20 次，再拉到 0.90 或 0.10 抛 20 次，对比两次的惊讶度。',
  prep2: '拼命向右拉带宽，看曲线到底能不能越过那条目标虚线。',
  boss: '看清两条预算红线，亲手配出能可靠回传目标速率的合法组合。',
} as const;

function UnicycleShannon() {
  return (
    <div className="animate-ride pointer-events-none absolute bottom-8 left-0 z-10">
      <svg width="128" height="106" viewBox="0 0 132 112" aria-hidden="true">
        <g
          fill="none"
          stroke="#a78bfa"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 0 8px rgba(167,139,250,0.8))' }}
        >
          <circle cx="66" cy="92" r="16" />
          <path d="M66 76v-14 M58 62h16" />
          <path d="M66 92l10-10 M66 92l-10 10" strokeOpacity="0.5" strokeWidth="1.2" />
          <path d="M66 62V44 M66 48l-12-8 M66 48l12-8" />
          <circle cx="66" cy="36" r="8" />
        </g>
        <g fill="#34d399" style={{ filter: 'drop-shadow(0 0 8px rgba(52,211,153,0.9))' }}>
          <circle cx="44" cy="30" r="4.5" />
          <circle cx="66" cy="18" r="4.5" />
          <circle cx="88" cy="30" r="4.5" />
        </g>
        <text
          x="66"
          y="110"
          textAnchor="middle"
          fill="#f59e0b"
          style={{ font: '700 9px ui-monospace, monospace', letterSpacing: '1px' }}
        >
          SHANNON SAYS NO
        </text>
      </svg>
    </div>
  );
}

export default function Ch5Shannon({ onNavigate, onAsk, onActChange }: LevelProps) {
  const lesson = useLesson('shannon', CARDS);
  const { state, awardEgg } = useGame();
  const act = lesson.act;

  const [coin, setCoin] = useState(0.5);

  const [tossFair, setTossFair] = useState<TossRecord | null>(null);
  const [tossBias, setTossBias] = useState<TossRecord | null>(null);
  const [tossNote, setTossNote] = useState<string | null>(null);
  const [wallB, setWallB] = useState(4);
  const [askedWhy, setAskedWhy] = useState(false);
  const [B, setB] = useState(8);
  const [P, setP] = useState(12);
  const [riding, setRiding] = useState(false);
  const rideTimer = useRef<number | null>(null);
  const [mentorLine, setMentorLine] = useState<string>(briefFor('shannon', 'prep1').opening);

  const entropy = binaryEntropy(coin);
  const coinReady = tossFair !== null && tossBias !== null;

  const wallC = shannonCapacityFromPower(wallB, WALL_POWER, N0);
  const ceiling = capacityAsymptote(WALL_POWER, N0);
  const wallReady = wallB >= 40 && askedWhy;

  const capacity = shannonCapacityFromPower(B, P, N0);
  const bossReady = capacity >= TASK_RATE && B <= B_BUDGET && P <= P_BUDGET;

  useEffect(() => {
    onActChange(act);
    setMentorLine(briefFor('shannon', act).opening);
    localMentor.resetReactions('shannon');
    audioEngine.stopAll();
    setRiding(false);
    if (act === 'prep1') {
      setCoin(0.5);
      setTossFair(null);
      setTossBias(null);
      setTossNote(null);
    }
    if (act === 'prep2') {
      setWallB(4);
      setAskedWhy(false);
    }
    if (act === 'boss') {
      setB(8);
      setP(12);
    }
  }, [act, onActChange]);

  useEffect(() => {
    return () => {
      audioEngine.stopAll();
      if (rideTimer.current !== null) window.clearTimeout(rideTimer.current);
    };
  }, []);

  const toss = (): void => {
    const results = Array.from({ length: 20 }, () => (Math.random() < coin ? 1 : 0));
    const record = buildTossRecord(coin, results);
    const slot = classifyToss(coin);
    if (slot === 'fair') {
      setTossFair(record);
      setTossNote(null);
      sfx.combo(3);
    } else if (slot === 'biased') {
      setTossBias(record);
      setTossNote(null);
      sfx.combo(1);
    } else {
      setTossNote('试试把 p 拉到 0.50 附近，或拉到 0.90 / 0.10 两端，对比才明显！');
      sfx.tick();
    }
  };

  const overclock = useCallback(() => {
    setRiding(true);
    sfx.combo(1);
    awardEgg('unicycle-stopper');
    setMentorLine('嘀嘀——独轮车紧急刹车！这堵墙不是工程没做到位，它就写在物理里。');
    if (rideTimer.current !== null) window.clearTimeout(rideTimer.current);
    rideTimer.current = window.setTimeout(() => setRiding(false), 1900);
  }, [awardEgg]);

  const snapshot: SimulationSnapshot = {
    chapterId: 'shannon',
    stage: act,
    params: { p: coin, bandwidth: act === 'prep2' ? wallB : B, power: P },
    metrics: {
      entropy,
      capacity: act === 'prep2' ? wallC : capacity,
      nearPowerLimit: act === 'prep2' && wallB > 30,
      exceedsShannonLimit: riding,
    },
    bossCleared: act === 'boss' && bossReady,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  /* ── 绘图 ───────────────────────────────── */

  const drawEntropy = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number) => {
      const box = plotBox(w, hgt, 34, 14);
      const xOf = (p: number): number => box.x0 + p * box.w;
      const yOf = (v: number): number => box.y0 + (1 - v) * box.h;
      const pts: { x: number; y: number }[] = [];
      for (let p = 0; p <= 1.0001; p += 0.01) pts.push({ x: xOf(p), y: yOf(binaryEntropy(p)) });
      fillUnderCurve(ctx, pts, box.y1, SCOPE_COLORS.violet, 0.12);
      drawPhosphorPath(ctx, pts, SCOPE_COLORS.violet);
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(1) },
          { x: box.x1, y: yOf(1) },
        ],
        SCOPE_COLORS.emerald,
        1.2,
      );
      drawGlowDot(ctx, xOf(coin), yOf(entropy), 4.2, SCOPE_COLORS.amber);
      drawScopeText(ctx, '1.0', box.x0 - 7, box.y0 + 12, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, '0', box.x0 - 7, box.y1 - 5, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, 'p 0', box.x0, box.y1 - 4, SCOPE_COLORS.axisText, 9);
      drawScopeText(ctx, '1', box.x1, box.y1 - 4, SCOPE_COLORS.axisText, 9, 'right');
      drawReadout(
        ctx,
        `H(p) = ${entropy.toFixed(3)} bit`,
        w - 14,
        readoutTopY,
        SCOPE_COLORS.violet,
        'right',
      );
    },
    [coin, entropy],
  );

  const drawWall = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number, time: number) => {
      const box = plotBox(w, hgt, 36, 14);
      const xOf = (b: number): number => box.x0 + (b / 60) * box.w;
      const yOf = (r: number): number => box.y0 + ((24 - r) / 24) * box.h;
      const curve: { x: number; y: number }[] = [];
      for (let b = 0.5; b <= 60.0001; b += 0.4) {
        curve.push({ x: xOf(b), y: yOf(clamp(shannonCapacityFromPower(b, WALL_POWER, N0), 0, 24)) });
      }
      fillUnderCurve(ctx, curve, box.y1, SCOPE_COLORS.blue, 0.1);
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(ceiling) },
          { x: box.x1, y: yOf(ceiling) },
        ],
        SCOPE_COLORS.crimson,
        1.5,
      );
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(TARGET_LINE) },
          { x: box.x1, y: yOf(TARGET_LINE) },
        ],
        SCOPE_COLORS.amber,
        1.5,
      );
      drawPhosphorPath(ctx, curve, SCOPE_COLORS.blue);
      drawGlowDot(
        ctx,
        xOf(wallB),
        yOf(clamp(wallC, 0, 24)),
        4.2 + Math.sin(time * 3) * 0.5,
        SCOPE_COLORS.amber,
      );
      drawScopeText(ctx, '24', box.x0 - 7, box.y0 + 12, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, '0', box.x0 - 7, box.y1 - 5, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, 'B 0', box.x0, box.y1 - 4, SCOPE_COLORS.axisText, 9);
      drawScopeText(ctx, '60 kHz', box.x1, box.y1 - 4, SCOPE_COLORS.axisText, 9, 'right');
      drawReadout(ctx, `目标 ${TARGET_LINE} kbps`, box.x0 + 24, yOf(TARGET_LINE) - 12, SCOPE_COLORS.amber);
      drawReadout(
        ctx,
        `物理天花板 ${ceiling.toFixed(2)} kbps`,
        w - 14,
        yOf(ceiling) - 12,
        SCOPE_COLORS.crimson,
        'right',
      );
      drawReadout(
        ctx,
        `C = ${wallC.toFixed(2)} kbps`,
        w - 14,
        readoutBottomY(hgt),
        SCOPE_COLORS.blue,
        'right',
      );
    },
    [ceiling, wallB, wallC],
  );

  const drawBudget = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number, time: number) => {
      const box = plotBox(w, hgt, 36, 14);
      const xOf = (b: number): number => box.x0 + (b / 40) * box.w;
      const yOf = (r: number): number => box.y0 + ((40 - r) / 40) * box.h;
      const curve: { x: number; y: number }[] = [];
      for (let b = 0.4; b <= 40.0001; b += 0.4) {
        curve.push({ x: xOf(b), y: yOf(clamp(shannonCapacityFromPower(b, P, N0), 0, 40)) });
      }
      fillUnderCurve(ctx, curve, box.y1, SCOPE_COLORS.emerald, 0.1);
      drawPhosphorPath(ctx, curve, SCOPE_COLORS.emerald);
      ctx.save();
      ctx.fillStyle = 'rgba(251,113,133,0.08)';
      ctx.fillRect(xOf(B_BUDGET), box.y0, box.x1 - xOf(B_BUDGET), box.h);
      ctx.restore();
      drawDashedPath(
        ctx,
        [
          { x: xOf(B_BUDGET), y: box.y0 },
          { x: xOf(B_BUDGET), y: box.y1 },
        ],
        SCOPE_COLORS.crimson,
        1.5,
      );
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(TASK_RATE) },
          { x: box.x1, y: yOf(TASK_RATE) },
        ],
        SCOPE_COLORS.amber,
        1.5,
      );
      drawGlowDot(
        ctx,
        xOf(B),
        yOf(clamp(capacity, 0, 40)),
        4.6 + Math.sin(time * 3) * 0.6,
        bossReady ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
      );
      drawScopeText(ctx, '40', box.x0 - 7, box.y0 + 12, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, '0', box.x0 - 7, box.y1 - 5, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, 'B 0', box.x0, box.y1 - 4, SCOPE_COLORS.axisText, 9);
      drawScopeText(ctx, '40 kHz', box.x1, box.y1 - 4, SCOPE_COLORS.axisText, 9, 'right');
      drawReadout(
        ctx,
        `带宽红线 ${B_BUDGET} kHz`,
        xOf(B_BUDGET) + 6,
        readoutTopY,
        SCOPE_COLORS.crimson,
      );
      drawReadout(
        ctx,
        `回传目标 ${TASK_RATE} kbps`,
        box.x0 + 24,
        yOf(TASK_RATE) - 12,
        SCOPE_COLORS.amber,
      );
      drawReadout(
        ctx,
        `C = ${capacity.toFixed(2)} kbps`,
        w - 14,
        readoutBottomY(hgt),
        bossReady ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        'right',
      );
    },
    [B, P, bossReady, capacity],
  );

  /* ── 控件 ───────────────────────────────── */

  const hintCard = act === 'prep1' ? CARD_BY_ID[CARDS.prep1] : CARD_BY_ID[CARDS.prep2];
  const card = lesson.cardId ? CARD_BY_ID[lesson.cardId] : null;
  const ready = act === 'prep1' ? coinReady : act === 'prep2' ? wallReady : bossReady;
  const activeHints = act === 'boss' ? hintCard.bossHints : hintCard.hints;

  const coinStrip = (results: number[] | null) =>
    results ? (
      <div className="flex flex-wrap gap-[2px]">
        {results.map((f, i) => (
          <span
            key={i}
            className="readout flex h-[13px] w-[13px] items-center justify-center rounded-full border text-[7.5px] font-bold"
            style={{
              borderColor: f ? 'rgba(245,158,11,0.6)' : 'var(--border-hairline)',
              background: f ? 'rgba(245,158,11,0.14)' : 'transparent',
              color: f ? '#f59e0b' : 'var(--ink-muted)',
              boxShadow: f ? '0 0 8px -2px rgba(245,158,11,0.9)' : 'none',
            }}
          >
            {f ? '正' : '反'}
          </span>
        ))}
      </div>
    ) : (
      <span className="text-[11.5px] text-ink-muted">还没抛过</span>
    );

  const controls = (
    <div className="paper-card p-3">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        {act === 'prep1' ? (
          <>
            <div className="min-w-[170px] flex-1">
              <ControlSlider
                label="硬币正面概率 p"
                value={coin}
                min={0.01}
                max={0.99}
                step={0.01}
                decimals={2}
                onChange={setCoin}
              />
            </div>
            <button type="button" className="btn" onClick={toss}>
              <Coins size={13} strokeWidth={1.75} />
              抛 20 次
            </button>
          </>
        ) : act === 'prep2' ? (
          <div className="min-w-[260px] flex-1">
            <ControlSlider
              label="带宽 B"
              sublabel="P 固定 12"
              value={wallB}
              min={1}
              max={60}
              step={0.5}
              decimals={1}
              unit="kHz"
              onChange={setWallB}
            />
          </div>
        ) : (
          <>
            <div className="min-w-[160px] flex-1">
              <ControlSlider
                label="带宽 B"
                value={B}
                min={1}
                max={40}
                step={0.5}
                decimals={1}
                unit="kHz"
                tone={B > B_BUDGET ? 'alert' : 'default'}
                onChange={setB}
              />
            </div>
            <div className="min-w-[160px] flex-1">
              <ControlSlider
                label="发射功率 P"
                value={P}
                min={1}
                max={45}
                step={0.5}
                decimals={1}
                tone={P > P_BUDGET ? 'alert' : 'default'}
                onChange={setP}
              />
            </div>
          </>
        )}
      </div>

      {act === 'prep1' ? (
        <div className="mt-1.5">
          <div className="grid gap-1.5 sm:grid-cols-2">
            <div className="rounded-lg border border-hairline bg-canvas px-2.5 py-1">
              <div className="readout mb-0.5 text-[10.5px] text-ink-muted">
                公平硬币{tossFair ? ` · 记录 p = ${tossFair.p.toFixed(2)}` : ' p ≈ 0.50'}
              </div>
              {coinStrip(tossFair ? tossFair.results : null)}
              {tossFair ? (
                <div className="readout mt-0.5 text-[10.5px] text-signal-amber">
                  20 次实测：正面 {tossFair.results.reduce((a, b) => a + b, 0)} · 反面{' '}
                  {20 - tossFair.results.reduce((a, b) => a + b, 0)}
                  <span className="ml-1.5 text-ink-secondary">
                    信源理论熵 H(p) = {tossFair.h.toFixed(3)} bit
                  </span>
                </div>
              ) : null}
            </div>
            <div className="rounded-lg border border-hairline bg-canvas px-2.5 py-1">
              <div className="readout mb-0.5 text-[10.5px] text-ink-muted">
                偏斜硬币{tossBias ? ` · 记录 p = ${tossBias.p.toFixed(2)}` : ' p ≈ 0.90 / 0.10'}
              </div>
              {coinStrip(tossBias ? tossBias.results : null)}
              {tossBias ? (
                <div className="readout mt-0.5 text-[10.5px] text-signal-indigo">
                  20 次实测：正面 {tossBias.results.reduce((a, b) => a + b, 0)} · 反面{' '}
                  {20 - tossBias.results.reduce((a, b) => a + b, 0)}
                  <span className="ml-1.5 text-ink-secondary">
                    信源理论熵 H(p) = {tossBias.h.toFixed(3)} bit
                  </span>
                </div>
              ) : null}
            </div>
          </div>
          {tossNote ? (
            <p className="animate-fade mt-1.5 rounded-lg border border-signal-amber/30 bg-signal-amber/6 px-2.5 py-1.5 text-[11.5px] text-ink-secondary">
              {tossNote}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {act === 'boss' ? (
          <button type="button" className="btn btn-quiet !text-signal-crimson" onClick={overclock}>
            <TriangleAlert size={13} strokeWidth={1.75} />
            尝试超频突破香农墙
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            sfx.tick();
            lesson.resetAct();
            if (act === 'prep1') {
              setCoin(0.5);
              setTossFair(null);
              setTossBias(null);
              setTossNote(null);
            } else if (act === 'prep2') {
              setWallB(4);
              setAskedWhy(false);
            } else {
              setB(8);
              setP(12);
            }
          }}
        >
          <RotateCcw size={13} strokeWidth={1.75} />
          重来
        </button>
        <div className="ml-auto">
          <SocraticHint level={lesson.hintLevel} onReveal={lesson.revealHint} />
        </div>
        {act === 'prep2' && !askedWhy ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={wallB < 40}
            onClick={() => {
              setAskedWhy(true);
              lesson.markReady();
            }}
            title={wallB >= 40 ? '问问大师' : '先把带宽拉到最右试试'}
          >
            为什么拉不动了？
          </button>
        ) : act === 'boss' ? (
          <button
            type="button"
            className="btn btn-verify"
            disabled={!bossReady}
            onClick={() => lesson.finishChapter(!lesson.usedHints)}
            title={bossReady ? '完成本章' : '还没同时满足速率与两条预算红线'}
          >
            发送深空数据
            <ArrowRight size={14} strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-verify"
            disabled={!ready}
            onClick={lesson.markReady}
            title={ready ? '进入顿悟验证' : '先完成本关的探索'}
          >
            验证我的发现
          </button>
        )}
      </div>
    </div>
  );

  const condBadge = (ok: boolean, index: string, label: string, detail: string) => (
    <div
      className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-2.5 py-1.5"
      style={{
        borderColor: ok ? 'rgba(52,211,153,0.5)' : 'rgba(251,113,133,0.5)',
        background: ok ? 'rgba(52,211,153,0.08)' : 'rgba(251,113,133,0.08)',
      }}
    >
      <span
        className="readout flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
        style={{ background: ok ? '#34d399' : '#fb7185', color: '#0b1120' }}
      >
        {ok ? '✓' : '✗'}
      </span>
      <span className="min-w-0">
        <span className="block text-[11.5px] font-semibold text-ink-primary">
          {index} {label}
        </span>
        <span className="readout block text-[10px] text-ink-secondary">{detail}</span>
      </span>
    </div>
  );

  const stage = (
    <div>
      {act === 'boss' ? (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {condBadge(capacity >= TASK_RATE, '①', '容量达标', `C = ${capacity.toFixed(1)} ≥ 24 kbps`)}
          {condBadge(B <= B_BUDGET, '②', '带宽预算', `B = ${B.toFixed(1)} ≤ 25 kHz`)}
          {condBadge(P <= P_BUDGET, '③', '功率预算', `P = ${P.toFixed(1)} ≤ 30`)}
        </div>
      ) : null}
      <OscilloscopeCanvas
        draw={act === 'prep1' ? drawEntropy : act === 'prep2' ? drawWall : drawBudget}
        className={act === 'prep1' ? 'h-[250px] lg:h-[228px] lg:min-h-0' : act === 'boss' ? 'h-[250px] lg:h-[234px] lg:min-h-0' : 'h-[250px] lg:h-[280px]'}
        ariaLabel={act === 'prep1' ? '二元熵曲线' : act === 'prep2' ? '容量撞墙曲线' : '深空预算沙盘'}
        graticule={{ cols: 10, rows: 5 }}
      >
        {riding ? <UnicycleShannon /> : null}
      </OscilloscopeCanvas>
    </div>
  );

  return (
    <>
      <StudyWorkbench
        chapter={CHAPTER}
        steps={[
          { id: 'prep1', label: '探索 1 · 硬币与信息熵', done: Boolean(state.cards[CARDS.prep1]) },
          { id: 'prep2', label: '探索 2 · 无限带宽陷阱', done: Boolean(state.cards[CARDS.prep2]) },
          { id: 'boss', label: '探索 3 · 带宽与功率权衡', done: state.chapters.shannon.completed },
        ]}
        activeStep={act}
        onStep={(id) => lesson.goTo(id as 'prep1' | 'prep2' | 'boss')}
        title={TITLE[act]}
        challenge={CHALLENGE[act]}
        stage={stage}
        controls={controls}
        hintPanel={<SocraticHintPanel hints={activeHints} level={lesson.hintLevel} />}
        insight={
          lesson.phase === 'insight' && act !== 'boss' ? (
            <InsightCheck question={hintCard.insight} onPass={lesson.passInsight} />
          ) : null
        }
        hintBar={<MentorHintBar mentorId="shannon" message={mentorLine} onAsk={onAsk} />}
      />
      {lesson.phase === 'card' && card ? (
        <KnowledgeCardModal
          card={card}
          independent={!lesson.usedHints}
          onClose={lesson.closeCard}
          onNext={() => {
            lesson.closeCard();
            lesson.goTo(act === 'prep1' ? 'prep2' : 'boss');
          }}
        />
      ) : null}
      {lesson.summaryOpen ? (
        <ChapterSummaryModal
          chapterId="shannon"
          onClose={lesson.closeSummary}
          onNext={() => {
            lesson.closeSummary();
            onNavigate('ritual');
          }}
          nextLabel="开启铁戒指仪式"
        />
      ) : null}
    </>
  );
}