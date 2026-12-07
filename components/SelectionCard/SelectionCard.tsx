import styles from "./SelectionCard.module.css";

type Props = {
  number: string;
  title: string;
  description: string;
  onClick: () => void;
};

export default function SelectionCard({ number, title, description, onClick }: Props) {
  return (
    <button type="button" className={styles.card} onClick={onClick}>
      <span className={styles.number}>{number}</span>
      <strong className={styles.title}>{title}</strong>
      <span className={styles.description}>{description}</span>
    </button>
  );
}
