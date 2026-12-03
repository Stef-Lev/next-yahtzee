"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { faCircleInfo, faVolumeHigh, faVolumeXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ReactNode } from "react";
import Die from "../Die/Die";
import ScoreTable from "../ScoreTable/ScoreTable";
import YahtzeeCelebration from "../YahtzeeCelebration/YahtzeeCelebration";
import { categories, isNewYahtzeeRoll, scoreOptions, totals, type Category, type Game } from "../../utils/yahtzee";
import styles from "./GameBoard.module.css";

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
  scoreTable?: ReactNode;
  children?: ReactNode;
};

export default function GameBoard({
  game, scoreGame, canPlay, finished, completionMessage, singlePlayer = false, instructions,
  onRoll, onHold, onScore, onReset, scoreTable, children,
}: Props) {
  const [audioMuted, setAudioMuted] = useState(false);
  const backgroundMusic = useRef<HTMLAudioElement | null>(null);
  const diceRollSound = useRef<HTMLAudioElement | null>(null);
  const yahtzeeSound = useRef<HTMLAudioElement | null>(null);
  const previousGame = useRef(game);
  const turn = categories.filter((category) => game.scores[category] !== null).length + 1;
  const heldCount = game.dice.filter((die) => die.held).length;
  const total = totals(scoreGame).total;
  const options = canPlay && scoreGame === game ? scoreOptions(game) : {};

  useEffect(() => {
    const music = backgroundMusic.current;
    if (!music) return;

    music.volume = 0.2;
    void music.play().catch(() => {
      music.muted = true;
      setAudioMuted(true);
    });
    return () => music.pause();
  }, []);

  useEffect(() => {
    const previous = previousGame.current;
    const rolledDice = game.rollsLeft < previous.rollsLeft &&
      game.dice.some((die, index) => die.rollId > (previous.dice[index]?.rollId ?? 0));

    if (rolledDice && !audioMuted) {
      const rollSound = diceRollSound.current ?? new Audio("/audio/dice_roll.mp3");
      diceRollSound.current = rollSound;
      rollSound.currentTime = 0;
      void rollSound.play().catch(() => setAudioMuted(true));

      if (isNewYahtzeeRoll(previous, game)) {
        const yahtzee = yahtzeeSound.current ?? new Audio("/audio/yahtzee.mp3");
        yahtzeeSound.current = yahtzee;
        yahtzee.currentTime = 0;
        void yahtzee.play().catch(() => setAudioMuted(true));
      }
    }

    previousGame.current = game;
  }, [audioMuted, game]);

  function toggleAudio() {
    const nextMuted = !audioMuted;
    setAudioMuted(nextMuted);
    if (nextMuted) {
      if (backgroundMusic.current) backgroundMusic.current.muted = true;
      backgroundMusic.current?.pause();
      diceRollSound.current?.pause();
      yahtzeeSound.current?.pause();
      return;
    }

    const music = backgroundMusic.current;
    if (music) {
      music.muted = false;
      music.volume = 0.2;
      void music.play().catch(() => {
        music.muted = true;
        setAudioMuted(true);
      });
    }
  }

  return (
    <main className={styles.page}>
      <audio ref={backgroundMusic} src="/audio/yahtzee_night.mp3" loop preload="auto" muted={audioMuted} aria-hidden="true" />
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
            <Link className={`${styles.resetButton} ${styles.infoButton}`} href="/instructions" aria-label="How to play Yahtzee">
              <FontAwesomeIcon icon={faCircleInfo} aria-hidden="true" />
              <span>How to play</span>
            </Link>
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={audioMuted ? "Unmute game audio" : "Mute game audio"}
              aria-pressed={!audioMuted}
              className={`${styles.resetButton} ${styles.audioButton}`}
            >
              <FontAwesomeIcon icon={audioMuted ? faVolumeXmark : faVolumeHigh} aria-hidden="true" />
            </button>
            {onReset ? (
              <button type="button" className={styles.resetButton} onClick={onReset}>New game</button>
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
    </main>
  );
}
