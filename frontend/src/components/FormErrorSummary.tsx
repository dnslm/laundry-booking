import styles from './FormErrorSummary.module.css';

interface FormErrorSummaryProps {
  fields: string[];
  labels: Record<string, string>;
}

/**
 * One polite summary for the whole form. Field messages themselves are not
 * live regions: they are announced through the focused field and its
 * aria-describedby link.
 */
export function FormErrorSummary({ fields, labels }: FormErrorSummaryProps) {
  const names = fields
    .map((field) => labels[field])
    .filter((label): label is string => Boolean(label));

  if (names.length === 0) {
    return null;
  }

  return (
    <p className={styles.summary} role="status">
      Проверьте поля: {names.join(', ')}.
    </p>
  );
}
