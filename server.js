require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { loadBrandData } = require('./lib/brandData');
const { buildContext } = require('./lib/context');
const { askGemini } = require('./lib/gemini');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const BRAND_SLUG = process.env.BRAND_SLUG || 'indoarab';
const WHATSAPP_NUMBER = process.env.WHATSAPP_NUMBER || '';

const CATEGORY_MAP = {
  men: ['men', 'unisex'],
  women: ['women', 'unisex'],
  unisex: ['unisex'],
  car: ['car'],
  bakhoor: ['bakhoor'],
  combo: ['combo']
};

const MAIN_MENU = [
  { label: 'Browse Men', value: 'category:men' },
  { label: 'Browse Women', value: 'category:women' },
  { label: 'Browse Unisex', value: 'category:unisex' },
  { label: 'Car Perfumes', value: 'category:car' },
  { label: 'Bakhoor Sets', value: 'category:bakhoor' },
  { label: 'Combos & Gifting', value: 'category:combo' },
  { label: 'Track my order', value: 'intent:track_order' },
  { label: 'Talk to a human', value: 'intent:human' }
];

function isGibberish(message) {
  const cleaned = message
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim();
  return cleaned.length < 2;
}

function formatProductList(products) {
  if (!products.length) return "Couldn't find anything in that category right now — try another, or ask me directly.";
  return products
    .map(p => {
      const price = p.compare_at_price ? `Rs. ${p.price} (was Rs. ${p.compare_at_price})` : `Rs. ${p.price}`;
      return `• ${p.name} — ${price}`;
    })
    .join('\n');
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ error: 'message is required' });

    const { brand, products, kb } = await loadBrandData(BRAND_SLUG);

    // Init / welcome
    if (message === '__init__') {
      return res.json({
        reply: `Hey! Welcome to ${brand.name} 👋 What are you looking for today?`,
        quickReplies: MAIN_MENU
      });
    }

    // Category browsing
    if (message.startsWith('category:')) {
      const key = message.split(':')[1];
      const keywords = CATEGORY_MAP[key] || [key];
            const matches = products.filter(p => {
        const cat = (p.category || '').toLowerCase();
        return keywords.some(k => new RegExp(`\\b${k}\\b`, 'i').test(cat));
      });
      return res.json({
        reply: formatProductList(matches),
        quickReplies: MAIN_MENU
      });
    }

    // Fixed intents
    if (message === 'intent:track_order') {
      const trackingKb = kb.find(k => k.topic === 'tracking');
      return res.json({
        reply: trackingKb?.content || 'You can track your order via the Shiprocket tracking page sent to you after dispatch.',
        quickReplies: MAIN_MENU
      });
    }

    if (message === 'intent:human') {
      const waLink = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : null;
      return res.json({
        reply: waLink
          ? `Sure — you can reach our team directly on WhatsApp: ${waLink}`
          : `You can reach us at ${brand.contact_email || 'our support email'}.`,
        quickReplies: MAIN_MENU
      });
    }
    if (isGibberish(message)) {
      return res.json({
        reply: "I didn't quite catch that — could you ask in a few words? For example: \"what's the return policy\" or \"which perfumes are unisex\".",
        quickReplies: MAIN_MENU
      });
    }

    // Free text — Gemini fallback grounded in product + KB context
    const context = buildContext({ brand, products, kb });
    const reply = await askGemini({ context, question: message, history });
    return res.json({ reply, quickReplies: MAIN_MENU });
  } catch (err) {
    console.error('Chat error:', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Indoarab chatbot server running on port ${PORT}`));
