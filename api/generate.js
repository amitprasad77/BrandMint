export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { industry, keywords, competitors, vibe } = req.body;
  if (!industry) return res.status(400).json({ error: 'Industry is required' });

  const prompt = `You are a world-class brand naming strategist. Generate exactly 10 unique startup brand names.

Industry: ${industry}
Vibe/Tone: ${vibe || 'Modern & Professional'}
${keywords ? 'Keywords: ' + keywords : ''}
${competitors ? 'Competitors (be different): ' + competitors : ''}

Rules:
- Short, memorable names (1-2 words, max 12 chars)
- Mix styles: invented words, portmanteaus, metaphors
- Must feel premium and distinct
- No overused suffixes like "-ly" "-ify"

Respond ONLY with a valid JSON array, no markdown, no extra text:
[
  {
    "name": "BrandName",
    "tagline": "A punchy 6-8 word tagline for this brand",
    "story": "2-3 sentences explaining the name origin, what it evokes, and why it fits this industry perfectly.",
    "logoConcept": "Specific logo idea: shape, icon, color palette, and style in 15 words.",
    "domains": {
      "com": true,
      "io": false,
      "ai": true,
      "in": true
    }
  }
]`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-4-scout-17b-16e-instruct',
        max_tokens: 3000,
        temperature: 0.88,
        messages: [
          { role: 'system', content: 'You are a brand naming expert. Respond with valid JSON only. No markdown, no backticks, no preamble.' },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Groq error:', err);
      return res.status(500).json({ error: 'AI generation failed. Please try again.' });
    }

    const data = await response.json();
    const raw = data.choices[0].message.content.replace(/```json|```/g, '').trim();
    const names = JSON.parse(raw);
    return res.status(200).json({ names });

  } catch (error) {
    console.error('Server error:', error);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
