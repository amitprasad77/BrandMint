# BrandMint — AI Startup Name & Domain Generator

Generate premium startup brand names with AI. Instant domain availability check for `.com` `.io` `.ai` `.in`. Free, no sign-in required.

🌐 **Live:** [brand-mint.netlify.app](https://brand-mint.netlify.app/)

## Tech Stack

- Frontend — Vanilla HTML/CSS/JS (single file, no build step)
- AI — [Groq](https://console.groq.com) with `openai/gpt-oss-120b`
- Domains — live RDAP lookup for `.com` `.io` `.ai` `.in` (available, taken, or unknown)
- Hosting — [Netlify](https://brand-mint.netlify.app/)

## Project Structure

```
├── index.html                 # Full frontend
├── lib/brandmint.js           # Name generation + domain lookup
├── api/generate.js            # Vercel serverless function
├── netlify/functions/         # Netlify function
├── netlify.toml               # Netlify config
├── server.js                  # Local dev server
├── sitemap.xml                # SEO sitemap (update your domain)
├── robots.txt                 # SEO robots file
└── .env                       # Local env vars (never commit)
```

## Setup

### 1. Get a Groq API Key (free)

1. Sign up at [console.groq.com](https://console.groq.com)
2. Go to API Keys → Create API Key
3. Copy the key (starts with `gsk_...`)

### 2. Configure environment

Create a `.env` file in the project root:

```
GROQ_API_KEY=gsk_your_key_here
```

### 3. Run locally

```bash
npm run dev
```

Runs at `http://localhost:4173`. The page loads without a key. Generating names needs `GROQ_API_KEY`.

```bash
npm test
```

### 4. Deploy to Netlify

Live site: [https://brand-mint.netlify.app/](https://brand-mint.netlify.app/)

1. Import the GitHub repo in Netlify
2. Build command: leave empty. Publish directory: `.`
3. Site → Environment variables → `GROQ_API_KEY`
4. Deploy

`/api/generate` is routed to the Netlify function.

### 5. Deploy to Vercel

```bash
vercel
```

Then add your environment variable in the Vercel dashboard:
- Project → Settings → Environment Variables
- Name: `GROQ_API_KEY` — Value: your Groq key

Deploy to production:

```bash
vercel --prod
```

### 6. Update SEO (optional)

The live domain is `brand-mint.netlify.app`. Replace `yourdomain.com` with that domain in:
- `index.html` — canonical URL and OG tags
- `sitemap.xml`
- `robots.txt`

## License

MIT
