# BrandMint — AI Startup Name & Domain Generator

Generate premium startup brand names with AI. Instant domain availability check for `.com` `.io` `.ai` `.in`. Free, no sign-in required.

## Tech Stack

- Frontend — Vanilla HTML/CSS/JS (single file, no build step)
- AI — [Groq](https://console.groq.com) with Llama 4 Scout
- Hosting — [Vercel](https://vercel.com) (serverless)

## Project Structure

```
├── index.html        # Full frontend
├── api/
│   └── generate.js   # Vercel serverless function (Groq)
├── sitemap.xml       # SEO sitemap (update your domain)
├── robots.txt        # SEO robots file
├── vercel.json       # Vercel routing config
└── .env              # Local env vars (never commit)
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
npm install -g vercel
vercel dev
```

Runs at `http://localhost:3000` with the API and `.env` loaded automatically.

### 4. Deploy to Vercel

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

### 5. Update SEO (optional)

Replace `yourdomain.com` with your actual domain in:
- `index.html` — canonical URL and OG tags
- `sitemap.xml`
- `robots.txt`

## License

MIT
