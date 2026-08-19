const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';

async function askGemini({ context, question, history = [] }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Missing GEMINI_API_KEY in .env');

  const systemInstruction = {
    parts: [{
      text: `You are a helpful, concise shopping assistant for Indoarabent, an Indian perfume brand.
Answer ONLY using the CONTEXT below. If the answer isn't in the context, say you're not sure and offer to connect the customer to the team on WhatsApp (${process.env.WHATSAPP_NUMBER || 'our support number'}).
Keep replies short (2-4 sentences max), friendly, no markdown headers. Use Rs. for prices.
Never invent stock availability, prices, or policies not in the context.

CONTEXT:
${context}`
    }]
  };

  const contents = [
    ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.content }] })),
    { role: 'user', parts: [{ text: question }] }
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction, contents })
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${errText}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  return text.trim() || "Sorry, I couldn't come up with an answer to that — try asking differently, or message us directly.";
}

module.exports = { askGemini };
