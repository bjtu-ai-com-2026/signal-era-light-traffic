import { describe, expect, it } from 'vitest';
import { audioEngine, sfx } from '../audio';

describe('audioEngine · 无头环境安全降级', () => {
  it('无 AudioContext 时报告不支持且不抛异常', () => {
    expect(audioEngine.supported).toBe(false);
    expect(audioEngine.unlock()).toBe(false);
    expect(audioEngine.isUnlocked).toBe(false);
  });

  it('连续合成与噪声接口静默 no-op', () => {
    expect(() => {
      audioEngine.playTone({ harmonics: [1, 0.5, 0.2], frequency: 440 });
      audioEngine.setNoise(0.4);
      audioEngine.stopTone();
      audioEngine.stopNoise();
      audioEngine.stopAll();
    }).not.toThrow();
  });

  it('全部 Game Juice 微音效可安全调用', () => {
    expect(() => {
      sfx.tick();
      sfx.lockIn();
      sfx.hitBoss();
      for (let step = 1; step <= 6; step += 1) sfx.combo(step);
      sfx.alarm();
      sfx.victory();
    }).not.toThrow();
  });

  it('静音开关在无上下文时也不抛异常', () => {
    expect(() => {
      audioEngine.setMuted(true);
      audioEngine.setMuted(false);
    }).not.toThrow();
    expect(audioEngine.isMuted).toBe(false);
  });
});