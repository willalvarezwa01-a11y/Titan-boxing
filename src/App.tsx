import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { BoxerCreatorView } from './components/BoxerCreatorView';
import { FightViewport } from './components/FightViewport';
import { FreeFightView } from './components/FreeFightView';
import { MainMenu } from './components/MainMenu';
import {
  OnlineLobbyView,
  OnlineMatchStartPayload,
} from './components/OnlineLobbyView';
import { StoryModeView } from './components/StoryModeView';
import { STORY_CHAPTERS } from './data/boxers';
import {
  BoxerProfile,
  CareerSaveData,
  DifficultyLevel,
  FightResult,
  StoryChapter,
} from './types/boxing';
import {
  loadCareerSave,
  loadCustomBoxer,
  resetCareerProgress,
  saveCareerProgress,
  saveCustomBoxer,
} from './utils/storage';

type Screen = 'menu' | 'story' | 'free' | 'creator' | 'online' | 'fight';

interface ActiveMatch {
  mode: 'story' | 'free' | 'online';
  opponent: BoxerProfile;
  playerBoxer: BoxerProfile;
  difficulty: DifficultyLevel;
  rounds: number;
  venue: string;
  storyChapter?: StoryChapter;
  onlineSocket?: WebSocket;
  onlineYouSlot?: 0 | 1;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [save, setSave] = useState<CareerSaveData>(() => loadCareerSave());
  const [customBoxer, setCustomBoxer] = useState<BoxerProfile>(() =>
    loadCustomBoxer(),
  );
  const [activeMatch, setActiveMatch] = useState<ActiveMatch | null>(null);

  useEffect(() => {
    soundEngine.setMusicMode(screen === 'fight' ? 'fight' : 'menu');
  }, [screen]);

  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAudio();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const handleSaveCustomBoxer = useCallback((boxer: BoxerProfile) => {
    setCustomBoxer(boxer);
    saveCustomBoxer(boxer);
  }, []);

  const handleStartStoryChapter = useCallback(
    (chapter: StoryChapter, opponent: BoxerProfile) => {
      setActiveMatch({
        mode: 'story',
        opponent,
        playerBoxer: customBoxer,
        difficulty: chapter.difficulty,
        rounds: chapter.rounds,
        venue: chapter.venue,
        storyChapter: chapter,
      });
      setScreen('fight');
    },
    [customBoxer],
  );

  const handleStartFreeFight = useCallback(
    (
      opponent: BoxerProfile,
      difficulty: DifficultyLevel,
      rounds: number,
    ) => {
      setActiveMatch({
        mode: 'free',
        opponent,
        playerBoxer: customBoxer,
        difficulty,
        rounds,
        venue: 'Arena Titanes · Combate Libre',
      });
      setScreen('fight');
    },
    [customBoxer],
  );

  const handleOnlineMatchReady = useCallback(
    (payload: OnlineMatchStartPayload) => {
      setActiveMatch({
        mode: 'online',
        opponent: payload.opponent,
        playerBoxer: payload.playerBoxer,
        difficulty: 'campeon',
        rounds: payload.totalRounds,
        venue: 'Arena Global Online PvP',
        onlineSocket: payload.socket,
        onlineYouSlot: payload.youSlot,
      });
      setScreen('fight');
    },
    [],
  );

  const handleFightComplete = useCallback(
    (result: FightResult) => {
      const playerWon =
        result.outcome === 'player_ko' ||
        result.outcome === 'player_decision';

      setSave((prev) => {
        const next: CareerSaveData = {
          ...prev,
          wins: prev.wins + (playerWon ? 1 : 0),
          losses: prev.losses + (playerWon ? 0 : 1),
          kos: prev.kos + (result.outcome === 'player_ko' ? 1 : 0),
          bestCombo: Math.max(prev.bestCombo, result.maxCombo),
          fastestKoSec:
            result.outcome === 'player_ko'
              ? prev.fastestKoSec === null
                ? result.timeElapsedSec
                : Math.min(prev.fastestKoSec, result.timeElapsedSec)
              : prev.fastestKoSec,
          completedChapters: [...prev.completedChapters],
          belts: [...prev.belts],
        };

        if (playerWon && activeMatch?.mode === 'story' && activeMatch.storyChapter) {
          const ch = activeMatch.storyChapter;
          if (!next.completedChapters.includes(ch.chapter)) {
            next.completedChapters.push(ch.chapter);
          }
          if (!next.belts.includes(ch.beltName)) {
            next.belts.push(ch.beltName);
          }
          if (ch.chapter >= next.unlockedChapter && ch.chapter < STORY_CHAPTERS.length) {
            next.unlockedChapter = ch.chapter + 1;
          }
        }

        saveCareerProgress(next);
        return next;
      });
    },
    [activeMatch],
  );

  const handleExitFight = useCallback(() => {
    if (activeMatch?.onlineSocket) {
      activeMatch.onlineSocket.close();
    }
    const nextScreen: Screen =
      activeMatch?.mode === 'story'
        ? 'story'
        : activeMatch?.mode === 'online'
          ? 'online'
          : 'free';
    setScreen(nextScreen);
    setActiveMatch(null);
  }, [activeMatch]);

  const handleResetCareer = useCallback(() => {
    setSave(resetCareerProgress());
  }, []);

  if (screen === 'fight' && activeMatch) {
    return (
      <FightViewport
        opponent={activeMatch.opponent}
        playerBoxer={activeMatch.playerBoxer}
        difficulty={activeMatch.difficulty}
        totalRounds={activeMatch.rounds}
        venueLabel={activeMatch.venue}
        onlineSocket={activeMatch.onlineSocket}
        onlineYouSlot={activeMatch.onlineYouSlot}
        onFightComplete={handleFightComplete}
        onExitFight={handleExitFight}
      />
    );
  }

  if (screen === 'creator') {
    return (
      <BoxerCreatorView
        initialBoxer={customBoxer}
        onSaveBoxer={handleSaveCustomBoxer}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'online') {
    return (
      <OnlineLobbyView
        customBoxer={customBoxer}
        onOpenCreator={() => setScreen('creator')}
        onMatchReady={handleOnlineMatchReady}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'story') {
    return (
      <StoryModeView
        save={save}
        onStartChapter={handleStartStoryChapter}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'free') {
    return (
      <FreeFightView
        onStartFreeFight={handleStartFreeFight}
        onBack={() => setScreen('menu')}
      />
    );
  }

  return (
    <MainMenu
      save={save}
      customBoxer={customBoxer}
      onOpenStory={() => setScreen('story')}
      onOpenFreeFight={() => setScreen('free')}
      onOpenCreator={() => setScreen('creator')}
      onOpenOnline={() => setScreen('online')}
      onResetCareer={handleResetCareer}
    />
  );
}
