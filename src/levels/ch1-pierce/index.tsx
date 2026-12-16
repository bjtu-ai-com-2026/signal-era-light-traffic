import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Play, RotateCcw, Square } from 'lucide-react';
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
  aliasFrequency,
  butterworthGain,
  cosineSimilarity,
  harmonicSample,
  isAliasing,
  partialsAt,
  sincReconstruct,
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

const CHAPTER = CHAPTER_BY_ID.pierce;
const CARDS = { prep1: 'fourier', prep2: 'nyquist' } as const;
const F0 = 440;
const TARGET = [1, 0.1, 0.7];
const INITIAL = [0.75, 0.55, 0.2];
const F_MAX = 800;
const WINDOW_S = 8 / F_MAX;
const LEAD = 14;

const USEFUL = [400, 1200];
const PARASITE = 2200;
const BASE = 200;
const USEFUL_AMPS = [0.85, 0.6];

const TITLE = {
  prep1: '1-1 · 音色的秘密',
  prep2: '1-2 · 会骗人的快门',
  boss: '1-3 · 低通滤波与深空录音',
} as const;

const CHALLENGE = {
  prep1: '只动三根谐波推子，让你的声音听起来像目标乐器。',
  prep2: '这条慢波是快门太慢造出来的假货。调快采样，找到假波刚好消失的地方。',
  boss: '低通滤波器像一把频域筛子：红线左边的低频音乐放行，右边的高频尖啸全拦住。把红线移到蓝柱与红柱之间！',
} as const;

