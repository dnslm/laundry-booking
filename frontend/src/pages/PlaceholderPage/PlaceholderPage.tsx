import styles from './PlaceholderPage.module.css';

type PlaceholderPageProps = {
  title: string;
};

function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>Эта страница находится в разработке.</p>
    </main>
  );
}

export default PlaceholderPage;
