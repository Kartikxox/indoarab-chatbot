# Indoarab Chatbot

Standalone Node/Express server + embeddable widget for indoarabent.com.
Separate from your main `chatbot_platform` — own repo, own Supabase project, own Railway deploy.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — from the new Indoarab Supabase project (Project Settings > API)
   - `GEMINI_API_KEY` — your Gemini key
   - `WHATSAPP_NUMBER` — Indoarab's support number (country code, no +, no spaces — e.g. `919633922916`)
3. `npm start` — runs on `http://localhost:3000` by default

## How it works

- `GET /api/health` — sanity check
- `POST /api/chat` — body `{ message, history }`. `message` can be:
  - `"__init__"` → welcome message + main menu
  - `"category:men"` / `"category:women"` / `"category:unisex"` / `"category:car"` / `"category:bakhoor"` / `"category:combo"` → filtered product list
  - `"intent:track_order"` / `"intent:human"` → fixed responses
  - anything else → free text, answered by Gemini grounded in your `products` + `knowledge_base` tables (5-min in-memory cache, no hallucinated prices/stock)

## Embedding on the Shopify site

Add before `</body>` in the theme:

```html
<script
  src="https://YOUR-RAILWAY-URL.up.railway.app/widget.js"
  data-brand-name="Indoarabent"
  data-accent="#c9a227">
</script>
```

`data-accent` controls the widget's color (defaults to a gold tone fitting the brand). No `data-brand-id` needed since this deployment only serves Indoarab.

## Deploying to Railway

Same flow as your other project — push this repo, connect to Railway, set the env vars from `.env.example` in the Railway dashboard, deploy. Railway auto-detects `npm start`.

## Known gaps to close before going live

- `stock_status` in the `products` table is `'unknown'` for everything — update manually to match what's actually in stock on Shopify before this goes live, or the bot will happily recommend sold-out items.
- `Urvashi` and `Zaheem` product notes are marked TBD in the seed data — fill in real fragrance notes.
