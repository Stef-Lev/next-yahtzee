import Link from "next/link";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./page.module.css";

const upperScores = [
  ["Ones", "Add the ones shown on all five dice."],
  ["Twos", "Add the twos shown on all five dice."],
  ["Threes", "Add the threes shown on all five dice."],
  ["Fours", "Add the fours shown on all five dice."],
  ["Fives", "Add the fives shown on all five dice."],
  ["Sixes", "Add the sixes shown on all five dice."],
];

const lowerScores = [
  ["Three of a kind", "At least three matching dice; score the sum of all five."],
  ["Four of a kind", "At least four matching dice; score the sum of all five."],
  ["Full house", "Three of one number and two of another scores 25."],
  ["Small straight", "Four consecutive numbers score 30."],
  ["Large straight", "Five consecutive numbers score 40."],
  ["Yahtzee", "Five matching dice score 50."],
  ["Chance", "Score the sum of all five dice."],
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
          <section className={`${styles.card} ${styles.turnCard}`}>
            <p className={styles.cardLabel}>YOUR TURN</p>
            <h2>Roll, hold, and score</h2>
            <ol>
              <li>Roll all five dice. You can roll up to three times on a turn.</li>
              <li>Tap dice to hold them, then roll again to reroll the rest.</li>
              <li>After rolling, choose one open category and record its score. Each category can be used once.</li>
              <li>If your dice do not fit a useful category, you can still choose one and score zero.</li>
            </ol>
          </section>

          <section className={styles.card}>
            <p className={styles.cardLabel}>UPPER SECTION</p>
            <h2>Ones through sixes</h2>
            <p className={styles.description}>Add together every die showing the selected number.</p>
            <ul className={styles.scoreList}>
              {upperScores.map(([category, description]) => (
                <li key={category}>
                  <strong>{category}</strong>
                  <span>{description}</span>
                </li>
              ))}
            </ul>
            <p className={styles.bonusNote}>Score 63 or more across these six categories to earn a 35-point bonus.</p>
          </section>

          <section className={styles.card}>
            <p className={styles.cardLabel}>LOWER SECTION</p>
            <h2>Dice combinations</h2>
            <ul className={styles.scoreList}>
              {lowerScores.map(([category, description]) => (
                <li key={category}>
                  <strong>{category}</strong>
                  <span>{description}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className={`${styles.card} ${styles.bonusCard}`}>
            <p className={styles.cardLabel}>EXTRA YAHTZEE</p>
            <h2>Roll five of a kind again?</h2>
            <p>
              After scoring 50 in Yahtzee, each later roll of five matching dice adds a 100-point bonus.
              If the matching number&apos;s upper category is already filled, special Joker scoring rules apply.
            </p>
          </section>
        </div>

        <footer className={styles.footer}>
          <p>After all 13 categories are filled, the player with the highest total wins.</p>
          <Link href="/">Choose a game mode</Link>
        </footer>
      </article>
    </main>
  );
}
