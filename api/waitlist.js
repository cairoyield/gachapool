export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email } = req.body || {};
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email required' });
  }

  const edgeConfigId = process.env.EDGE_CONFIG_ID;
  const edgeConfigToken = process.env.EDGE_CONFIG_TOKEN;

  if (!edgeConfigId || !edgeConfigToken) {
    return res.status(500).json({ error: 'Storage not configured' });
  }

  const ts = Date.now();
  const key = `waitlist:${ts}`;

  try {
    // Write to Edge Config
    const patchRes = await fetch(
      `https://api.vercel.com/v1/edge-config/${edgeConfigId}/items`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${edgeConfigToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: [
            {
              operation: 'upsert',
              key,
              value: JSON.stringify({ email, ts, date: new Date(ts).toISOString() }),
            },
          ],
        }),
      }
    );

    if (!patchRes.ok) {
      const err = await patchRes.text();
      console.error('Edge Config write failed:', err);
      return res.status(500).json({ error: 'Storage write failed' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Waitlist signup failed:', err);
    return res.status(500).json({ error: 'Failed to record signup' });
  }
}
