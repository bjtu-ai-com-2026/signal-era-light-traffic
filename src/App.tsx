import { useState } from 'react';
import AchievementToast from './components/AchievementToast';
import ChapterGallery from './components/ChapterGallery';
import IronRingModal from './components/IronRingModal';
import MentorDrawer from './components/MentorDrawer';
import TopBar from './components/TopBar';
import { LEVELS } from './levels';
import { useHashRoute } from './state/useHashRoute';
import type { ActKey } from './data/actAsks';

export default function App() {
  const { route, navigate } = useHashRoute();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [act, setAct] = useState<ActKey>('prep1');
  const Level = route === 'home' || route === 'ritual' ? null : LEVELS[route];
  const mentorId = route === 'home' || route === 'ritual' ? 'pierce' : route;

  return (
    <div className="min-h-screen bg-page">
      <TopBar route={route} onNavigate={navigate} onAsk={() => setDrawerOpen(true)} />
      <main>
        {Level ? (
          <Level
            key={route}
            onNavigate={navigate}
            onAsk={() => setDrawerOpen(true)}
            onActChange={setAct}
          />
        ) : (
          <ChapterGallery onNavigate={navigate} />
        )}
      </main>
      {route === 'ritual' ? <IronRingModal onClose={() => navigate('home')} /> : null}
      <MentorDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mentorId={mentorId}
        act={act}
      />
      <AchievementToast />
    </div>
  );
}