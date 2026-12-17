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
import { StoryCutsceneView } from './components/StoryCutsceneView';
import { StoryModeView } from './components/StoryModeView';
import { STORY_CHAPTERS } from './data/boxers';
import {
  BoxerProfile,
  CareerSaveData,
  DifficultyLevel,
  FightResult,
  StoryCampUpgrades,
  StoryChapter,
  StoryMatchBuffs,
} from './types/boxing';
import {
  loadCareerSave,
  loadCustomBoxer,
  resetCareerProgress,
  saveCareerProgress,
  saveCustomBoxer,
} from './utils/storage';

type Screen =
  | 'menu'
  | 'story'
  | 'cutscene'
  | 'free'
  | 'creator'
  | 'online'
  | 'fight';

interface ActiveMatch {
  mode: 'story' | 'free' | 'online';
  opponent: BoxerProfile;
  playerBoxer: BoxerProfile;
  difficulty: DifficultyLevel;
  rounds: number;
  venue: string;
  storyChapter?: StoryChapter;
  storyBuffs?: StoryMatchBuffs;
  onlineSocket?: WebSocket;
  onlineYouSlot?: 0 | 1;
}

interface CutsceneState {
  mode: 'pre' | 'victory' | 'defeat';
  chapter: StoryChapter;
  opponent: BoxerProfile;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [save, setSave] = useState<CareerSaveData>(() => loadCareerSave());
  const [customBoxer, setCustomBoxer] = useState<BoxerProfile>(() =>
    loadCustomBoxer(),
  );
  const [activeMatch, setActiveMatch] = useState<ActiveMatch | null>(null);
  const [cutsceneState, setCutsceneState] = useState<CutsceneState | null>(
    null,
  );
  const [lastStoryOutcome, setLastStoryOutcome] = useState<
    'victory' | 'defeat' | null
  >(null);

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

  const handleUpgradeCamp = useCallback((stat: keyof StoryCampUpgrades) => {
    setSave((prev) => {
      const currentLevel = prev.campUpgrades[stat] ?? 0;
      const cost = currentLevel + 1;
      if (currentLevel >= 5 || prev.trainingPoints < cost) {
        return prev;
      }
      const next: CareerSaveData = {
        ...prev,
        trainingPoints: prev.trainingPoints - cost,
        campUpgrades: {
          ...prev.campUpgrades,
          [stat]: currentLevel + 1,
        },
      };
      saveCareerProgress(next);
      return next;
    });
  }, []);

  const handleStartStoryChapter = useCallback(
    (chapter: StoryChapter, opponent: BoxerProfile) => {
      setLastStoryOutcome(null);
      setCutsceneState({ mode: 'pre', chapter, opponent });
      setScreen('cutscene');
    },
    [],
  );

  const handleWatchVictoryCutscene = useCallback(
    (chapter: StoryChapter, opponent: BoxerProfile) => {
      setCutsceneState({ mode: 'victory', chapter, opponent });
      setScreen('cutscene');
    },
    [],
  );

  const handleProceedFromPreCutscene = useCallback(
    (choiceBuffs: StoryMatchBuffs) => {
      if (!cutsceneState) return;
      const camp = save.campUpgrades;
      const combinedBuffs: StoryMatchBuffs = {
        powerBonus: choiceBuffs.powerBonus + camp.powerLevel * 0.05,
        defenseBonus: choiceBuffs.defenseBonus + camp.defenseLevel * 0.05,
        staminaBonus: choiceBuffs.staminaBonus + camp.speedLevel * 0.03,
        speedBonus: camp.speedLevel * 0.04,
        chinBonus: camp.chinLevel * 6,
        startRage: choiceBuffs.startRage,
      };
      setLastStoryOutcome(null);
      setActiveMatch({
        mode: 'story',
        opponent: cutsceneState.opponent,
        playerBoxer: customBoxer,
        difficulty: cutsceneState.chapter.difficulty,
        rounds: cutsceneState.chapter.rounds,
        venue: cutsceneState.chapter.venue,
        storyChapter: cutsceneState.chapter,
        storyBuffs: combinedBuffs,
      });
      setCutsceneState(null);
      setScreen('fight');
    },
    [cutsceneState, customBoxer, save.campUpgrades],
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

      if (activeMatch?.mode === 'story') {
        setLastStoryOutcome(playerWon ? 'victory' : 'defeat');
      }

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

        if (activeMatch?.mode === 'story' && activeMatch.storyChapter) {
          const ch = activeMatch.storyChapter;
          if (playerWon) {
            const firstClear = !next.completedChapters.includes(ch.chapter);
            if (firstClear) {
              next.completedChapters.push(ch.chapter);
              next.trainingPoints += ch.trainingPointsReward;
            } else {
              next.trainingPoints += 1;
            }
            if (!next.belts.includes(ch.beltName)) {
              next.belts.push(ch.beltName);
            }
            if (
              ch.chapter >= next.unlockedChapter &&
              ch.chapter < STORY_CHAPTERS.length
            ) {
              next.unlockedChapter = ch.chapter + 1;
            }
          } else {
            // Consolation training point so players can strengthen at camp
            next.trainingPoints += 1;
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

    if (
      activeMatch?.mode === 'story' &&
      activeMatch.storyChapter &&
      lastStoryOutcome
    ) {
      setCutsceneState({
        mode: lastStoryOutcome,
        chapter: activeMatch.storyChapter,
        opponent: activeMatch.opponent,
      });
      setActiveMatch(null);
      setLastStoryOutcome(null);
      setScreen('cutscene');
      return;
    }

    const nextScreen: Screen =
      activeMatch?.mode === 'story'
        ? 'story'
        : activeMatch?.mode === 'online'
          ? 'online'
          : 'free';
    setScreen(nextScreen);
    setActiveMatch(null);
    setLastStoryOutcome(null);
  }, [activeMatch, lastStoryOutcome]);

  const handleResetCareer = useCallback(() => {
    setSave(resetCareerProgress());
  }, []);

  if (screen === 'cutscene' && cutsceneState) {
    return (
      <StoryCutsceneView
        mode={cutsceneState.mode}
        chapter={cutsceneState.chapter}
        opponent={cutsceneState.opponent}
        playerBoxer={customBoxer}
        onProceedToFight={handleProceedFromPreCutscene}
        onFinishCutscene={() => {
          setCutsceneState(null);
          setScreen('story');
        }}
      />
    );
  }

  if (screen === 'fight' && activeMatch) {
    return (
      <FightViewport
        opponent={activeMatch.opponent}
        playerBoxer={activeMatch.playerBoxer}
        difficulty={activeMatch.difficulty}
        totalRounds={activeMatch.rounds}
        venueLabel={activeMatch.venue}
        storyBuffs={activeMatch.storyBuffs}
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
        onWatchVictoryCutscene={handleWatchVictoryCutscene}
        onUpgradeCamp={handleUpgradeCamp}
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
