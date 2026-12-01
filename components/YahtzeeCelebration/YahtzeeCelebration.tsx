import { useEffect, useRef, useState } from "react";
import { isNewYahtzeeRoll, type Game } from "../../utils/yahtzee";
import styles from "./YahtzeeCelebration.module.css";

export default function YahtzeeCelebration({ game }: { game: Game }) {
  const previous = useRef(game);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [celebration, setCelebration] = useState(0);

  useEffect(() => {
    if (isNewYahtzeeRoll(previous.current, game)) {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCelebration((count) => count + 1), 0);
    }
    previous.current = game;
  }, [game]);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  return (
    <div role="status" aria-live="polite">
      {celebration > 0 && (
        <div
          key={celebration}
          className={styles.overlay}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setCelebration(0);
          }}
        >
          <div className={styles.message}>
            <span className={styles.sparkles} aria-hidden="true">✦ &nbsp; ✧ &nbsp; ✦</span>
            <strong>YAHTZEE!</strong>
            <span className={styles.subtitle}>FIVE OF A KIND</span>
          </div>
        </div>
      )}
    </div>
  );
}
