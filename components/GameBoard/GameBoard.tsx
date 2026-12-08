"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { faGear, faVolumeHigh, faVolumeXmark, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ReactNode } from "react";
import Die from "../Die/Die";
import ScoreTable from "../ScoreTable/ScoreTable";
import YahtzeeCelebration from "../YahtzeeCelebration/YahtzeeCelebration";
import { categories, isNewYahtzeeRoll, scoreOptions, totals, type Category, type Game } from "../../utils/yahtzee";
import styles from "./GameBoard.module.css";

type AudioSettings = {
  musicVolume: number;
  effectsVolume: number;
  lastMusicVolume: number;
  lastEffectsVolume: number;
};

type StoredAudioSettings = Pick<AudioSettings, "musicVolume" | "effectsVolume"> &
  Partial<Pick<AudioSettings, "lastMusicVolume" | "lastEffectsVolume">> & {
  musicMuted?: boolean;
  effectsMuted?: boolean;
};

const defaultAudioSettings: AudioSettings = {
  musicVolume: 20,
  effectsVolume: 100,
  lastMusicVolume: 20,
  lastEffectsVolume: 100,
};

function isValidVolume(volume: unknown): volume is number {
  return typeof volume === "number" && Number.isFinite(volume) && volume >= 0 && volume <= 100;
}

function isAudioSettings(value: unknown): value is StoredAudioSettings {
  if (typeof value !== "object" || value === null) return false;
  if (!("musicVolume" in value) || !("effectsVolume" in value)) return false;
  const validVolumes = isValidVolume(value.musicVolume) && isValidVolume(value.effectsVolume) &&
    (!("lastMusicVolume" in value) || isValidVolume(value.lastMusicVolume)) &&
    (!("lastEffectsVolume" in value) || isValidVolume(value.lastEffectsVolume));
  const validMuteSettings = (!("musicMuted" in value) || typeof value.musicMuted === "boolean") &&
    (!("effectsMuted" in value) || typeof value.effectsMuted === "boolean");
  return validVolumes && validMuteSettings;
}

function getAudioSettings(): AudioSettings {
  if (typeof window === "undefined") return defaultAudioSettings;
  try {
    const stored = window.localStorage.getItem("yahtzee-audio-settings");
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (isAudioSettings(parsed)) {
        return {
          musicVolume: parsed.musicMuted ? 0 : parsed.musicVolume,
          effectsVolume: parsed.effectsMuted ? 0 : parsed.effectsVolume,
          lastMusicVolume: parsed.lastMusicVolume && parsed.lastMusicVolume > 0
            ? parsed.lastMusicVolume
            : parsed.musicVolume || 50,
          lastEffectsVolume: parsed.lastEffectsVolume && parsed.lastEffectsVolume > 0
            ? parsed.lastEffectsVolume
            : parsed.effectsVolume || 50,
        };
      }
    }
  } catch (error) {
    console.error("Could not load saved audio settings", error);
  }
  return defaultAudioSettings;
}

type Props = {
  game: Game;
  scoreGame: Game;
  canPlay: boolean;
  finished: boolean;
  completionMessage: string;
  singlePlayer?: boolean;
  instructions: string;
  onRoll: () => void;
  onHold: (id: number) => void;
  onScore: (category: Category) => void;
  onReset?: () => void;
  onLeave?: () => void;
  scoreTable?: ReactNode;
  children?: ReactNode;
};

