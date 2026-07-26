export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email } = req.body || {};
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email required' });
  }

  const edgeConfigId = process.env.EDGE_CONFIG_ID;
  const apiToken = process.env.VERCEL_API_TOKEN;

  if (!edgeConfigId || !apiToken) {
    return res.status(500).json({ error: 'Storage not configured' });
  }

  const ts = Date.now();
  // Edge Config keys: alphanumeric, _, - only, max 256 chars
  const key = `waitlist_${ts}`;

  try {
    const patchRes = await fetch(
      `https://api.vercel.com/v1/edge-config/${edgeConfigId}/items`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: [
            {
              operation: 'upsert',
              key,
              value: JSON.stringify({ email, date: new Date(ts).toISOString() }),
            },
          ],
        }),
      }
    );

    if (!patchRes.ok) {
      const err = await patchRes.text();
      console.error('Edge Config write failed:', patchRes.status, err);
      return res.status(500).json({ error: 'Storage write failed' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Waitlist error:', err);
    return res.status(500).json({ error: 'Failed to record signup' });
  }
}
