// Vercel Serverless Function: Arabic Radio TTS Proxy (/api/tts?text=...)
// Guarantees crisp spoken Arabic warnings on EVERY Windows/Mac/Linux PC even without Arabic OS voice packs!

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawText = typeof req.query?.text === 'string' ? req.query.text : '';
  const text = rawText.replace(/\s+/g, ' ').trim().slice(0, 190);
  if (!text) {
    res.status(400).json({ error: 'Missing text parameter' });
    return;
  }

  const ttsUrl =
    'https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=' +
    encodeURIComponent(text);

  try {
    const upstream = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/'
      }
    });

    if (!upstream.ok) {
      res.status(502).json({ error: 'Upstream TTS unavailable' });
      return;
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(buf);
  } catch (_) {
    res.status(500).json({ error: 'TTS proxy error' });
  }
}