export default function GameBoard({
  game, scoreGame, canPlay, finished, completionMessage, singlePlayer = false, instructions,
  onRoll, onHold, onScore, onReset, onLeave, scoreTable, children,
}: Props) {
  const [audioSettings, setAudioSettings] = useState(getAudioSettings);
  const { musicVolume, effectsVolume, lastMusicVolume, lastEffectsVolume } = audioSettings;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const backgroundMusic = useRef<HTMLAudioElement | null>(null);
  const diceRollSound = useRef<HTMLAudioElement | null>(null);
  const yahtzeeSound = useRef<HTMLAudioElement | null>(null);
  const settingsButton = useRef<HTMLButtonElement | null>(null);
  const closeSettingsButton = useRef<HTMLButtonElement | null>(null);
  const musicStarted = useRef(false);
  const previousGame = useRef(game);
  const turn = categories.filter((category) => game.scores[category] !== null).length + 1;
  const heldCount = game.dice.filter((die) => die.held).length;
  const total = totals(scoreGame).total;
  const options = canPlay && scoreGame === game ? scoreOptions(game) : {};

  function updateMusicVolume(volume: number) {
    setAudioSettings((settings) => ({
      ...settings,
      musicVolume: volume,
      lastMusicVolume: volume > 0 ? volume : settings.lastMusicVolume,
    }));
  }

  function updateEffectsVolume(volume: number) {
    setAudioSettings((settings) => ({
      ...settings,
      effectsVolume: volume,
      lastEffectsVolume: volume > 0 ? volume : settings.lastEffectsVolume,
    }));
    for (const sound of [diceRollSound.current, yahtzeeSound.current]) {
      if (!sound) continue;
      sound.volume = volume / 100;
      if (volume === 0) sound.pause();
    }
  }

  function toggleMusicMute() {
    const nextVolume = musicVolume === 0 ? lastMusicVolume : 0;
    updateMusicVolume(nextVolume);
    if (nextVolume === 0) {
      const music = backgroundMusic.current;
      if (music) {
        music.muted = true;
        music.pause();
      }
    } else {
      playMusic(nextVolume);
    }
  }

  function toggleEffectsMute() {
    updateEffectsVolume(effectsVolume === 0 ? lastEffectsVolume : 0);
  }

  useEffect(() => {
    try {
      window.localStorage.setItem("yahtzee-audio-settings", JSON.stringify(audioSettings));
    } catch (error) {
      console.error("Could not save audio settings", error);
    }
  }, [audioSettings]);

  useEffect(() => {
    const music = backgroundMusic.current;
    if (!music) return;
    music.volume = musicVolume / 100;
    music.muted = musicVolume === 0;
    if (musicVolume === 0) {
      music.pause();
    } else if (!musicStarted.current) {
      musicStarted.current = true;
      void music.play().catch(() => music.pause());
    }
  }, [musicVolume]);

  useEffect(() => {
    if (!settingsOpen) return;
    closeSettingsButton.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSettingsOpen(false);
        settingsButton.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [settingsOpen]);

  function playMusic(volume = musicVolume) {
    const music = backgroundMusic.current;
    if (!music || volume === 0) return;
    music.muted = false;
    music.volume = volume / 100;
    void music.play().catch(() => music.pause());
  }

  function closeSettings() {
    setSettingsOpen(false);
    settingsButton.current?.focus();
  }

  useEffect(() => {
    const previous = previousGame.current;
    const rolledDice = game.rollsLeft < previous.rollsLeft &&
      game.dice.some((die, index) => die.rollId > (previous.dice[index]?.rollId ?? 0));

    if (rolledDice && effectsVolume > 0) {
      const rollSound = diceRollSound.current ?? new Audio("/audio/dice_roll.mp3");
      diceRollSound.current = rollSound;
      rollSound.volume = effectsVolume / 100;
      rollSound.currentTime = 0;
      void rollSound.play().catch(() => rollSound.pause());

      if (isNewYahtzeeRoll(previous, game)) {
        const yahtzee = yahtzeeSound.current ?? new Audio("/audio/yahtzee.mp3");
        yahtzeeSound.current = yahtzee;
        yahtzee.volume = effectsVolume / 100;
        yahtzee.currentTime = 0;
        void yahtzee.play().catch(() => yahtzee.pause());
      }
    }

    previousGame.current = game;
  }, [effectsVolume, game]);

  return (
    <main className={styles.page}>
      <audio ref={backgroundMusic} src="/audio/yahtzee_night.mp3" loop preload="auto" aria-hidden="true" />
      <YahtzeeCelebration game={game} />
      <div className={`${styles.game} ${children ? styles.multiplayer : ""} ${singlePlayer ? styles.singlePlayer : ""}`}>
        <header className={styles.topbar}>
          <Link className={styles.brand} href="/" aria-label="Yahtzee home">
            <Image className={styles.brandIcon} src="/logo.svg" alt="" width={42} height={42} />
            <div>
              <span className={styles.brandCaption}>THE CLASSIC DICE GAME</span>
              <h1>Yahtzee<span>.</span></h1>
            </div>
          </Link>
          <div className={styles.topbarActions}>
            <div className={styles.headerStat}>
              <span>TURN</span>
              <strong>{finished ? 13 : turn}<small> / 13</small></strong>
            </div>
            <div className={`${styles.headerStat} ${styles.headerTotal}`}>
              <span>TOTAL SCORE</span>
              <strong>{total}</strong>
            </div>
            <button
              ref={settingsButton}
              type="button"
              onClick={() => {
                setSettingsOpen(true);
                playMusic();
              }}
              aria-label="Audio settings"
              aria-haspopup="dialog"
              aria-expanded={settingsOpen}
              className={`${styles.resetButton} ${styles.audioButton}`}
            >
              <FontAwesomeIcon icon={faGear} aria-hidden="true" />
            </button>
            {onReset ? (
              <button type="button" className={styles.resetButton} onClick={onReset}>New game</button>
            ) : onLeave ? (
              <button type="button" className={`${styles.homeLink} ${styles.leaveButton}`} onClick={onLeave}>Leave room</button>
            ) : (
              <Link className={styles.homeLink} href="/">Leave room</Link>
            )}
          </div>
        </header>
        {children}
        <div className={styles.workspace}>
          <section className={styles.playArea} aria-label="Dice and controls">
            <div className={styles.diceSection}>
              <div className={styles.board}>
                <div className={styles.boardHeading}>
                  <span>THE ROLL</span>
                  <span>{heldCount} / 5 HELD</span>
                </div>
                <div className={styles.dice}>
                  {game.dice.map((die) => (
                    <Die key={die.id} die={die} disabled={!canPlay || game.rollsLeft === 3 || finished} onToggle={onHold} />
                  ))}
                </div>
                <p className={styles.boardHint}>Good things come in fives.</p>
              </div>
              <div className={styles.heldHeader}>
                <span>HELD DICE</span>
                <span>{heldCount} / 5</span>
              </div>
              <div className={styles.heldSlots} aria-hidden="true">
                {game.dice.map((die) => (
                  <span key={die.id} className={`${styles.heldSlot} ${die.held ? styles.heldSlotActive : ""}`}>
                    {die.held ? die.value : "·"}
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.controlsSection}>
              <div className={styles.controls}>
                <button type="button" className={styles.rollButton} onClick={onRoll} disabled={!canPlay || game.rollsLeft === 0 || finished}>
                  Roll dice
                </button>
                <div className={styles.rolls}>
                  <span>ROLLS LEFT</span>
                  <div className={styles.rollIndicators} aria-label={`${game.rollsLeft} rolls left`}>
                    {[1, 2, 3].map((number) => (
                      <span key={number} className={number <= game.rollsLeft ? styles.rollAvailable : ""} aria-hidden="true">
                        {number}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              {!finished && <p className={styles.instructions} aria-live="polite">{instructions}</p>}
            </div>
          </section>
          <section className={styles.scoreArea} aria-labelledby="scorecard-title">
            <div className={styles.scoreHeading}>
              <div>
                <p className={styles.eyebrow}>MAKE IT COUNT</p>
                <h2 id="scorecard-title">Scorecard</h2>
              </div>
              <span className={styles.scoreHint}>Choose a score<br />after rolling</span>
            </div>
            {scoreTable ?? <ScoreTable game={scoreGame} options={options} onScore={onScore} />}
          </section>
          {finished && (
            <div className={styles.gameCompleteOverlay} role="status" aria-live="polite">
              <div className={styles.gameCompleteCard}>
                <h2>{completionMessage}</h2>
                <p><strong>{total}</strong> points</p>
              </div>
            </div>
          )}
        </div>
      </div>
      {settingsOpen && (
        <section
          className={styles.settingsOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="audio-settings-title"
        >
          <header className={styles.settingsHeader}>
            <Link className={styles.brand} href="/" aria-label="Yahtzee home">
              <Image className={styles.brandIcon} src="/logo.svg" alt="" width={42} height={42} />
              <div>
                <span className={styles.brandCaption}>THE CLASSIC DICE GAME</span>
                <h1>Yahtzee<span>.</span></h1>
              </div>
            </Link>
            <button
              ref={closeSettingsButton}
              type="button"
              className={`${styles.resetButton} ${styles.settingsClose}`}
              onClick={closeSettings}
              aria-label="Close settings"
            >
              <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
            </button>
          </header>
          <div className={styles.settingsContent}>
            <p className={styles.eyebrow}>PREFERENCES</p>
            <h2 id="audio-settings-title">Audio settings</h2>
            <p className={styles.settingsDescription}>Adjust the music and game sounds to your liking.</p>
            <div className={styles.volumeControls}>
              <div className={styles.volumeControl}>
                <div className={styles.volumeLabel}>
                  <label htmlFor="music-volume">Music</label>
                </div>
                <div className={styles.volumeControlRow}>
                  <button
                    type="button"
                    className={styles.volumeMuteButton}
                    onClick={toggleMusicMute}
                    aria-label={musicVolume === 0 ? "Unmute music" : "Mute music"}
                    aria-pressed={musicVolume === 0}
                  >
                    <FontAwesomeIcon icon={musicVolume === 0 ? faVolumeXmark : faVolumeHigh} aria-hidden="true" />
                  </button>
                  <input
                    id="music-volume"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={musicVolume}
                    onChange={(event) => {
                      const volume = Number(event.target.value);
                      updateMusicVolume(volume);
                      if (volume > 0) playMusic(volume);
                    }}
                  />
                </div>
              </div>
              <div className={styles.volumeControl}>
                <div className={styles.volumeLabel}>
                  <label htmlFor="effects-volume">Sound effects</label>
                </div>
                <div className={styles.volumeControlRow}>
                  <button
                    type="button"
                    className={styles.volumeMuteButton}
                    onClick={toggleEffectsMute}
                    aria-label={effectsVolume === 0 ? "Unmute sound effects" : "Mute sound effects"}
                    aria-pressed={effectsVolume === 0}
                  >
                    <FontAwesomeIcon icon={effectsVolume === 0 ? faVolumeXmark : faVolumeHigh} aria-hidden="true" />
                  </button>
                  <input
                    id="effects-volume"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={effectsVolume}
                    onChange={(event) => updateEffectsVolume(Number(event.target.value))}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