export default function Ch1Pierce({ onNavigate, onAsk, onActChange }: LevelProps) {
  const lesson = useLesson('pierce', CARDS);
  const { state, awardEgg } = useGame();
  const act = lesson.act;

  const [amps, setAmps] = useState<number[]>(INITIAL);
  const [fs, setFs] = useState(1000);
  const [fc, setFc] = useState(2400);
  const [bossFs, setBossFs] = useState(2000);
  const [round, setRound] = useState<1 | 2>(1);
  const [audition, setAudition] = useState<'off' | 'mine' | 'target' | 'raw' | 'rebuilt' | 'link'>('off');
  const [mentorLine, setMentorLine] = useState<string>(briefFor('pierce', 'prep1').opening);

  const similarity = useMemo(() => cosineSimilarity(amps, TARGET), [amps]);
  const timbreReady = similarity >= 0.94 && amps[0] >= 0.5;
  const aliasing = isAliasing(fs, F_MAX);
  const rebuild = useMemo(() => {
    const src = (t: number): number => Math.sin(2 * Math.PI * F_MAX * t);
    const count = Math.ceil(WINDOW_S * fs) + LEAD * 2;
    const values = Array.from({ length: count + 1 }, (_, k) => src((k - LEAD) / fs));
    let se = 0;
    const n = 240;
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n) * WINDOW_S;
      const d = sincReconstruct(values, fs, t + LEAD / fs) - src(t);
      se += d * d;
    }
    let peak = 0;
    for (const v of values) peak = Math.max(peak, Math.abs(v));
    return { values, rmse: Math.sqrt(se / (n + 1)), samplePeak: peak };
  }, [fs]);
  const allZeroSamples = rebuild.samplePeak < 0.02;
  const samplingReady = fs > 2 * F_MAX && rebuild.rmse < 0.12;

  const gains = useMemo(
    () => [...USEFUL, PARASITE].map((f) => butterworthGain(f, fc)),
    [fc],
  );
  const parasiteLeft = gains[2];
  const musicKept = Math.min(gains[0], gains[1]);
  const filterReady = parasiteLeft <= 0.25 && musicKept >= 0.8;
  const nyquist = bossFs / 2;
  const undersampled = nyquist < fc;
  const antiAliasReady = !undersampled;

  useEffect(() => {
    onActChange(act);
    setAudition('off');
    setMentorLine(briefFor('pierce', act).opening);
    localMentor.resetReactions('pierce');
    audioEngine.stopAll();
    if (act === 'boss') {
      setRound(1);
      setFc(2400);
      setBossFs(2000);
    }
  }, [act, onActChange]);

  useEffect(() => {
    if (act === 'prep1' && similarity >= 0.99 && amps[0] >= 0.5) awardEgg('sound-tuner');
  }, [act, amps, awardEgg, similarity]);

  useEffect(() => () => audioEngine.stopAll(), []);

  const toneKey = `${amps.join(',')}|${fs}|${fc}|${bossFs}|${round}`;
  useEffect(() => {
    if (audition === 'off') {
      audioEngine.stopTone();
      audioEngine.stopNoise();
      return;
    }
    audioEngine.unlock();
    if (audition === 'mine') {
      audioEngine.playTone({ harmonics: amps, frequency: F0, gain: 0.5 });
      audioEngine.stopNoise();
    } else if (audition === 'target') {
      audioEngine.playTone({ harmonics: TARGET, frequency: F0, gain: 0.5 });
      audioEngine.stopNoise();
    } else if (audition === 'raw') {
      audioEngine.playTone({ harmonics: [1], frequency: F_MAX, gain: 0.42 });
      audioEngine.stopNoise();
    } else if (audition === 'rebuilt') {
      const f = aliasFrequency(F_MAX, fs);
      if (allZeroSamples) {
        // 恰好 2 倍时采样点全踩零点，重建波是一条直线 —— 必须静音，绝不播假的 800 Hz
        audioEngine.stopTone();
        audioEngine.stopNoise();
      } else if (f < 20) {
        audioEngine.stopTone();
        audioEngine.setNoise(0.05);
      } else {
        audioEngine.playTone({ harmonics: [1], frequency: f, gain: 0.42 });
        audioEngine.stopNoise();
      }
    } else {
      const level = [USEFUL_AMPS[0] * gains[0], USEFUL_AMPS[1] * gains[1], 0.75 * gains[2]];
      if (round === 1) {
        audioEngine.playTone({
          harmonics: partialsAt([...USEFUL, PARASITE], level, BASE),
          frequency: BASE,
          gain: 0.5,
        });
        audioEngine.setNoise(0.16 * parasiteLeft);
      } else {
        // 回合 2：超过 fs/2 的分量真实折返，玩家能听出混叠失真
        const heard = [...USEFUL, PARASITE].map((f) =>
          f > nyquist ? aliasFrequency(f, bossFs) : f,
        );
        audioEngine.playTone({ harmonics: partialsAt(heard, level, 50), frequency: 50, gain: 0.5 });
        audioEngine.setNoise(undersampled ? 0.12 : 0);
      }
    }
    // toneKey 是全部发声参数的稳定序列化
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allZeroSamples, audition, toneKey, gains, round, nyquist, undersampled, bossFs]);

  const snapshot: SimulationSnapshot = {
    chapterId: 'pierce',
    stage: act,
    params: { fs, fc, bossFs },
    metrics: {
      similarity,
      fundamental: amps[0],
      isAliasing: act === 'prep2' && aliasing,
      filterCutsHarmonics: act === 'boss' && musicKept < 0.8,
      parasiteLeft,
    },
    bossCleared: act === 'boss' && round === 2 && antiAliasReady,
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

  const toggle = (mode: typeof audition) =>
    setAudition((a) => (a === mode ? 'off' : mode));

  /* ── 绘图 ───────────────────────────────── */

  const drawTimbre = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const box = plotBox(w, h, 12, 12);
      const mid = (box.y0 + box.y1) / 2;
      const scale = box.h * 0.4;
      const steps = Math.max(220, Math.floor(w));
      const norm = Math.max(1, amps.reduce((s, a) => s + a, 0));
      const refNorm = TARGET.reduce((s, a) => s + a, 0);
      const mine: { x: number; y: number }[] = [];
      const ref: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const t = (u * 3) / F0;
        mine.push({ x: u * w, y: mid - (harmonicSample(amps, t, F0) / norm) * scale });
        ref.push({ x: u * w, y: mid - (harmonicSample(TARGET, t, F0) / refNorm) * scale });
      }
      drawDashedPath(ctx, ref, SCOPE_COLORS.amber);
      drawPhosphorPath(ctx, mine, SCOPE_COLORS.blue);
      drawReadout(ctx, '你的声音', box.x0 + 2, readoutTopY, SCOPE_COLORS.blue);
      drawReadout(ctx, '目标乐器', w - 12, readoutTopY, SCOPE_COLORS.amber, 'right');
      drawReadout(
        ctx,
        `音色贴合 ${(similarity * 100).toFixed(0)}%`,
        w - 12,
        readoutBottomY(h),
        timbreReady ? SCOPE_COLORS.emerald : SCOPE_COLORS.axisText,
        'right',
      );
    },
    [amps, similarity, timbreReady],
  );

  const drawSampling = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const box = plotBox(w, h, 12, 12);
      const mid = (box.y0 + box.y1) / 2;
      const scale = box.h * 0.36;
      const src = (t: number): number => Math.sin(2 * Math.PI * F_MAX * t);
      const values = rebuild.values;
      const steps = Math.max(260, Math.floor(w));
      const original: { x: number; y: number }[] = [];
      const rebuilt: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const t = u * WINDOW_S;
        original.push({ x: u * w, y: mid - src(t) * scale });
        rebuilt.push({ x: u * w, y: mid - sincReconstruct(values, fs, t + LEAD / fs) * scale });
      }
      drawDashedPath(ctx, original, SCOPE_COLORS.amber);
      drawPhosphorPath(ctx, rebuilt, aliasing ? SCOPE_COLORS.crimson : SCOPE_COLORS.blue);
      for (let n = 0; n / fs <= WINDOW_S; n += 1) {
        const t = n / fs;
        drawGlowDot(ctx, (t / WINDOW_S) * w, mid - src(t) * scale, 2.8, SCOPE_COLORS.amber);
      }
      drawReadout(ctx, `快门 ${fs} Hz`, box.x0 + 2, readoutTopY, SCOPE_COLORS.blue);
      drawReadout(ctx, '原始声波', w - 12, readoutTopY, SCOPE_COLORS.amber, 'right');
      drawReadout(
        ctx,
        allZeroSamples
          ? '恰好 2 倍：采样点全踩零点，波形消失了！'
          : samplingReady
            ? '重建波与原波重合'
            : '重建波里混进了慢假波',
        w - 12,
        readoutBottomY(h),
        samplingReady ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        'right',
      );
      if (allZeroSamples) {
        drawReadout(
          ctx,
          '再调高一点试试',
          box.x0 + 2,
          readoutBottomY(h),
          SCOPE_COLORS.amber,
        );
      }
    },
    [allZeroSamples, fs, rebuild.values, samplingReady],
  );

  const drawLink = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const box = plotBox(w, h, 34, 14);
      const mid = (box.y0 + box.y1) / 2;
      const scale = box.h * 0.34;
      const steps = Math.max(260, Math.floor(w));
      const wave: { x: number; y: number }[] = [];
      const amplitudes = [USEFUL_AMPS[0] * gains[0], USEFUL_AMPS[1] * gains[1], 0.7 * gains[2]];
      const freqs = [...USEFUL, PARASITE];
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const t = u * 0.006;
        let v = 0;
        freqs.forEach((f, k) => {
          v += amplitudes[k] * Math.sin(2 * Math.PI * f * t);
        });
        if (round === 1 && amplitudes[2] > 0.02) {
          v += amplitudes[2] * 0.35 * Math.sin(2 * Math.PI * PARASITE * t * 1.7 + time * 6);
        }
        wave.push({ x: box.x0 + u * box.w, y: mid - (v / 1.6) * scale });
      }
      drawPhosphorPath(ctx, wave, round === 2 ? SCOPE_COLORS.emerald : SCOPE_COLORS.blue);

      const fMax = 2600;
      const xOf = (f: number): number => box.x0 + (f / fMax) * box.w;
      const barBase = box.y1 - 12;
      freqs.forEach((f, k) => {
        const isParasite = k === 2;
        const top = barBase - amplitudes[k] * (box.h * 0.42);
        drawPhosphorPath(
          ctx,
          [
            { x: xOf(f), y: barBase },
            { x: xOf(f), y: top },
          ],
          isParasite ? SCOPE_COLORS.crimson : SCOPE_COLORS.blue,
          { width: 7, glow: true, glowWidth: 14, glowAlpha: 0.18 },
        );
        drawScopeText(
          ctx,
          `${f}`,
          xOf(f),
          box.y1 - 3,
          isParasite ? SCOPE_COLORS.crimson : SCOPE_COLORS.axisText,
          9,
          'center',
        );
      });
      ctx.save();
      ctx.strokeStyle = SCOPE_COLORS.crimson;
      ctx.globalAlpha = 0.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(xOf(fc), box.y0);
      ctx.lineTo(xOf(fc), barBase);
      ctx.stroke();
      ctx.restore();
      if (round === 2) {
        const nx = xOf(Math.min(nyquist, fMax));
        ctx.save();
        ctx.strokeStyle = undersampled ? SCOPE_COLORS.crimson : SCOPE_COLORS.emerald;
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 2;
        ctx.shadowColor = undersampled ? SCOPE_COLORS.crimson : SCOPE_COLORS.emerald;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(nx, box.y0);
        ctx.lineTo(nx, barBase);
        ctx.stroke();
        ctx.restore();
        drawReadout(
          ctx,
          `折返线 fs/2 = ${nyquist.toFixed(0)} Hz`,
          Math.min(nx + 8, w - 150),
          readoutBottomY(h),
          undersampled ? SCOPE_COLORS.crimson : SCOPE_COLORS.emerald,
        );
      }
      drawReadout(ctx, `低通红线 ${fc} Hz`, box.x0 + 2, readoutTopY, SCOPE_COLORS.crimson);
      drawReadout(
        ctx,
        round === 1 ? '回合 1 · 先滤' : '回合 2 · 后采',
        w - 14,
        readoutTopY,
        SCOPE_COLORS.amber,
        'right',
      );
    },
    [fc, gains, nyquist, round, undersampled],
  );

  /* ── 舞台 ───────────────────────────────── */

  const stage =
    act === 'boss' ? (
      <OscilloscopeCanvas
        draw={drawLink}
        className="h-[250px] lg:h-[256px]"
        ariaLabel="深空录音滤波与采样链路"
        graticule={{ cols: 10, rows: 5 }}
      />
    ) : (
      <OscilloscopeCanvas
        draw={act === 'prep1' ? drawTimbre : drawSampling}
        className="h-[250px] lg:h-[285px]"
        ariaLabel={act === 'prep1' ? '音色时域双迹示波' : '采样与重建示波'}
        graticule={{ cols: 10, rows: 5 }}
      />
    );

  const listenBtn = (mode: typeof audition, label: string) => (
    <button
      type="button"
      className={`btn ${audition === mode ? 'btn-primary' : ''}`}
      onClick={() => toggle(mode)}
    >
      {audition === mode ? <Square size={13} strokeWidth={1.75} /> : <Play size={13} strokeWidth={1.75} />}
      {label}
    </button>
  );

  const hintCard = act === 'prep1' ? CARD_BY_ID[CARDS.prep1] : CARD_BY_ID[CARDS.prep2];
  const activeHints =
    act === 'boss'
      ? round === 2
        ? (hintCard.bossHints2 ?? hintCard.bossHints)
        : hintCard.bossHints
      : hintCard.hints;
  const card = lesson.cardId ? CARD_BY_ID[lesson.cardId] : null;

  const controls = (
    <div className="paper-card p-3">
      {act === 'prep1' ? (
        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-3">
          {amps.map((a, k) => (
            <ControlSlider
              key={k}
              label={`${k + 1} 次谐波`}
              sublabel={`${(k + 1) * F0}Hz`}
              value={a}
              min={0}
              max={1}
              step={0.02}
              decimals={2}
              onChange={(v) => setAmps((prev) => prev.map((p, i) => (i === k ? v : p)))}
            />
          ))}
        </div>
      ) : act === 'prep2' ? (
        <ControlSlider
          label="采样快门 fs"
          sublabel="SAMPLING"
          value={fs}
          min={400}
          max={2400}
          step={20}
          unit="Hz"
          onChange={setFs}
        />
      ) : round === 1 ? (
        <ControlSlider
          label="低通截止 fc"
          sublabel="ANTI-ALIAS FILTER"
          value={fc}
          min={600}
          max={2600}
          step={20}
          unit="Hz"
          onChange={setFc}
        />
      ) : (
        <ControlSlider
          label="采样率 fs"
          sublabel="SAMPLING"
          value={bossFs}
          min={1000}
          max={6000}
          step={50}
          unit="Hz"
          onChange={setBossFs}
        />
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {act === 'prep1' ? (
          <>
            {listenBtn('target', '听目标乐器')}
            {listenBtn('mine', '听我的声音')}
          </>
        ) : act === 'prep2' ? (
          <>
            {listenBtn('raw', '听原始 800Hz 音')}
            {listenBtn('rebuilt', '听采样重建音')}
          </>
        ) : (
          listenBtn('link', round === 1 ? '试听滤波后的录音' : '试听纯净和弦')
        )}

        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            sfx.tick();
            lesson.resetAct();
            setAudition('off');
            if (act === 'prep1') setAmps(INITIAL);
            else if (act === 'prep2') setFs(1000);
            else if (round === 1) setFc(2400);
            else setBossFs(2000);
          }}
        >
          <RotateCcw size={13} strokeWidth={1.75} />
          重来
        </button>

        <div className="ml-auto">
          <SocraticHint level={lesson.hintLevel} onReveal={lesson.revealHint} />
        </div>

        {act === 'boss' ? (
          round === 1 ? (
            <button
              type="button"
              className="btn btn-verify"
              disabled={!filterReady}
              onClick={() => {
                setRound(2);
                setAudition('off');
                sfx.lockIn();
              }}
              title={filterReady ? '进入回合 2' : '尖啸还没滤净，或音乐成分被切伤了'}
            >
              尖啸已净 · 进入采样
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-verify"
              disabled={!antiAliasReady}
              onClick={() => lesson.finishChapter(!lesson.usedHints)}
              title={antiAliasReady ? '完成本章' : '采样率还不够快，滤波后的带宽仍会混叠'}
            >
              送出纯净录音
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          )
        ) : (
          <button
            type="button"
            className="btn btn-verify"
            disabled={act === 'prep1' ? !timbreReady : !samplingReady}
            onClick={lesson.markReady}
            title={
              (act === 'prep1' ? timbreReady : samplingReady)
                ? '进入顿悟验证'
                : '先在画布上调出目标现象'
            }
          >
            验证我的发现
          </button>
        )}
      </div>

      {act === 'boss' ? (
        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-secondary">
          {round === 1
            ? '红线左边放行、右边拦住。珊瑚红那根是尖啸，蓝色两根是音乐——把红线挪到它们之间。'
            : '2200 Hz 尖啸已被大幅压低。真实滤波器有过渡带、fc 附近仍有残余，所以围绕通带上限 fc 要留足抗混叠余量——用 1-2 的采样定理把折返线 fs/2 推到 fc 右侧！'}
        </p>
      ) : null}
    </div>
  );

  return (
    <>
      <StudyWorkbench
        chapter={CHAPTER}
        steps={[
          { id: 'prep1', label: '探索 1 · 音色', done: Boolean(state.cards[CARDS.prep1]) },
          { id: 'prep2', label: '探索 2 · 快门', done: Boolean(state.cards[CARDS.prep2]) },
          { id: 'boss', label: '探索 3 · 低通滤波', done: state.chapters.pierce.completed },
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
        hintBar={<MentorHintBar mentorId="pierce" message={mentorLine} onAsk={onAsk} />}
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
          chapterId="pierce"
          onClose={lesson.closeSummary}
          onNext={() => {
            lesson.closeSummary();
            onNavigate('armstrong');
          }}
        />
      ) : null}
    </>
  );
}
