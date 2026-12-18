const ENDPOINT = '/api/downloads';

/** Records one PDF download. Never throws and never delays the download itself. */
export function recordPdfDownload(): void {
  try {
    void fetch(ENDPOINT, { method: 'POST', keepalive: true }).catch(() => {});
  } catch {
    // Counting is best effort only.
  }
}

/** Returns the total PDF downloads, or null when the count cannot be loaded. */
export async function fetchPdfDownloadCount(): Promise<number | null> {
  try {
    const res = await fetch(ENDPOINT, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { count?: unknown };
    return typeof data.count === 'number' ? data.count : null;
  } catch {
    return null;
  }
}
