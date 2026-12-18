import { get, put } from '@vercel/blob';

const KEY = 'stats/pdf-downloads.json';

async function readCount(): Promise<number> {
  try {
    const result = await get(KEY, { access: 'private' });
    if (!result || result.statusCode !== 200) return 0;
    const data = JSON.parse(await new Response(result.stream).text());
    return typeof data.count === 'number' ? data.count : 0;
  } catch {
    // Missing file on first use, or a temporary read error.
    return 0;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    res.status(200).json({ count: await readCount() });
    return;
  }

  if (req.method === 'POST') {
    const next = (await readCount()) + 1;
    await put(KEY, JSON.stringify({ count: next, updatedAt: new Date().toISOString() }), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
    });
    res.status(200).json({ count: next });
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  res.status(405).json({ error: 'Method not allowed' });
}
