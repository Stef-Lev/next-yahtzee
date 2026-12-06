import Link from "next/link";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import ScoreSymbol, { type SummaryIconKind } from "../../components/ScoreSymbol/ScoreSymbol";
import TutorialCard from "../../components/TutorialCard/TutorialCard";
import type { Category } from "../../utils/yahtzee";
import styles from "./page.module.css";

type ScoreRule = { category: Category; label: string; explanation: string };
type SummaryRule = { icon: SummaryIconKind; label: string; explanation: string };

const upperScores: ScoreRule[] = [
  { category: "one", label: "Ones", explanation: "Add the ones shown on all five dice." },
  { category: "two", label: "Twos", explanation: "Add the twos shown on all five dice." },
  { category: "three", label: "Threes", explanation: "Add the threes shown on all five dice." },
  { category: "four", label: "Fours", explanation: "Add the fours shown on all five dice." },
  { category: "five", label: "Fives", explanation: "Add the fives shown on all five dice." },
  { category: "six", label: "Sixes", explanation: "Add the sixes shown on all five dice." },
];

const lowerScores: ScoreRule[] = [
  { category: "threeOAK", label: "Three of a kind", explanation: "At least three matching dice; score the sum of all five." },
  { category: "fourOAK", label: "Four of a kind", explanation: "At least four matching dice; score the sum of all five." },
  { category: "fullHouse", label: "Full house", explanation: "Three of one number and two of another scores 25." },
  { category: "smallS", label: "Small straight", explanation: "Four consecutive numbers score 30." },
  { category: "largeS", label: "Large straight", explanation: "Five consecutive numbers score 40." },
  { category: "yahtzee", label: "Yahtzee", explanation: "Five matching dice score 50." },
  { category: "chance", label: "Chance", explanation: "Score the sum of all five dice." },
];

const summaryScores: SummaryRule[] = [
  { icon: "sum", label: "Sum", explanation: "The total of your Ones through Sixes scores." },
  { icon: "bonus", label: "63+", explanation: "Earn 35 bonus points when your upper-section total reaches 63." },
  { icon: "yahtzeeBonus", label: "Yahtzee bonus", explanation: "After scoring 50 in Yahtzee, each extra five-of-a-kind earns 100 points." },
];

export default function Instructions() {
  return (
    <main className={styles.page}>
      <article className={styles.shell}>
        <header className={styles.header}>
          <Link className={styles.back} href="/">
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
            Back to game modes
          </Link>
        </header>

        <div className={styles.intro}>
          <p className={styles.eyebrow}>THE CLASSIC DICE GAME</p>
          <h1>How to play Yahtzee</h1>
          <p>Score the most points by filling each of the 13 scorecard categories.</p>
        </div>

        <div className={styles.rulesGrid}>
          <TutorialCard aboveTitle="YOUR TURN" title="Roll, hold, and score" mode="dark" className={styles.turnCard}>
            <ol>
              <li>Roll all five dice. You can roll up to three times on a turn.</li>
              <li>Tap dice to hold them, then roll again to reroll the rest.</li>
              <li>After rolling, choose one open category and record its score. Each category can be used once.</li>
              <li>If your dice do not fit a useful category, you can still choose one and score zero.</li>
            </ol>
          </TutorialCard>

          <TutorialCard aboveTitle="UPPER SECTION" title="Ones through sixes" mode="light">
            <p className={styles.description}>Add together every die showing the selected number.</p>
            <ul className={styles.scoreList}>
              {upperScores.map(({ category, label, explanation }) => (
                <li key={category}>
                  <span className={styles.scoreSymbol} aria-hidden="true"><ScoreSymbol category={category} /></span>
                  <strong>{label}</strong>
                  <span>{explanation}</span>
                </li>
              ))}
            </ul>
          </TutorialCard>

          <TutorialCard aboveTitle="LOWER SECTION" title="Dice combinations" mode="light">
            <ul className={styles.scoreList}>
              {lowerScores.map(({ category, label, explanation }) => (
                <li key={category}>
                  <span className={styles.scoreSymbol} aria-hidden="true"><ScoreSymbol category={category} /></span>
                  <strong>{label}</strong>
                  <span>{explanation}</span>
                </li>
              ))}
            </ul>
          </TutorialCard>

          <TutorialCard aboveTitle="SCORECARD TOTALS" title="Reading the symbols" mode="light">
            <ul className={styles.scoreList}>
              {summaryScores.map(({ icon, label, explanation }) => (
                <li key={icon}>
                  <span className={styles.scoreSymbol} aria-hidden="true"><ScoreSymbol summary={icon} /></span>
                  <strong>{label}</strong>
                  <span>{explanation}</span>
                </li>
              ))}
            </ul>
            <div className={styles.extraYahtzee}>
              <p className={styles.extraLabel}>EXTRA YAHTZEE</p>
              <h3>Roll five of a kind again?</h3>
              <p>
                Use the roll as a Joker: fill its matching upper category if it is open. Otherwise, choose an
                open lower category, or an upper category if all lower categories are filled.
              </p>
            </div>
          </TutorialCard>
        </div>

        <footer className={styles.footer}>
          <p>After all 13 categories are filled, the player with the highest total wins.</p>
          <Link href="/">Choose a game mode</Link>
        </footer>
      </article>
    </main>
  );
}
