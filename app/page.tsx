import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Image className={styles.mark} src="/logo.svg" alt="" width={42} height={42} />
          <span>YAHTZEE <small>THE CLASSIC DICE GAME</small></span>
        </header>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>A LITTLE LUCK. A LITTLE STRATEGY.</p>
          <h1>Good things<br />come in <em>fives.</em></h1>
          <p>Roll the dice, make your move, and see where the game takes you.</p>
        </div>
        <section className={styles.modes} aria-label="Choose a game mode">
          <Link className={styles.mode} href="/single">
            <span className={styles.icon} aria-hidden="true">01</span>
            <span className={styles.modeContent}>
              <span className={styles.modeTag}>JUST YOU & THE DICE</span>
              <strong>Play solo</strong>
              <span>Take your time and chase your best score.</span>
            </span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </Link>
          <Link className={`${styles.mode} ${styles.multi}`} href="/multi">
            <span className={styles.icon} aria-hidden="true">02</span>
            <span className={styles.modeContent}>
              <span className={styles.modeTag}>BETTER TOGETHER</span>
              <strong>Play with a friend</strong>
              <span>Share a link and play a game for two. No account needed.</span>
            </span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </Link>
        </section>
        <p className={styles.footer}>FIVE DICE &nbsp; · &nbsp; THIRTEEN ROUNDS &nbsp; · &nbsp; ENDLESS POSSIBILITIES</p>
      </div>
    </main>
  );
}
