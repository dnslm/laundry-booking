import { useEffect } from 'react';

const DEFAULT_TITLE = 'Стирка в общежитии';

/** Keeps the browser tab title unique for every SPA screen. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} — ${DEFAULT_TITLE}`;
  }, [title]);
}
