import styles from "./calculator.module.css";

export function Progress({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <nav className={styles.progress} aria-label="Calculator progress">
      <ol>
        {steps.map((step, index) => (
          <li key={step} aria-current={index === current ? "step" : undefined} data-complete={index < current || undefined}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{step}</strong>
          </li>
        ))}
      </ol>
    </nav>
  );
}
