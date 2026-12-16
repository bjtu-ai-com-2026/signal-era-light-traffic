import { useCallback, useEffect, useState } from 'react';
import { CHAPTER_BY_SLUG, CHAPTERS } from '../data/chapters';
import type { ChapterId } from '../types/game';

export type Route = 'home' | 'ritual' | ChapterId;

function parseHash(hash: string): Route {
  const slug = hash.replace(/^#\/?/, '').split('/')[0];
  if (slug === 'ritual') return 'ritual';
  const chapter = CHAPTER_BY_SLUG[slug];
  return chapter ? chapter.id : 'home';
}

function hashOf(route: Route): string {
  if (route === 'home') return '#/';
  if (route === 'ritual') return '#/ritual';
  const found = CHAPTERS.find((c) => c.id === route);
  return `#/${found ? found.slug : ''}`;
}

export function useHashRoute(): { route: Route; navigate: (route: Route) => void } {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? 'home' : parseHash(window.location.hash),
  );

  useEffect(() => {
    const onChange = (): void => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    const hash = hashOf(next);
    if (window.location.hash !== hash) window.location.hash = hash;
    else setRoute(next);
    window.scrollTo({ top: 0 });
  }, []);

  return { route, navigate };
}