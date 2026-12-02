"use client";

import { useEffect, useRef, useState } from "react";
import {
  categories,
  lowerCategories,
  upperCategories,
  totals,
  type Category,
  type Game,
  type Scores,
} from "../../utils/yahtzee";
import type { RoomPlayer } from "../../utils/multiplayer";
import styles from "./MultiplayerScoreTable.module.css";

const labels: Record<Category, string> = {
  one: "Ones",
  two: "Twos",
  three: "Threes",
  four: "Fours",
  five: "Fives",
  six: "Sixes",
  threeOAK: "Three of a kind",
  fourOAK: "Four of a kind",
  fullHouse: "Full house",
  smallS: "Small straight",
  largeS: "Large straight",
  yahtzee: "Yahtzee",
  chance: "Chance",
};

type DieValue = 1 | 2 | 3 | 4 | 5 | 6;

const pipPositions: Record<DieValue, readonly [number, number][]> = {
  1: [[10, 10]],
  2: [[5, 5], [15, 15]],
  3: [[5, 5], [10, 10], [15, 15]],
  4: [[5, 5], [15, 5], [5, 15], [15, 15]],
  5: [[5, 5], [15, 5], [10, 10], [5, 15], [15, 15]],
  6: [[5, 5], [15, 5], [5, 10], [15, 10], [5, 15], [15, 15]],
};

const upperFaces: Partial<Record<Category, DieValue>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

function CategoryIcon({ category }: { category: Category }) {
  const face = upperFaces[category];
  const tileText: Partial<Record<Category, { value: string; size: number }>> = {
    threeOAK: { value: "3×", size: 9 },
    fourOAK: { value: "4×", size: 9 },
    smallS: { value: "SM", size: 7 },
    largeS: { value: "LG", size: 7 },
    yahtzee: { value: "Y", size: 11 },
    chance: { value: "?", size: 13 },
  };
  const text = tileText[category];

  return (
    <svg viewBox="0 0 24 24">
      <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
      {face !== undefined && pipPositions[face].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x + 2} cy={y + 2} r="1.35" fill="currentColor" />
      ))}
      {category === "fullHouse" && (
        <path d="M6 12 12 7l6 5M8 11.5v5.5h8v-5.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      )}
      {text && (
        <text
          x="12"
          y="15.5"
          fill="currentColor"
          fontSize={text.size}
          fontWeight="800"
          textAnchor="middle"
        >
          {text.value}
        </text>
      )}
    </svg>
  );
}

type SummaryIconKind = "sum" | "bonus" | "yahtzeeBonus";

