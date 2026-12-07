import ScoreSymbol, { type SummaryIconKind } from "../ScoreSymbol/ScoreSymbol";
import type { Category } from "../../utils/yahtzee";
import styles from "./ScoreRuleList.module.css";

type CategoryRule = {
  category: Category;
  label: string;
  explanation: string;
};

type SummaryRule = {
  icon: SummaryIconKind;
  label: string;
  explanation: string;
};

type Props = {
  items: readonly (CategoryRule | SummaryRule)[];
};

export default function ScoreRuleList({ items }: Props) {
  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const key = "category" in item ? item.category : item.icon;
        const symbol = "category" in item
          ? <ScoreSymbol category={item.category} />
          : <ScoreSymbol summary={item.icon} />;

        return (
          <li key={key}>
            <span className={styles.symbol} aria-hidden="true">{symbol}</span>
            <strong>{item.label}</strong>
            <span>{item.explanation}</span>
          </li>
        );
      })}
    </ul>
  );
}
