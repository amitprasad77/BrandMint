export const MODEL = 'openai/gpt-oss-120b';

const TLDS = ['com', 'io', 'ai', 'in'];

export function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 63);
}

export function parseModelJson(raw) {
  let text = String(raw || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```json|```/g, '')
    .trim();

  const objStart = text.indexOf('{');
  const arrStart = text.indexOf('[');
  if (objStart === -1 && arrStart === -1) {
    throw new Error('Model did not return JSON');
  }

  let parsed;
  if (objStart !== -1 && (arrStart === -1 || objStart < arrStart)) {
    parsed = JSON.parse(text.slice(objStart, text.lastIndexOf('}') + 1));
  } else {
    parsed = JSON.parse(text.slice(arrStart, text.lastIndexOf(']') + 1));
  }

  const names = Array.isArray(parsed) ? parsed : parsed.names;
  if (!Array.isArray(names)) throw new Error('Model did not return names');

  return names
    .slice(0, 10)
    .map((item) => ({
      name: String(item?.name || '').trim(),
      tagline: String(item?.tagline || '').trim(),
      story: String(item?.story || '').trim(),
      logoConcept: String(item?.logoConcept || '').trim()
    }))
    .filter((item) => item.name);
}

const RDAP_BASE = {
  com: 'https://rdap.verisign.com/com/v1/domain/',
  io: 'https://rdap.identitydigital.services/rdap/domain/',
  ai: 'https://rdap.identitydigital.services/rdap/domain/',
  in: 'https://rdap.nixiregistry.in/rdap/domain/'
};

export async function lookupDomain(domain, fetchImpl = fetch) {
  const tld = String(domain).split('.').pop();
  const base = RDAP_BASE[tld];
  if (!base) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetchImpl(`${base}${domain}`, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { accept: 'application/rdap+json, application/json' }
    });
    if (response.status === 404 || response.status === 400) return true;
    if (response.status >= 200 && response.status < 300) return false;
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index], index);
    }
  }
  const workers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

export async function attachDomains(names, fetchImpl = fetch) {
  const jobs = [];
  for (const entry of names) {
    const slug = slugify(entry.name);
    entry.domains = {};
    for (const tld of TLDS) {
      if (!slug) {
        entry.domains[tld] = null;
        continue;
      }
      jobs.push({ entry, tld, domain: `${slug}.${tld}` });
    }
  }

  await mapPool(jobs, 8, async (job) => {
    job.entry.domains[job.tld] = await lookupDomain(job.domain, fetchImpl);
  });
  return names;
}

function clip(value, max) {
  return String(value || '').trim().slice(0, max);
}

export async function generateNames(input = {}, env = process.env, fetchImpl = fetch) {
  const industry = clip(input.industry, 80);
  if (!industry) return { status: 400, body: { error: 'Industry is required' } };
  if (!env.GROQ_API_KEY) {
    return { status: 500, body: { error: 'GROQ_API_KEY is not configured.' } };
  }

  const keywords = clip(input.keywords, 120);
  const competitors = clip(input.competitors, 160);
  const vibe = clip(input.vibe, 40) || 'Modern & Professional';

  const prompt = `You are a world-class brand naming strategist. Generate exactly 10 unique startup brand names.

Industry: ${industry}
Vibe/Tone: ${vibe}
${keywords ? `Keywords: ${keywords}` : ''}
${competitors ? `Competitors (be different): ${competitors}` : ''}

Rules:
- Short, memorable names (1-2 words, max 12 characters, letters only)
- Mix styles: invented words, portmanteaus, metaphors
- Must feel premium and distinct
- No overused suffixes like "-ly" or "-ify"

Respond ONLY with this JSON object, no markdown:
{"names":[{"name":"BrandName","tagline":"A punchy 6-8 word tagline","story":"2-3 sentences on the name origin and why it fits.","logoConcept":"Shape, icon, colors, and style in 15 words."}]}`;

  try {
    const response = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4000,
        temperature: 0.8,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a brand naming expert. Respond with a valid JSON object only.' },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Groq error:', err);
      return { status: 502, body: { error: 'AI generation failed. Please try again.' } };
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content || '';
    const names = parseModelJson(raw);
    if (!names.length) {
      return { status: 502, body: { error: 'AI generation failed. Please try again.' } };
    }
    await attachDomains(names, fetchImpl);
    return { status: 200, body: { names } };
  } catch (error) {
    console.error('Server error:', error);
    return { status: 500, body: { error: 'Something went wrong. Please try again.' } };
  }
}
