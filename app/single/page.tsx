"use client";

import { useState } from "react";
import Link from "next/link";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import CpuGame from "./CpuGame";
import SoloGame from "./SoloGame";
import type { CpuDifficulty } from "../../utils/yahtzee-cpu";
import styles from "./page.module.css";

type Screen = "choose" | "difficulty" | "solo" | "cpu";

const difficulties: { level: CpuDifficulty; number: string; description: string }[] = [
  { level: "easy", number: "01", description: "A relaxed opponent that makes unpredictable choices." },
  { level: "medium", number: "02", description: "A balanced opponent that looks for good scoring chances." },
  { level: "hard", number: "03", description: "A strategic opponent that weighs the value of every category." },
];

export default function SinglePlayer() {
  const [screen, setScreen] = useState<Screen>("choose");
  const [difficulty, setDifficulty] = useState<CpuDifficulty | null>(null);

  if (screen === "solo") return <SoloGame />;
  if (screen === "cpu" && difficulty) {
    return (
      <CpuGame
        difficulty={difficulty}
        onChangeDifficulty={() => setScreen("difficulty")}
      />
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        {screen === "difficulty" ? (
          <button type="button" className={styles.back} onClick={() => setScreen("choose")}>
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
            Back to game options
          </button>
        ) : (
          <Link className={styles.back} href="/">
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
            Back to game modes
          </Link>
        )}
        {screen === "choose" ? (
          <>
            <p className={styles.eyebrow}>CHOOSE HOW TO PLAY</p>
            <h1>Just you<br />or face the <em>CPU?</em></h1>
            <p className={styles.intro}>Play at your own pace, or take on a computer opponent in a full match.</p>
            <div className={styles.choices} aria-label="Choose a single-player mode">
              <button type="button" className={styles.choice} onClick={() => setScreen("solo")}>
                <span className={styles.choiceNumber}>01</span>
                <strong>Just you</strong>
                <span>Play solo and chase your best score.</span>
              </button>
              <button type="button" className={styles.choice} onClick={() => setScreen("difficulty")}>
                <span className={styles.choiceNumber}>02</span>
                <strong>Against CPU</strong>
                <span>Play a head-to-head match with a CPU opponent.</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <p className={styles.eyebrow}>CHOOSE YOUR CHALLENGE</p>
            <h1>How tough<br />is your <em>opponent?</em></h1>
            <p className={styles.intro}>Pick a CPU level. You can start a fresh match at another difficulty whenever you like.</p>
            <div className={`${styles.choices} ${styles.difficulties}`} aria-label="CPU difficulty">
              {difficulties.map(({ level, number, description }) => (
                <button
                  key={level}
                  type="button"
                  className={styles.choice}
                  onClick={() => {
                    setDifficulty(level);
                    setScreen("cpu");
                  }}
                >
                  <span className={styles.choiceNumber}>{number}</span>
                  <strong>{level[0].toUpperCase() + level.slice(1)}</strong>
                  <span>{description}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
