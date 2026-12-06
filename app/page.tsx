import Image from "next/image";
import Link from "next/link";
import LinkCard from "../components/LinkCard/LinkCard";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <Image className={styles.mark} src="/logo.svg" alt="" width={42} height={42} />
            <span>YAHTZEE <small>THE CLASSIC DICE GAME</small></span>
          </div>
          <Link className={styles.instructionsLink} href="/instructions" aria-label="How to play Yahtzee">
            <FontAwesomeIcon icon={faCircleInfo} aria-hidden="true" />
            <span>How to play</span>
          </Link>
        </header>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>A LITTLE LUCK. A LITTLE STRATEGY.</p>
          <h1>Good things<br />come in <em>fives.</em></h1>
          <p>Roll the dice, make your move, and see where the game takes you.</p>
        </div>
        <section className={styles.modes} aria-label="Choose a game mode">
          <LinkCard
            href="/single"
            mode="dark"
            aboveTitle="JUST YOU & THE DICE"
            title="Play solo"
            subtitle="Take your time and chase your best score."
            orderNumber="01"
          />
          <LinkCard
            href="/multi"
            mode="light"
            aboveTitle="BETTER TOGETHER"
            title="Play multiplayer"
            subtitle="Share a link with a friend or find someone online."
            orderNumber="02"
          />
        </section>
        <p className={styles.footer}>FIVE DICE &nbsp; · &nbsp; THIRTEEN ROUNDS &nbsp; · &nbsp; ENDLESS POSSIBILITIES</p>
      </div>
    </main>
  );
}
