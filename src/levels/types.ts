import type { ActKey } from '../data/actAsks';
import type { Route } from '../state/useHashRoute';

export interface LevelProps {
  onNavigate: (route: Route) => void;
  onAsk: () => void;
  onActChange: (act: ActKey) => void;
}
