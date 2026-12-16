import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, FlipHorizontal2, RotateCcw, Shuffle } from 'lucide-react';
import ChapterSummaryModal from '../../components/ChapterSummaryModal';
import ControlSlider from '../../components/ControlSlider';
import InsightCheck from '../../components/InsightCheck';
import KnowledgeCardModal from '../../components/KnowledgeCardModal';
import MentorHintBar from '../../components/MentorHintBar';
import OscilloscopeCanvas from '../../components/OscilloscopeCanvas';
import SegmentedControl from '../../components/SegmentedControl';
import SocraticHint, { SocraticHintPanel } from '../../components/SocraticHint';
import StudyWorkbench from '../../components/StudyWorkbench';
import { CHAPTER_BY_ID } from '../../data/chapters';
import { CARD_BY_ID } from '../../data/knowledgeCards';
import { audioEngine, sfx } from '../../engine/audio';
import {
  adjacentLeakPeak,
  clamp,
  cpfskCorrelation,
  cpfskRelativeDb,
  eyeHeight,
  isOrthogonal,
  mainlobeHalfWidth,
  mskPhaseAt,
  partialResponsePulse,
  prbsBipolar,
  psdRelativeDb,
  qpskPhaseAt,
  sequenceModulationPsd,
  raisedCosine,
  raisedCosineBandwidth,
  sinc,
  wrapPhase,
} from '../../engine/dsp';
import {
  drawDashedPath,
  drawGlowDot,
  drawPhosphorPath,
  drawReadout,
  drawScopeText,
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

const CHAPTER = CHAPTER_BY_ID.pasupathy;
const CARDS = { prep1: 'partial-response', prep2: 'msk' } as const;
const PALINDROMES = ['RADAR', 'ROTOR', 'LEVEL'];
const SYMBOLS = 64;
const TAPS = 20;
const EYE_POINTS = 90;
const ADJACENT_U = 1.35;
const LEAK_LIMIT = -25;
const MAINLOBE_BUDGET = 0.9;

type PulseMode = 'ideal' | 'rc' | 'duobinary';

const TITLE = {
  prep1: '3-1 · 眼图与部分响应 1+D',
  prep2: '3-2 · 相位突跳与旁瓣喷溅',
  boss: '3-3 · 为什么叫「最小」正交频移？',
} as const;

const CHALLENGE = {
  prep1: '眼睛被抖动糊死了。想办法让它睁开，同时带宽不许越过极限红线。',
  prep2: '在发射机 A 里拨出一次真正的相位反转，再切到 B 对比旁瓣。',
  boss: '拖动调制指数，夹逼出既能正交、主瓣又不撞红区的那一个值。',
} as const;

function hash01(k: number): number {
  let x = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function pulseAt(t: number, mode: PulseMode, alpha: number): number {
  if (mode === 'duobinary') return partialResponsePulse(t);
  return raisedCosine(t, mode === 'ideal' ? 0 : alpha);
}

export default function Ch3Pasupathy({ onNavigate, onAsk, onActChange }: LevelProps) {
  const lesson = useLesson('pasupathy', CARDS);
  const { state, awardEgg } = useGame();
  const act = lesson.act;

  const [pulseMode, setPulseMode] = useState<PulseMode>('ideal');
  const [alpha, setAlpha] = useState(0.35);
  const [jitter, setJitter] = useState(0.26);
  const [tx, setTx] = useState<'A' | 'B'>('A');
  const [bits, setBits] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [made180, setMade180] = useState(false);
  const [triedB, setTriedB] = useState(false);
  const [h, setH] = useState(0.35);
  const [wordIdx, setWordIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mentorLine, setMentorLine] = useState<string>(briefFor('pasupathy', 'prep1').opening);

  const eye = useMemo(() => {
    const seq = prbsBipolar(SYMBOLS);
    const traces: { u: number; v: number }[][] = [];
    const centers: number[] = [];
    for (let k = TAPS; k < SYMBOLS - TAPS; k += 1) {
      const offset = jitter * (hash01(k) * 2 - 1);
      let center = 0;
      for (let j = k - TAPS; j <= k + TAPS; j += 1) {
        center += seq[j] * pulseAt(k + offset - j, pulseMode, alpha);
      }
      centers.push(center);
      if ((k - TAPS) % 2 !== 0) continue;
      const pts: { u: number; v: number }[] = [];
      for (let i = 0; i <= EYE_POINTS; i += 1) {
        const u = i / EYE_POINTS;
        const t = k - 1 + 2 * u + offset;
        let v = 0;
        for (let j = k - TAPS; j <= k + TAPS; j += 1) v += seq[j] * pulseAt(t - j, pulseMode, alpha);
        pts.push({ u, v });
      }
      traces.push(pts);
    }
    const levels = pulseMode === 'duobinary' ? [-2, 0, 2] : [-1, 1];
    return { traces, levels, height: eyeHeight(centers, levels) };
  }, [pulseMode, alpha, jitter]);

  const bandwidthT =
    pulseMode === 'duobinary' ? 0.5 : raisedCosineBandwidth(pulseMode === 'ideal' ? 0 : alpha);
  const eyeReady = pulseMode === 'duobinary' && eye.height >= 0.5;

  const jumps = useMemo(() => {
    if (tx === 'B') return [];
    const out: { u: number; phi: number; reverse: boolean }[] = [];
    const symbols = Math.floor(bits.length / 2);
    for (let k = 1; k < symbols; k += 1) {
      const before = wrapPhase(qpskPhaseAt(bits, k * 2 - 0.001));
      const after = wrapPhase(qpskPhaseAt(bits, k * 2 + 0.001));
      const delta = Math.abs(wrapPhase(after - before));
      if (delta > 0.4) {
        out.push({ u: (k * 2) / bits.length, phi: after, reverse: delta > 2.5 });
      }
    }
    return out;
  }, [bits, tx]);

  const has180 = jumps.some((j) => j.reverse);
  useEffect(() => {
    if (act === 'prep2' && tx === 'A' && has180) setMade180(true);
    if (act === 'prep2' && tx === 'B') setTriedB(true);
  }, [act, has180, tx]);
  const phaseReady = made180 && triedB;

  const seqSpec = useMemo(
    () => sequenceModulationPsd(bits, tx === 'A' ? 'qpsk' : 'msk'),
    [bits, tx],
  );
  const seqLeakOk = seqSpec.maxAdjacentDb <= LEAK_LIMIT;
  const rho = cpfskCorrelation(h);
  const peak = useMemo(() => adjacentLeakPeak('msk', h), [h]);
  const orthogonal = isOrthogonal(h);
  const leakOk = peak.db <= LEAK_LIMIT;
  const mainlobe = useMemo(() => mainlobeHalfWidth(h), [h]);
  const mainlobeOk = mainlobe <= MAINLOBE_BUDGET;
  const bossReady = orthogonal && leakOk && mainlobeOk;

  useEffect(() => {
    onActChange(act);
    setMentorLine(briefFor('pasupathy', act).opening);
    localMentor.resetReactions('pasupathy');
    audioEngine.stopAll();
    if (act === 'prep1') {
      setPulseMode('ideal');
      setJitter(0.26);
      setAlpha(0.35);
    }
    if (act === 'prep2') {
      setTx('A');
      setBits([0, 0, 0, 0, 0, 0, 0, 0]);
      setMade180(false);
      setTriedB(false);
    }
    if (act === 'boss') setH(0.35);
  }, [act, onActChange]);

  useEffect(() => () => audioEngine.stopAll(), []);

  const snapshot: SimulationSnapshot = {
    chapterId: 'pasupathy',
    stage: act,
    params: { mode: tx === 'A' ? 'qpsk' : 'msk', pulse: pulseMode, alpha, jitter, h },
    metrics: {
      eyeOpening: eye.height,
      bandwidthT,
      maxAdjacentDb: act === 'prep2' ? seqSpec.maxAdjacentDb : peak.db,
      mainlobe,
      isOrthogonal: orthogonal,
      phaseJumps: jumps.length,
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

  const drawEye = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number, time: number) => {
      const box = plotBox(w, hgt, 34, 14);
      const mid = (box.y0 + box.y1) / 2;
      const maxLevel = pulseMode === 'duobinary' ? 2 : 1;
      const scale = box.h * 0.42;
      const yOf = (v: number): number => mid - (v / maxLevel) * scale;
      const hero = Math.floor(time * 1.4) % Math.max(1, eye.traces.length);
      eye.traces.forEach((trace, idx) => {
        drawPhosphorPath(
          ctx,
          trace.map((p) => ({ x: box.x0 + p.u * box.w, y: yOf(p.v) })),
          idx === hero ? SCOPE_COLORS.emerald : SCOPE_COLORS.blue,
          { width: idx === hero ? 1.8 : 1.1, alpha: idx === hero ? 0.95 : 0.32 },
        );
      });
      const cx = box.x0 + box.w / 2;
      drawDashedPath(
        ctx,
        [
          { x: cx, y: box.y0 },
          { x: cx, y: box.y1 },
        ],
        SCOPE_COLORS.amber,
        1.2,
      );

      // 判决时刻的真实垂直空隙：发光双箭头，糊死时缩成窄缝
      const gapHalf = (eye.height * scale * 2) / maxLevel / 2;
      const gapColor = eye.height >= 0.5 ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson;
      ctx.save();
      ctx.strokeStyle = gapColor;
      ctx.fillStyle = gapColor;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = gapColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(cx, mid - gapHalf);
      ctx.lineTo(cx, mid + gapHalf);
      ctx.stroke();
      for (const dir of [-1, 1]) {
        const tip = mid + dir * gapHalf;
        ctx.beginPath();
        ctx.moveTo(cx, tip);
        ctx.lineTo(cx - 4.5, tip - dir * 7);
        ctx.lineTo(cx + 4.5, tip - dir * 7);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      drawReadout(
        ctx,
        `↕ 眼睛张开 ${(eye.height * 100).toFixed(0)}%`,
        cx + 10,
        mid,
        gapColor,
      );
      eye.levels.forEach((lv) => {
        drawScopeText(ctx, lv > 0 ? `+${lv}` : `${lv}`, box.x0 - 7, yOf(lv), SCOPE_COLORS.axisText, 9, 'right');
      });
      drawReadout(
        ctx,
        `眼睛张开 ${(eye.height * 100).toFixed(0)}%`,
        box.x0 + 24,
        readoutTopY,
        eye.height >= 0.5 ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
      );
      drawReadout(
        ctx,
        `带宽 ${bandwidthT.toFixed(2)} /T`,
        w - 14,
        readoutTopY,
        bandwidthT <= 0.5 + 1e-9 ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        'right',
      );
      drawReadout(
        ctx,
        `抖动 ${(jitter * 100).toFixed(0)}% T`,
        w - 14,
        readoutBottomY(hgt),
        SCOPE_COLORS.axisText,
        'right',
      );
    },
    [bandwidthT, eye, jitter, pulseMode],
  );

  const drawImpulse = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number) => {
      const box = plotBox(w, hgt, 30, 14);
      const mid = (box.y0 + box.y1) / 2;
      const scale = box.h * 0.36;
      const xOf = (t: number): number => box.x0 + ((t + 6) / 12) * box.w;
      const ideal: { x: number; y: number }[] = [];
      const duo: { x: number; y: number }[] = [];
      for (let t = -6; t <= 6.0001; t += 0.04) {
        // 公平同尺度：两条脉冲都不额外缩放
        ideal.push({ x: xOf(t), y: mid - sinc(t) * scale });
        duo.push({ x: xOf(t), y: mid - partialResponsePulse(t) * scale });
      }
      drawDashedPath(ctx, ideal, SCOPE_COLORS.amber);
      drawPhosphorPath(ctx, duo, SCOPE_COLORS.emerald);
      drawReadout(ctx, 'sinc ~ 1/t', box.x0 + 2, readoutTopY, SCOPE_COLORS.amber);
      drawReadout(ctx, '1+D ~ 1/t²', w - 14, readoutTopY, SCOPE_COLORS.emerald, 'right');
    },
    [],
  );

  const drawPhase = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number, time: number) => {
      const box = plotBox(w, hgt, 12, 12);
      const mid = (box.y0 + box.y1) / 2;
      const steps = Math.max(260, Math.floor(w));
      const continuous = tx === 'B';
      const phases: number[] = [];
      let maxAbs = Math.PI;
      for (let i = 0; i <= steps; i += 1) {
        const tb = (i / steps) * bits.length;
        const phi = continuous ? mskPhaseAt(bits, tb, 0.5) : qpskPhaseAt(bits, tb);
        phases.push(phi);
        if (continuous) maxAbs = Math.max(maxAbs, Math.abs(phi));
      }
      const phaseScale = (box.h * 0.36) / maxAbs;
      const carrier: { x: number; y: number }[] = [];
      const trellis: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const x = box.x0 + u * box.w;
        trellis.push({ x, y: mid - phases[i] * phaseScale });
        carrier.push({
          x,
          y: mid - Math.cos(2 * Math.PI * 8 * u + phases[i]) * box.h * 0.26,
        });
      }
      drawPhosphorPath(ctx, carrier, continuous ? SCOPE_COLORS.emerald : SCOPE_COLORS.blue, {
        alpha: 0.85,
      });
      drawPhosphorPath(ctx, trellis, SCOPE_COLORS.violet, { width: 1.5 });
      for (const j of jumps) {
        const x = box.x0 + j.u * box.w;
        const y = mid - wrapPhase(j.phi) * phaseScale;
        const pulse = 0.6 + 0.4 * Math.sin(time * 5);
        ctx.save();
        ctx.globalAlpha = j.reverse ? pulse : 0.5;
        ctx.strokeStyle = j.reverse ? SCOPE_COLORS.crimson : SCOPE_COLORS.amber;
        ctx.lineWidth = j.reverse ? 2 : 1.3;
        ctx.shadowColor = j.reverse ? SCOPE_COLORS.crimson : SCOPE_COLORS.amber;
        ctx.shadowBlur = j.reverse ? 12 : 5;
        ctx.beginPath();
        ctx.arc(x, y, j.reverse ? 9 : 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawScopeText(
          ctx,
          j.reverse ? '180°' : '90°',
          x,
          y - 15,
          j.reverse ? SCOPE_COLORS.crimson : SCOPE_COLORS.amber,
          9,
          'center',
        );
      }
      drawReadout(
        ctx,
        continuous ? '发射机 B · 相位平滑' : '发射机 A · 相位突跳',
        box.x0 + 2,
        readoutTopY,
        continuous ? SCOPE_COLORS.emerald : SCOPE_COLORS.blue,
      );
      drawReadout(
        ctx,
        continuous ? '未卷绕连续展开相位' : `相位反转 ${jumps.filter((j) => j.reverse).length} 处`,
        w - 12,
        readoutBottomY(hgt),
        continuous ? SCOPE_COLORS.emerald : SCOPE_COLORS.axisText,
        'right',
      );
    },
    [bits, jumps, tx],
  );

  const drawPsd = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number, time: number) => {
      const box = plotBox(w, hgt, 34, 14);
      const xOf = (u: number): number => box.x0 + ((u + 3) / 6) * box.w;
      const yOf = (db: number): number => box.y0 + ((0 - db) / 55) * box.h;
      const zoneOk = act === 'prep2' ? seqLeakOk : leakOk;
      const alarm = 0.14 + 0.1 * Math.abs(Math.sin(time * 2.6));
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? box.x0 : xOf(ADJACENT_U);
        const x1 = side < 0 ? xOf(-ADJACENT_U) : box.x1;
        ctx.save();
        ctx.fillStyle = `rgba(251,113,133,${zoneOk ? 0.05 : alarm})`;
        ctx.fillRect(x0, box.y0, x1 - x0, box.h);
        ctx.restore();
      }
      const live = act === 'prep2';
      const ref: { x: number; y: number }[] = [];
      const mine: { x: number; y: number }[] = [];
      for (let u = -3; u <= 3.0001; u += 0.01) {
        ref.push({ x: xOf(u), y: yOf(psdRelativeDb('qpsk', u, -55)) });
        const db = live
          ? seqSpec.relativeDb(u)
          : cpfskRelativeDb(u, h, -55);
        mine.push({ x: xOf(u), y: yOf(clamp(db, -55, 0)) });
      }
      if (!live) drawDashedPath(ctx, ref, SCOPE_COLORS.amber);
      const clean = live ? seqLeakOk : leakOk;
      drawPhosphorPath(ctx, mine, clean ? SCOPE_COLORS.emerald : SCOPE_COLORS.blue);
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(LEAK_LIMIT) },
          { x: box.x1, y: yOf(LEAK_LIMIT) },
        ],
        SCOPE_COLORS.crimson,
        1.3,
      );
      if (act === 'boss') {
        drawGlowDot(
          ctx,
          xOf(peak.u),
          yOf(clamp(peak.db, -55, 0)),
          4,
          leakOk ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        );
        drawReadout(
          ctx,
          `最大泄漏 ${peak.db.toFixed(1)} dB @ u=${peak.u.toFixed(2)}`,
          w - 14,
          readoutTopY,
          leakOk ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
          'right',
        );
      }
      if (act === 'boss') {
        const mx = xOf(mainlobe);
        ctx.save();
        ctx.strokeStyle = mainlobeOk ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(mx, box.y0 + 14);
        ctx.lineTo(mx, box.y1);
        ctx.stroke();
        ctx.restore();
        drawReadout(
          ctx,
          `主瓣半宽 ${mainlobe.toFixed(2)} / 预算 ${MAINLOBE_BUDGET.toFixed(2)}`,
          box.x0 + 24,
          readoutBottomY(hgt),
          mainlobeOk ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        );
      }
      drawScopeText(ctx, '0 dB', box.x0 - 7, box.y0 + 12, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, '-55', box.x0 - 7, box.y1 - 5, SCOPE_COLORS.axisText, 9, 'right');
      if (live) {
        drawGlowDot(
          ctx,
          xOf(seqSpec.peakU),
          yOf(clamp(seqSpec.maxAdjacentDb, -55, 0)),
          4,
          seqLeakOk ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        );
        drawReadout(
          ctx,
          seqSpec.reversals > 0
            ? `180° 急刹车 → 旁瓣喷溅！${seqSpec.maxAdjacentDb.toFixed(1)} dB`
            : `邻道泄漏 ${seqSpec.maxAdjacentDb.toFixed(1)} dB`,
          w - 14,
          readoutTopY,
          seqLeakOk ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
          'right',
        );
        drawReadout(
          ctx,
          tx === 'A' ? '发射机 A 实时频谱' : '发射机 B 实时频谱',
          box.x0 + 24,
          readoutTopY,
          SCOPE_COLORS.blue,
        );
      } else {
        drawReadout(ctx, '邻道红区 u ≥ 1.35', box.x0 + 24, readoutTopY, SCOPE_COLORS.crimson);
      }
    },
    [act, h, leakOk, mainlobe, mainlobeOk, peak, seqLeakOk, seqSpec, tx],
  );

  const drawRho = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, hgt: number) => {
      const box = plotBox(w, hgt, 34, 14);
      const xOf = (v: number): number => box.x0 + ((v - 0.25) / 0.75) * box.w;
      const yOf = (r: number): number => box.y0 + ((1 - r) / 2) * box.h;
      const pts: { x: number; y: number }[] = [];
      for (let v = 0.25; v <= 1.0001; v += 0.005) {
        pts.push({ x: xOf(v), y: yOf(cpfskCorrelation(v)) });
      }
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(0) },
          { x: box.x1, y: yOf(0) },
        ],
        SCOPE_COLORS.emerald,
        1.3,
      );
      drawPhosphorPath(ctx, pts, SCOPE_COLORS.violet);
      drawGlowDot(ctx, xOf(h), yOf(rho), 4.2, orthogonal ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson);
      drawScopeText(ctx, '+1', box.x0 - 7, box.y0 + 12, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, '0', box.x0 - 7, yOf(0), SCOPE_COLORS.emerald, 9, 'right');
      drawScopeText(ctx, '-1', box.x0 - 7, box.y1 - 6, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, 'h 0.25', box.x0, box.y1 - 4, SCOPE_COLORS.axisText, 9);
      drawScopeText(ctx, '1.00', box.x1, box.y1 - 4, SCOPE_COLORS.axisText, 9, 'right');
      drawReadout(ctx, 'ρ(h) = sinc(2h)', box.x0 + 24, readoutTopY, SCOPE_COLORS.violet);
      drawReadout(
        ctx,
        `ρ = ${rho.toFixed(3)}`,
        w - 14,
        readoutTopY,
        orthogonal ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        'right',
      );
    },
    [h, orthogonal, rho],
  );

  /* ── 控件 ───────────────────────────────── */

  const word = PALINDROMES[wordIdx];
  const palindrome = (
    <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-signal-emerald/30 bg-subtle px-2 py-1">
      <div className="relative flex items-center gap-0.5">
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 h-5 w-px -translate-x-1/2 -translate-y-1/2"
          style={{ background: 'rgba(52,211,153,0.6)', boxShadow: '0 0 8px rgba(52,211,153,0.8)' }}
        />
        {word.split('').map((ch, i) => (
          <span
            key={`${word}-${i}`}
            className="readout inline-block w-[11px] text-center text-[12px] font-bold text-signal-emerald transition-transform duration-500 ease-soft"
            style={{
              transform: flipped ? 'rotateY(180deg)' : 'none',
              transitionDelay: `${i * 50}ms`,
              textShadow: '0 0 10px rgba(52,211,153,0.5)',
            }}
          >
            {ch}
          </span>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-quiet !px-1.5 !py-1 !text-[10.5px]"
        onClick={() => {
          setFlipped((f) => !f);
          sfx.tick();
          awardEgg('palindrome-solver');
        }}
        title="回文镜像翻转"
      >
        <FlipHorizontal2 size={11} strokeWidth={1.75} />
      </button>
      <button
        type="button"
        className="btn btn-quiet !px-1.5 !py-1 !text-[10.5px]"
        onClick={() => {
          setWordIdx((i) => (i + 1) % PALINDROMES.length);
          setFlipped(false);
          sfx.tick();
        }}
        title="换一个回文"
      >
        <Shuffle size={11} strokeWidth={1.75} />
      </button>
    </div>
  );

  const hintCard = act === 'prep1' ? CARD_BY_ID[CARDS.prep1] : CARD_BY_ID[CARDS.prep2];
  const card = lesson.cardId ? CARD_BY_ID[lesson.cardId] : null;
  const ready = act === 'prep1' ? eyeReady : act === 'prep2' ? phaseReady : bossReady;
  const activeHints = act === 'boss' ? hintCard.bossHints : hintCard.hints;

  const controls = (
    <div className="paper-card p-3">
      {act === 'prep1' ? (
        <div className="mb-2">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="readout text-[10.5px] text-ink-muted">归一化带宽占用 B·T</span>
            <span
              className="readout text-[12px] font-semibold"
              style={{ color: bandwidthT <= 0.5 + 1e-9 ? '#34d399' : '#fb7185' }}
            >
              {bandwidthT.toFixed(2)} /T {bandwidthT <= 0.5 + 1e-9 ? '守住极限' : '冲破红线！'}
            </span>
          </div>
          <div className="relative h-[9px] overflow-hidden rounded-full bg-[rgba(148,163,184,0.16)]">
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{
                width: `${Math.min(100, bandwidthT * 100)}%`,
                background:
                  bandwidthT <= 0.5 + 1e-9
                    ? 'linear-gradient(90deg, rgba(52,211,153,0.5), #34d399)'
                    : 'linear-gradient(90deg, rgba(251,113,133,0.5), #fb7185)',
                boxShadow: '0 0 10px rgba(56,189,248,0.45)',
              }}
            />
            <span
              className="absolute top-0 h-full w-[2px] bg-signal-amber"
              style={{ left: '50%', boxShadow: '0 0 8px #f59e0b' }}
            />
          </div>
          <div className="mt-0.5 flex justify-between">
            <span className="readout text-[9.5px] text-ink-muted">0</span>
            <span className="readout text-[9.5px] text-signal-amber">极限 0.50/T</span>
            <span className="readout text-[9.5px] text-ink-muted">1.00/T</span>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        {act === 'prep1' ? (
          <>
            <SegmentedControl
              ariaLabel="脉冲方案"
              options={[
                { value: 'ideal', label: '理想低通' },
                { value: 'rc', label: '升余弦滚降' },
                { value: 'duobinary', label: '可控叠加 1+D' },
              ]}
              value={pulseMode}
              onChange={setPulseMode}
            />
            <div className="min-w-[140px] flex-1">
              <ControlSlider
                label="滚降 α"
                value={alpha}
                min={0}
                max={1}
                step={0.05}
                decimals={2}
                disabled={pulseMode !== 'rc'}
                onChange={setAlpha}
              />
            </div>
            <div className="min-w-[140px] flex-1">
              <ControlSlider
                label="定时抖动"
                value={jitter}
                min={0}
                max={0.35}
                step={0.01}
                decimals={2}
                unit="T"
                onChange={setJitter}
              />
            </div>
          </>
        ) : act === 'prep2' ? (
          <>
            <SegmentedControl
              ariaLabel="发射机"
              options={[
                { value: 'A', label: '发射机 A' },
                { value: 'B', label: '发射机 B' },
              ]}
              value={tx}
              onChange={setTx}
            />
            <div className="flex items-center gap-1.5">
              <span className="label-micro">比特</span>
              {bits.map((b, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setBits((prev) => prev.map((v, k) => (k === i ? (v ? 0 : 1) : v)));
                    sfx.combo((i % 4) + 1);
                  }}
                  className="readout h-8 w-7 rounded-md border text-[12px] font-bold transition-all duration-150"
                  style={{
                    borderColor: b ? 'rgba(56,189,248,0.6)' : 'var(--border-hairline)',
                    background: b ? 'rgba(56,189,248,0.14)' : 'transparent',
                    color: b ? '#e0f2fe' : 'var(--ink-muted)',
                    boxShadow: b ? '0 0 12px -4px rgba(56,189,248,0.9)' : 'none',
                  }}
                >
                  {b}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="min-w-[240px] flex-1">
            <ControlSlider
              label="连续相位调制指数 h"
              sublabel="MOD INDEX"
              value={h}
              min={0.25}
              max={1}
              step={0.01}
              decimals={2}
              onChange={setH}
            />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {palindrome}
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            sfx.tick();
            lesson.resetAct();
            if (act === 'prep1') {
              setPulseMode('ideal');
              setJitter(0.26);
              setAlpha(0.35);
            } else if (act === 'prep2') {
              setTx('A');
              setBits([0, 0, 0, 0, 0, 0, 0, 0]);
              setMade180(false);
              setTriedB(false);
            } else setH(0.35);
          }}
        >
          <RotateCcw size={13} strokeWidth={1.75} />
          重来
        </button>
        <div className="ml-auto">
          <SocraticHint level={lesson.hintLevel} onReveal={lesson.revealHint} />
        </div>
        {act === 'boss' ? (
          <button
            type="button"
            className="btn btn-verify"
            disabled={!bossReady}
            onClick={() => lesson.finishChapter(!lesson.usedHints)}
            title={bossReady ? '完成本章' : '正交、主瓣预算、邻道抑制三者还没同时满足'}
          >
            锁定最小正交频移
            <ArrowRight size={14} strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-verify"
            disabled={!ready}
            onClick={lesson.markReady}
            title={ready ? '进入顿悟验证' : '先在画布上完成本关的探索'}
          >
            验证我的发现
          </button>
        )}
      </div>
    </div>
  );

  const legend = (
    <p className="mb-1.5 rounded-lg border border-hairline bg-subtle px-3 py-1 text-[11.5px] leading-snug text-ink-secondary">
      眼图 = 把很多比特波叠在同一格里看：中间空心菱形就是「眼睛」，睁得越大越不容易判错 0 和 1；下方带宽尺不能越过 0.50/T 红线。
    </p>
  );

  const condBadge = (ok: boolean, index: string, label: string, detail: string) => (
    <div
      className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 py-2"
      style={{
        borderColor: ok ? 'rgba(52,211,153,0.5)' : 'rgba(251,113,133,0.5)',
        background: ok ? 'rgba(52,211,153,0.08)' : 'rgba(251,113,133,0.08)',
      }}
    >
      <span
        className="readout flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
        style={{ background: ok ? '#34d399' : '#fb7185', color: '#0b1120' }}
      >
        {ok ? '✓' : '✗'}
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-semibold text-ink-primary">
          {index} {label}
        </span>
        <span className="readout block text-[10.5px] text-ink-secondary">{detail}</span>
      </span>
    </div>
  );

  const bossBadges = (
    <div className="mb-2 flex flex-wrap gap-2">
      {condBadge(
        mainlobeOk && leakOk,
        '①',
        '频谱够窄',
        `主瓣 ${mainlobe.toFixed(2)} ≤ 0.90 · 旁瓣 ${peak.db.toFixed(1)} ≤ -25 dB`,
      )}
      {condBadge(
        orthogonal,
        '②',
        '两频率互不干扰',
        `相关系数 ρ = ${rho.toFixed(3)}${orthogonal ? '（已过零正交）' : '（≠0 分不清）'}`,
      )}
    </div>
  );

  const stage =
    act === 'prep1' ? (
      <div>
        {legend}
        <div className="grid gap-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <OscilloscopeCanvas draw={drawEye} className="h-[250px] lg:h-[200px] lg:min-h-0" ariaLabel="眼图" graticule={{ cols: 8, rows: 5 }} />
        <OscilloscopeCanvas draw={drawImpulse} className="h-[160px] lg:h-[200px] lg:min-h-0" ariaLabel="冲激响应拖尾对比" graticule={{ cols: 12, rows: 4 }} />
        </div>
      </div>
    ) : act === 'prep2' ? (
      <div className="grid gap-2 lg:grid-cols-2">
        <OscilloscopeCanvas draw={drawPhase} className="h-[240px] lg:h-[262px]" ariaLabel="相位轨迹" graticule={{ cols: 8, rows: 4 }} />
        <OscilloscopeCanvas draw={drawPsd} className="h-[200px] lg:h-[262px]" ariaLabel="功率谱" graticule={{ cols: 12, rows: 5 }} />
      </div>
    ) : (
      <div>
        {bossBadges}
        <div className="grid gap-2 lg:grid-cols-2">
          <OscilloscopeCanvas draw={drawPsd} className="h-[210px] lg:h-[210px] lg:min-h-0" ariaLabel="邻道频谱" graticule={{ cols: 12, rows: 5 }} />
          <OscilloscopeCanvas draw={drawRho} className="h-[180px] lg:h-[210px] lg:min-h-0" ariaLabel="正交相关系数" graticule={{ cols: 8, rows: 4 }} />
        </div>
      </div>
    );

  return (
    <>
      <StudyWorkbench
        chapter={CHAPTER}
        steps={[
          { id: 'prep1', label: '探索 1 · 眼图与 1+D', done: Boolean(state.cards[CARDS.prep1]) },
          { id: 'prep2', label: '探索 2 · 相位与旁瓣', done: Boolean(state.cards[CARDS.prep2]) },
          { id: 'boss', label: '探索 3 · 最小正交频移', done: state.chapters.pasupathy.completed },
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
        hintBar={<MentorHintBar mentorId="pasupathy" message={mentorLine} onAsk={onAsk} />}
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
          chapterId="pasupathy"
          onClose={lesson.closeSummary}
          onNext={() => {
            lesson.closeSummary();
            onNavigate('hamming');
          }}
        />
      ) : null}
    </>
  );
}