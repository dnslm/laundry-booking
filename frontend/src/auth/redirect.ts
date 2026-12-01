export function getRedirectTarget(state: unknown): string {
  if (typeof state !== 'object' || state === null) {
    return '/booking';
  }

  const from = (state as { from?: unknown }).from;

  if (from === '/booking' || from === '/my') {
    return from;
  }

  return '/booking';
}
