import type { ComponentType } from 'react';
import type { ChapterId } from '../types/game';
import Ch1Pierce from './ch1-pierce';
import Ch2Armstrong from './ch2-armstrong';
import Ch3Pasupathy from './ch3-pasupathy';
import Ch4Hamming from './ch4-hamming';
import Ch5Shannon from './ch5-shannon';
import type { LevelProps } from './types';

export const LEVELS: Record<ChapterId, ComponentType<LevelProps>> = {
  pierce: Ch1Pierce,
  armstrong: Ch2Armstrong,
  pasupathy: Ch3Pasupathy,
  hamming: Ch4Hamming,
  shannon: Ch5Shannon,
};

export type { LevelProps };
