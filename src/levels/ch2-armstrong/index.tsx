import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Play, Quote, RotateCcw, Square, Zap } from 'lucide-react';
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
import { clamp, fmLink } from '../../engine/dsp';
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

const CHAPTER = CHAPTER_BY_ID.armstrong;
const CARDS = { prep1: 'fm-limiter', prep2: 'carson-threshold' } as const;
const FM_KHZ = 15;
const GAMMA_PREP = 21;
const B_BUDGET = 200;
const P_BUDGET = 7;
const LIMIT = 0.62;
const MELODY = [1, 0.5, 0.32];

type Mode = 'am' | 'fm';

const TITLE = {
  prep1: '2-1 · 限幅器实验',
  prep2: '2-2 · 贪心的代价',
  boss: '2-3 · 电磁风暴电台抢修',
} as const;

const CHALLENGE = {
  prep1: '在 AM 和 FM 下分别打开限幅器，听一听谁的音乐还在。',
  prep2: '一路拉大频偏，亲历那次断崖，再自己找回清晰又安全的位置。',
  boss: '频道限宽之下稳住广播；暴雨升级后，协同功率与频偏把电台救回来。',
} as const;

export default function Ch2Armstrong({ onNavigate, onAsk, onActChange }: LevelProps) {
  const lesson = useLesson('armstrong', CARDS);
  const { state, awardEgg } = useGame();
  const act = lesson.act;

  const [mode, setMode] = useState<Mode>('am');
  const [limiter, setLimiter] = useState(false);
  const [beta, setBeta] = useState(2);
  const [power, setPower] = useState(0);
  const [round, setRound] = useState<1 | 2>(1);
  const [audition, setAudition] = useState(false);
  const [seenAmLimited, setSeenAmLimited] = useState(false);
  const [seenFmLimited, setSeenFmLimited] = useState(false);
  const [fellOff, setFellOff] = useState(false);
  const [mentorLine, setMentorLine] = useState<string>(briefFor('armstrong', 'prep1').opening);

  const gammaDb = act === 'boss' ? (round === 1 ? GAMMA_PREP : 15) + power : GAMMA_PREP;
  const link = useMemo(() => fmLink(beta, FM_KHZ, gammaDb), [beta, gammaDb]);
  const bandwidth = mode === 'fm' ? link.bandwidthKhz : 2 * FM_KHZ;
  const below = mode === 'fm' && link.isBelowThreshold;
  const snrOut = mode === 'fm' ? link.snrOutDb : gammaDb - 4.771;
  const clearZone = mode === 'fm' && !below && link.snrOutDb >= 35;
  const bossReady =
    mode === 'fm' && !below && link.snrOutDb >= 34 && bandwidth <= B_BUDGET && power <= P_BUDGET;

  const limiterReady = seenAmLimited && seenFmLimited;
  const cliffReady = fellOff && clearZone;

  useEffect(() => {
    setAudition(false);
    onActChange(act);
    setMentorLine(briefFor('armstrong', act).opening);
    localMentor.resetReactions('armstrong');
    audioEngine.stopAll();
    setLimiter(false);
    if (act === 'prep1') setMode('am');
    if (act === 'prep2') setMode('fm');
    if (act === 'boss') {
      setRound(1);
      setPower(0);
      setMode('am');
      setBeta(2);
    }
  }, [act, onActChange]);

  useEffect(() => {
    if (act === 'prep2' && fellOff && clearZone) awardEgg('cliff-explorer');
  }, [act, awardEgg, clearZone, fellOff]);

  useEffect(() => () => audioEngine.stopAll(), []);

  useEffect(() => {
    if (act !== 'prep1' || !limiter) return;
    if (mode === 'am') setSeenAmLimited(true);
    else setSeenFmLimited(true);
  }, [act, limiter, mode]);

  useEffect(() => {
    if (act !== 'prep2') return;
    if (below) setFellOff(true);
  }, [act, below]);

  useEffect(() => {
    if (!audition) {
      audioEngine.stopAll();
      return;
    }
    audioEngine.unlock();
    if (act === 'prep1') {
      // AM 的信息写在幅度里：限幅后音乐被一起削平；FM 的信息在频率里，限幅只削掉噪声
      const harmonics = mode === 'am' && limiter ? [1, 0.03, 0.01] : MELODY;
      audioEngine.playTone({
        harmonics,
        frequency: 330,
        gain: mode === 'am' && limiter ? 0.26 : 0.45,
      });
      audioEngine.setNoise(limiter ? 0.02 : 0.3);
    } else {
      audioEngine.playTone({ harmonics: MELODY, frequency: 330, gain: 0.42 });
      audioEngine.setNoise(clamp(Math.pow(10, -snrOut / 20) * 1.3, below ? 0.42 : 0, 0.6));
    }
  }, [act, audition, below, limiter, mode, snrOut]);

  const snapshot: SimulationSnapshot = {
    chapterId: 'armstrong',
    stage: act,
    params: { mode, beta, power },
    metrics: {
      limiterOn: limiter,
      snrOutDb: snrOut,
      snrInDb: link.snrInDb,
      bandwidthKhz: bandwidth,
      isBelowThreshold: below,
      overBandwidthBudget: act === 'boss' && bandwidth > B_BUDGET,
      overPowerBudget: act === 'boss' && power > P_BUDGET,
    },
    bossCleared: act === 'boss' && round === 2 && bossReady,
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

  const drawCarrier = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const box = plotBox(w, h, 12, 12);
      const mid = (box.y0 + box.y1) / 2;
      const scale = box.h * 0.4;
      const steps = Math.max(280, Math.floor(w));
      const raw: { x: number; y: number }[] = [];
      const out: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const carrier = 2 * Math.PI * 20 * u;
        const msg = 2 * Math.PI * 1.5 * u;
        const noise =
          0.3 * (Math.sin(u * 913 + time * 12) * 0.6 + Math.sin(u * 2137 + time * 19) * 0.4);
        const v =
          mode === 'am'
            ? (1 + 0.75 * Math.sin(msg)) * Math.sin(carrier) * 0.42 + noise
            : 0.55 * Math.sin(carrier + 3 * Math.sin(msg)) + noise;
        raw.push({ x: u * w, y: mid - v * scale });
        out.push({ x: u * w, y: mid - (limiter ? clamp(v, -LIMIT, LIMIT) : v) * scale });
      }
      if (limiter) drawDashedPath(ctx, raw, SCOPE_COLORS.amber);
      drawPhosphorPath(
        ctx,
        out,
        limiter && mode === 'fm' ? SCOPE_COLORS.emerald : SCOPE_COLORS.blue,
      );
      if (limiter) {
        for (const sign of [-1, 1]) {
          drawDashedPath(
            ctx,
            [
              { x: box.x0, y: mid - sign * LIMIT * scale },
              { x: box.x1, y: mid - sign * LIMIT * scale },
            ],
            SCOPE_COLORS.crimson,
            1.2,
          );
        }
      }
      drawReadout(
        ctx,
        mode === 'am' ? 'AM 调幅载波' : 'FM 调频载波',
        box.x0 + 2,
        readoutTopY,
        SCOPE_COLORS.blue,
      );
      drawReadout(
        ctx,
        limiter ? '限幅器已打开' : '限幅器关闭',
        w - 12,
        readoutTopY,
        limiter ? SCOPE_COLORS.amber : SCOPE_COLORS.axisText,
        'right',
      );
      drawReadout(
        ctx,
        limiter
          ? mode === 'am'
            ? '包络被削平，音乐一起没了'
            : '毛刺削净，旋律还在'
          : '雷暴毛刺直接叠在波形上',
        w - 12,
        readoutBottomY(h),
        limiter && mode === 'am' ? SCOPE_COLORS.crimson : SCOPE_COLORS.axisText,
        'right',
      );
    },
    [limiter, mode],
  );

  const drawCurve = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const box = plotBox(w, h, 36, 14);
      const xOf = (b: number): number => box.x0 + ((b - 0.5) / 9.5) * box.w;
      const yOf = (db: number): number => box.y0 + ((45 - db) / 55) * box.h;
      const outPts: { x: number; y: number }[] = [];
      const inPts: { x: number; y: number }[] = [];
      for (let b = 0.5; b <= 10.0001; b += 0.05) {
        const l = fmLink(b, FM_KHZ, gammaDb);
        outPts.push({ x: xOf(b), y: yOf(clamp(l.snrOutDb, -10, 45)) });
        inPts.push({ x: xOf(b), y: yOf(clamp(l.snrInDb, -10, 45)) });
      }
      drawDashedPath(ctx, inPts, SCOPE_COLORS.amber);
      drawDashedPath(
        ctx,
        [
          { x: box.x0, y: yOf(10) },
          { x: box.x1, y: yOf(10) },
        ],
        SCOPE_COLORS.crimson,
        1.4,
      );
      drawPhosphorPath(ctx, outPts, SCOPE_COLORS.blue);
      drawGlowDot(
        ctx,
        xOf(beta),
        yOf(clamp(snrOut, -10, 45)),
        4,
        below ? SCOPE_COLORS.crimson : clearZone ? SCOPE_COLORS.emerald : SCOPE_COLORS.amber,
      );
      drawScopeText(ctx, '45', box.x0 - 8, box.y0 + 13, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, '10', box.x0 - 6, yOf(10), SCOPE_COLORS.crimson, 9, 'right');
      drawScopeText(ctx, '-10', box.x0 - 6, box.y1 - 5, SCOPE_COLORS.axisText, 9, 'right');
      drawScopeText(ctx, 'β 0.5', box.x0, box.y1 - 4, SCOPE_COLORS.axisText, 9);
      drawScopeText(ctx, '10', box.x1, box.y1 - 4, SCOPE_COLORS.axisText, 9, 'right');
      drawReadout(ctx, '输出 SNR 实线 · 输入 SNR 虚线', box.x0 + 26, readoutTopY, SCOPE_COLORS.axisText);
      drawReadout(
        ctx,
        '教学经验门限模型',
        w - 14,
        readoutBottomY(h),
        SCOPE_COLORS.axisText,
        'right',
      );
    },
    [below, beta, clearZone, gammaDb, snrOut],
  );

  const drawBoss = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      const box = plotBox(w, h, 36, 14);
      const mid = (box.y0 + box.y1) / 2;
      const scale = box.h * 0.32;
      const steps = Math.max(280, Math.floor(w));
      const pts: { x: number; y: number }[] = [];
      const noiseAmp = clamp(Math.pow(10, -snrOut / 20) * 1.1, 0, 0.5);
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const carrier = 2 * Math.PI * 20 * u;
        const msg = 2 * Math.PI * 1.5 * u;
        const noise =
          noiseAmp * (Math.sin(u * 913 + time * 12) * 0.6 + Math.sin(u * 2137 + time * 19) * 0.4);
        const v =
          mode === 'am'
            ? (1 + 0.75 * Math.sin(msg)) * Math.sin(carrier) * 0.42 + noise
            : 0.55 * Math.sin(carrier + beta * Math.sin(msg)) + noise;
        pts.push({ x: box.x0 + u * box.w, y: mid - v * scale });
      }
      drawPhosphorPath(
        ctx,
        pts,
        bossReady ? SCOPE_COLORS.emerald : below ? SCOPE_COLORS.crimson : SCOPE_COLORS.blue,
      );
      drawReadout(
        ctx,
        round === 1 ? '回合 1 · 频道限宽抢修' : '回合 2 · 暴雨骤然加剧',
        box.x0 + 2,
        readoutTopY,
        round === 1 ? SCOPE_COLORS.blue : SCOPE_COLORS.crimson,
      );
      drawReadout(
        ctx,
        `输出 ${snrOut.toFixed(1)} dB`,
        w - 14,
        readoutTopY,
        snrOut >= 34 ? SCOPE_COLORS.emerald : SCOPE_COLORS.crimson,
        'right',
      );
      drawReadout(
        ctx,
        mode === 'am'
          ? 'AM 模式 · 易受幅度干扰'
          : below
            ? '已跌破门限悬崖'
            : '守在门限之上',
        w - 14,
        readoutBottomY(h),
        mode === 'am' ? SCOPE_COLORS.amber : below ? SCOPE_COLORS.crimson : SCOPE_COLORS.emerald,
        'right',
      );
    },
    [below, beta, bossReady, mode, round, snrOut],
  );

  /* ── 控件 ───────────────────────────────── */

  const bandwidthMeter = (
    <div className="min-w-[180px] flex-1">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="readout text-[10.5px] text-ink-muted">
          {mode === 'am' ? 'AM 占用带宽 B = 2 f_m' : '卡森带宽 B = 2(β + 1) f_m'}
        </span>
        <span
          className="readout min-w-[76px] text-right text-[12px] font-semibold"
          style={{ color: bandwidth <= B_BUDGET ? '#34d399' : '#fb7185' }}
        >
          {bandwidth.toFixed(0)} kHz
        </span>
      </div>
      <div className="relative h-[7px] overflow-hidden rounded-full bg-[rgba(148,163,184,0.16)]">
        <div
          className="h-full rounded-full transition-[width] duration-150"
          style={{
            width: `${Math.min(100, (bandwidth / 330) * 100)}%`,
            background:
              bandwidth <= B_BUDGET
                ? 'linear-gradient(90deg, rgba(56,189,248,0.5), #38bdf8)'
                : 'linear-gradient(90deg, rgba(251,113,133,0.5), #fb7185)',
            boxShadow: '0 0 10px rgba(56,189,248,0.5)',
          }}
        />
        {act === 'boss' ? (
          <span
            className="absolute top-0 h-full w-[2px] bg-signal-amber"
            style={{ left: `${(B_BUDGET / 330) * 100}%`, boxShadow: '0 0 8px #f59e0b' }}
          />
        ) : null}
      </div>
    </div>
  );

  const hintCard = act === 'prep1' ? CARD_BY_ID[CARDS.prep1] : CARD_BY_ID[CARDS.prep2];
  const card = lesson.cardId ? CARD_BY_ID[lesson.cardId] : null;
  const activeHints = act === 'boss' ? hintCard.bossHints : hintCard.hints;

  const controls = (
    <div className="paper-card p-3">
      {act === 'prep1' ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            ariaLabel="调制方式"
            options={[
              { value: 'am', label: 'AM 调幅' },
              { value: 'fm', label: 'FM 调频' },
            ]}
            value={mode}
            onChange={setMode}
          />
          <button
            type="button"
            className={`btn ${limiter ? 'btn-primary' : ''}`}
            onClick={() => {
              setLimiter((v) => !v);
              sfx.combo(limiter ? 1 : 3);
            }}
          >
            <Zap size={14} strokeWidth={1.75} />
            {limiter ? '限幅器：开' : '打开限幅器'}
          </button>
        </div>
      ) : act === 'prep2' ? (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <div className="min-w-[200px] flex-1">
            <ControlSlider
              label="调频指数 β"
              sublabel="DEVIATION"
              value={beta}
              min={0.5}
              max={10}
              step={0.1}
              decimals={1}
              onChange={setBeta}
            />
          </div>
          {bandwidthMeter}
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <div className="min-w-[170px] flex-1">
            <ControlSlider
              label="调频指数 β"
              sublabel={mode === 'am' ? 'AM 无调频指数，请先切到 FM' : 'DEVIATION'}
              value={beta}
              min={0.5}
              max={10}
              step={0.1}
              decimals={1}
              disabled={mode === 'am'}
              onChange={setBeta}
            />
          </div>
          {round === 2 ? (
            <div className="min-w-[170px] flex-1">
              <ControlSlider
                label="备用发射功率"
                sublabel="BATTERY"
                value={power}
                min={0}
                max={12}
                step={0.5}
                decimals={1}
                unit="dB"
                tone={power > P_BUDGET ? 'alert' : 'default'}
                onChange={setPower}
              />
            </div>
          ) : null}
          {bandwidthMeter}
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {act === 'boss' ? (
          <SegmentedControl
            ariaLabel="调制方式"
            options={[
              { value: 'am', label: 'AM' },
              { value: 'fm', label: 'FM' },
            ]}
            value={mode}
            onChange={setMode}
          />
        ) : null}
        <button
          type="button"
          className={`btn ${audition ? 'btn-primary' : ''}`}
          onClick={() => setAudition((v) => !v)}
        >
          {audition ? <Square size={13} strokeWidth={1.75} /> : <Play size={13} strokeWidth={1.75} />}
          {audition ? '停止试听' : '试听对比'}
        </button>
        {act === 'prep1' ? (
          <span className="text-[10.5px] text-ink-muted">教学示意音效</span>
        ) : null}
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            sfx.tick();
            lesson.resetAct();
            setAudition(false);
            if (act === 'prep1') {
              setLimiter(false);
              setMode('am');
              setSeenAmLimited(false);
              setSeenFmLimited(false);
            } else if (act === 'prep2') {
              setBeta(2);
              setFellOff(false);
            } else {
              setBeta(2);
              setPower(0);
              setMode('fm');
            }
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
              disabled={!bossReady}
              onClick={() => {
                setRound(2);
                setAudition(false);
                sfx.combo(2);
              }}
            >
              广播已稳 · 进入暴雨
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-verify"
              disabled={!bossReady}
              onClick={() => lesson.finishChapter(!lesson.usedHints)}
            >
              电台已救回
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          )
        ) : (
          <button
            type="button"
            className="btn btn-verify"
            disabled={act === 'prep1' ? !limiterReady : !cliffReady}
            onClick={lesson.markReady}
            title={
              (act === 'prep1' ? limiterReady : cliffReady)
                ? '进入顿悟验证'
                : '先在画布上完成本关的探索'
            }
          >
            验证我的发现
          </button>
        )}
      </div>

      {act === 'boss' ? (
        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-secondary">
          {round === 1
            ? '频道总宽有上限，暖金刻度就是红线。清晰度和带宽要一起权衡。'
            : '暴雨把信道压低了 6 dB，你刚才的 β 掉进了 2-2 学过的「FM 门限悬崖」！可以调小 β 缩窄带宽少放噪声，或增加备用功率抬回门限之上（电池上限 7 dB）。'}
        </p>
      ) : null}
    </div>
  );

  const stage =
    act === 'prep1' ? (
      <div>
        <div className="mb-2 flex items-start gap-2 rounded-xl border border-signal-amber/30 bg-signal-amber/6 px-3 py-1.5">
          <Quote size={14} strokeWidth={1.75} className="mt-0.5 shrink-0 text-signal-amber" />
          <p className="text-[12.5px] italic leading-relaxed text-ink-secondary">
            噪声是耳朵里的恶臭，是未经驯化的音乐。
            <span className="readout ml-1.5 not-italic text-[10px] text-ink-muted">
              — Ambrose Bierce《魔鬼辞典》
            </span>
          </p>
        </div>
        <OscilloscopeCanvas
          draw={drawCarrier}
          className="h-[240px] lg:h-[250px]"
          ariaLabel="限幅器前后的载波波形"
          graticule={{ cols: 10, rows: 4 }}
        />
      </div>
    ) : (
      <OscilloscopeCanvas
        draw={act === 'prep2' ? drawCurve : drawBoss}
        className={act === 'prep2' ? 'h-[250px] lg:h-[285px]' : 'h-[250px] lg:h-[256px]'}
        ariaLabel={act === 'prep2' ? '信噪比与门限曲线' : '风暴电台载波'}
        graticule={{ cols: 10, rows: 5 }}
      />
    );

  return (
    <>
      <StudyWorkbench
        chapter={CHAPTER}
        steps={[
          { id: 'prep1', label: '探索 1 · 限幅器', done: Boolean(state.cards[CARDS.prep1]) },
          { id: 'prep2', label: '探索 2 · 贪心代价', done: Boolean(state.cards[CARDS.prep2]) },
          { id: 'boss', label: '综合实战 · 电台抢修', done: state.chapters.armstrong.completed },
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
        hintBar={<MentorHintBar mentorId="armstrong" message={mentorLine} onAsk={onAsk} />}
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
          chapterId="armstrong"
          onClose={lesson.closeSummary}
          onNext={() => {
            lesson.closeSummary();
            onNavigate('pasupathy');
          }}
        />
      ) : null}
    </>
  );
}