function SummaryIcon({ kind }: { kind: SummaryIconKind }) {
  return (
    <svg viewBox="0 0 24 24">
      <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
      {kind === "sum" && (
        <path d="M12 7v10M7 12h10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {kind === "bonus" && (
        <text x="12" y="15" fill="currentColor" fontSize="6.5" fontWeight="800" textAnchor="middle">63+</text>
      )}
      {kind === "yahtzeeBonus" && (
        <>
          <path d="M5 15.5c1.1-2.7.3-4.8-.7-6.7 3 .3 5.2 1.9 7.1 3.2l.6-5 .6 5c1.9-1.3 4.1-2.9 7.1-3.2-1 1.9-1.8 4-.7 6.7z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M5 16h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="4.3" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="12" cy="6.5" r="1.2" fill="currentColor" />
          <circle cx="19.7" cy="8.5" r="1.2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

type PlayerScore = Pick<RoomPlayer, "game">;

type Props = {
  ownPlayer: PlayerScore;
  opponent: PlayerScore | null;
  options: Partial<Record<Category, number>>;
  onScore: (category: Category) => void;
};

type ScoreCellProps = {
  value: number | null;
  preview?: number;
  categoryLabel: string;
  playerLabel: string;
  isOwnPlayer: boolean;
  isFlashing?: boolean;
  onSelect?: () => void;
};

function ScoreCell({ value, preview, categoryLabel, playerLabel, isOwnPlayer, isFlashing, onSelect }: ScoreCellProps) {
  const scoreClass = isOwnPlayer
    ? styles.scoreValue
    : `${styles.scoreValue} ${styles.opponentScore}${isFlashing ? ` ${styles.flashOpponentScore}` : ""}`;

  if (value !== null) {
    return <span className={scoreClass}>{value}</span>;
  }

  if (preview !== undefined && onSelect) {
    return (
      <button
        className={`${scoreClass} ${styles.selectable}`}
        type="button"
        aria-label={`Score ${categoryLabel} for ${playerLabel}: ${preview} points`}
        onClick={onSelect}
      >
        {preview}
      </button>
    );
  }

  return <span className={scoreClass} aria-label={`${categoryLabel}: not scored`}>–</span>;
}

function SummaryCell({ value, label, isOwnPlayer }: { value: number | null; label: string; isOwnPlayer: boolean }) {
  const scoreClass = isOwnPlayer
    ? styles.scoreValue
    : `${styles.scoreValue} ${styles.opponentScore}`;

  return (
    <span className={scoreClass} aria-label={value === null ? `${label}: unavailable` : `${label}: ${value}`}>
      {value ?? "–"}
    </span>
  );
}

export default function MultiplayerScoreTable({ ownPlayer, opponent, options, onScore }: Props) {
  const [flashingCategory, setFlashingCategory] = useState<Category | null>(null);
  const previousOpponentScores = useRef<Scores | null>(null);
  const flashTimeout = useRef<number | null>(null);
  const opponentScores = opponent?.game.scores ?? null;
  const ownTotals = totals(ownPlayer.game);
  const opponentTotals = opponent ? totals(opponent.game) : null;

  useEffect(() => {
    if (!opponentScores) {
      previousOpponentScores.current = null;
      return;
    }

    const previousScores = previousOpponentScores.current;
    previousOpponentScores.current = opponentScores;
    if (!previousScores) return;

    const chosenCategory = categories.find(
      (category) => previousScores[category] === null && opponentScores[category] !== null,
    );
    if (!chosenCategory) return;

    setFlashingCategory(chosenCategory);
    if (flashTimeout.current !== null) window.clearTimeout(flashTimeout.current);
    flashTimeout.current = window.setTimeout(() => {
      setFlashingCategory((current) => current === chosenCategory ? null : current);
      flashTimeout.current = null;
    }, 1400);
  }, [opponentScores]);

  useEffect(() => () => {
    if (flashTimeout.current !== null) window.clearTimeout(flashTimeout.current);
  }, []);

  function renderScore(category: Category, game: Game | null, isOwnPlayer: boolean) {
    return (
      <ScoreCell
        value={game?.scores[category] ?? null}
        preview={isOwnPlayer ? options[category] : undefined}
        categoryLabel={labels[category]}
        playerLabel={isOwnPlayer ? "you" : "opponent"}
        isOwnPlayer={isOwnPlayer}
        isFlashing={!isOwnPlayer && category === flashingCategory}
        onSelect={isOwnPlayer && options[category] !== undefined ? () => onScore(category) : undefined}
      />
    );
  }

  function renderSection(
    section: string,
    categories: readonly Category[],
    summaries: { label: string; icon: SummaryIconKind; ownValue: number; opponentValue: number | null }[],
  ) {
    return (
      <section className={styles.section} aria-label={`${section} section`}>
        <table className={styles.table} aria-label={`${section} section scores`}>
          <colgroup>
            <col className={styles.categoryColumn} />
            <col className={styles.playerColumn} />
            <col className={styles.playerColumn} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col"><span className={styles.visuallyHidden}>Category</span></th>
              <th scope="col">You</th>
              <th scope="col"><span className={styles.visuallyHidden}>Opponent</span></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category}>
                <th scope="row" className={styles.categoryCell}>
                  <span className={styles.visuallyHidden}>{labels[category]}</span>
                  <span className={styles.categoryText} aria-hidden="true">{labels[category]}</span>
                  <span className={styles.categoryIcon} aria-hidden="true"><CategoryIcon category={category} /></span>
                </th>
                <td>{renderScore(category, ownPlayer.game, true)}</td>
                <td>{renderScore(category, opponent?.game ?? null, false)}</td>
              </tr>
            ))}
            {summaries.map(({ label, icon, ownValue, opponentValue }) => (
              <tr className={styles.summaryRow} key={label}>
                <th scope="row" className={styles.categoryCell}>
                  <span className={styles.visuallyHidden}>{label}</span>
                  <span className={styles.categoryText} aria-hidden="true">{label}</span>
                  <span className={styles.categoryIcon} aria-hidden="true"><SummaryIcon kind={icon} /></span>
                </th>
                <td><SummaryCell value={ownValue} label={`${label} for you`} isOwnPlayer /></td>
                <td><SummaryCell value={opponentValue} label={`${label} for opponent`} isOwnPlayer={false} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }

  return (
    <div className={styles.comparison} role="group" aria-label="Score comparison">
      {renderSection("UPPER", upperCategories, [
        { label: "Sum", icon: "sum", ownValue: ownTotals.upper, opponentValue: opponentTotals?.upper ?? null },
        { label: "Bonus (63+)", icon: "bonus", ownValue: ownTotals.bonus, opponentValue: opponentTotals?.bonus ?? null },
      ])}
      {renderSection("LOWER", lowerCategories, [
        { label: "Yahtzee bonus", icon: "yahtzeeBonus", ownValue: ownPlayer.game.yahtzeeBonus, opponentValue: opponent?.game.yahtzeeBonus ?? null },
      ])}
    </div>
  );
}
