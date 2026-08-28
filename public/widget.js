(function () {
  const scriptTag = document.currentScript;
  const API_BASE = scriptTag.src.replace(/\/widget\.js.*$/, '');
  const BRAND_NAME = scriptTag.getAttribute('data-brand-name') || 'Chat with us';
  const LOGO_URL = scriptTag.getAttribute('data-logo') || '';
  const ACCENT = scriptTag.getAttribute('data-accent') || '#c9a227';
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@600;700&display=swap';
  document.head.appendChild(fontLink);

  let history = [];
  let open = false;

  // ---- Styles ----
        const style = document.createElement('style');
  style.textContent = `
      .ia-typing { display: flex; align-items: center; gap: 4px; padding: 9px 13px; }
    .ia-typing span {
      width: 6px; height: 6px; border-radius: 50%; background: #999;
      animation: ia-bounce 1.4s infinite ease-in-out both;
    }
    .ia-typing span:nth-child(1) { animation-delay: -0.32s; }
    .ia-typing span:nth-child(2) { animation-delay: -0.16s; }
    .ia-typing span:nth-child(3) { animation-delay: 0s; }
    @keyframes ia-bounce {
      0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
      40% { transform: scale(1); opacity: 1; }
    }
    #ia-chat-bubble {
      position: fixed; bottom: 96px; right: 20px; width: 58px; height: 58px;
      border-radius: 50%; background: #111; color: #fff;
      display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 999999;
      box-shadow: 0 4px 16px rgba(0,0,0,0.25); border: none; transition: transform 0.15s ease;
    }
    #ia-chat-bubble:hover { transform: scale(1.06); }
    #ia-chat-bubble svg { width: 25px; height: 25px; }
    #ia-chat-window {
      position: fixed; bottom: 166px; right: 20px; width: 350px; max-width: 92vw;
      height: 480px; max-height: 68vh; background: #fff; border: 1px solid #e5e5e5;
      border-radius: 14px; box-shadow: 0 12px 36px rgba(0,0,0,0.18); display: none;
      flex-direction: column; overflow: hidden; z-index: 999999;
      font-family: 'Inter', -apple-system, sans-serif;
    }
    #ia-chat-window.open { display: flex; }
        #ia-chat-header {
      background: #fff; color: #111; padding: 14px 18px;
      border-bottom: 1px solid #111; display: flex; align-items: center; gap: 10px;
    }
    #ia-chat-header img { width: 34px; height: 34px; object-fit: contain; flex-shrink: 0; }
    #ia-chat-header .ia-header-text { display: flex; flex-direction: column; gap: 2px; }
    #ia-chat-header .ia-title { font-family: 'Poppins', sans-serif; font-size: 15px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; }
    #ia-chat-header .ia-subtitle { font-family: 'Inter', sans-serif; font-size: 11px; color: #777; letter-spacing: 0.5px; }
    #ia-chat-body { flex: 1; overflow-y: auto; padding: 14px; background: #fafafa; }
    .ia-msg { margin-bottom: 10px; max-width: 85%; padding: 9px 13px; border-radius: 10px; font-size: 14px; font-weight: 400; line-height: 1.6; letter-spacing: -0.1px; white-space: pre-line; }
    .ia-msg.bot { background: #fff; color: #222; align-self: flex-start; border: 1px solid #e5e5e5; }
    .ia-msg.user { background: #111; color: #fff; margin-left: auto; font-weight: 500; }
    .ia-msg-row { display: flex; }
    #ia-quick-replies { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; background: #fff; border-top: 1px solid #eee; }
    .ia-qr-btn { border: 1px solid #111; color: #111; background: transparent; border-radius: 14px; padding: 5px 11px; font-size: 12px; font-family: 'Inter', sans-serif; font-weight: 500; cursor: pointer; transition: background 0.15s ease; }
    .ia-qr-btn:hover { background: #111; color: #fff; }
    #ia-chat-input-row { display: flex; border-top: 1px solid #eee; padding: 10px; gap: 6px; background: #fff; }
    #ia-chat-input { flex: 1; border: 1px solid #ddd; background: #fff; color: #222; border-radius: 8px; padding: 9px 10px; font-size: 14px; font-family: 'Inter', sans-serif; outline: none; }
    #ia-chat-input::placeholder { color: #aaa; }
    #ia-chat-input:focus { border-color: #111; }
    #ia-chat-send { background: #111; color: #fff; border: none; border-radius: 8px; padding: 0 16px; cursor: pointer; font-weight: 600; font-size: 13px; font-family: 'Inter', sans-serif; }
    #ia-chat-body::-webkit-scrollbar { width: 6px; }
    #ia-chat-body::-webkit-scrollbar-thumb { background: #ddd; border-radius: 3px; }
  `;
  document.head.appendChild(style);

  // ---- DOM ----
  const bubble = document.createElement('button');
  bubble.id = 'ia-chat-bubble';
  bubble.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`;

  const win = document.createElement('div');
  win.id = 'ia-chat-window';
      win.innerHTML = `
    <div id="ia-chat-header">
      ${LOGO_URL ? `<img src="${LOGO_URL}" alt="${BRAND_NAME} logo" />` : ''}
      <div class="ia-header-text">
        <div class="ia-title">${BRAND_NAME}</div>
        <div class="ia-subtitle">Fragrance Concierge</div>
      </div>
    </div>
    <div id="ia-chat-body"></div>
    <div id="ia-quick-replies"></div>
    <div id="ia-chat-input-row">
      <input id="ia-chat-input" type="text" placeholder="Type a message..." />
      <button id="ia-chat-send">Send</button>
    </div>
  `;

  document.body.appendChild(bubble);
  document.body.appendChild(win);

  const body = win.querySelector('#ia-chat-body');
  const quickRepliesEl = win.querySelector('#ia-quick-replies');
  const input = win.querySelector('#ia-chat-input');
  const sendBtn = win.querySelector('#ia-chat-send');

  function addMessage(text, sender) {
    const row = document.createElement('div');
    row.className = 'ia-msg-row';
    const msg = document.createElement('div');
    msg.className = `ia-msg ${sender}`;
    msg.textContent = text;
    row.appendChild(msg);
    if (sender === 'user') row.style.justifyContent = 'flex-end';
    body.appendChild(row);
    body.scrollTop = body.scrollHeight;
  }
    function showTyping() {
    const row = document.createElement('div');
    row.className = 'ia-msg-row';
    row.id = 'ia-typing-row';
    row.innerHTML = `<div class="ia-msg bot ia-typing"><span></span><span></span><span></span></div>`;
    body.appendChild(row);
    body.scrollTop = body.scrollHeight;
  }

  function hideTyping() {
    const row = document.getElementById('ia-typing-row');
    if (row) row.remove();
  }

  function renderQuickReplies(replies) {
    quickRepliesEl.innerHTML = '';
    (replies || []).forEach(r => {
      const btn = document.createElement('button');
      btn.className = 'ia-qr-btn';
      btn.textContent = r.label;
      btn.onclick = () => sendMessage(r.value, r.label);
      quickRepliesEl.appendChild(btn);
    });
  }

//    async function sendMessage(value, displayText) {
//   const isInit = value === '__init__';
//   if (!isInit) {
//     addMessage(displayText || value, 'user');
//     history.push({ role: 'user', content: displayText || value });
//   }
//   const typingStart = Date.now();
//   showTyping();
//   try {
//     const res = await fetch(`${API_BASE}/api/chat`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ message: value, history: history.slice(-6) })
//     });
//     const data = await res.json();
//     const elapsed = Date.now() - typingStart;
//     const remaining = Math.max(0, 500 - elapsed);
//     setTimeout(() => {
//       hideTyping();
//       addMessage(data.reply, 'bot');
//       history.push({ role: 'model', content: data.reply });
//       renderQuickReplies(data.quickReplies);
//     }, remaining);
//   } catch (e) {
//     hideTyping();
//     addMessage("Sorry, something went wrong. Please try again in a bit.", 'bot');
//   }
// }
    async function sendMessage(value, displayText) {
  const isInit = value === '__init__';
  if (!isInit) {
    addMessage(displayText || value, 'user');
    history.push({ role: 'user', content: displayText || value });
  }
  showTyping();
  await new Promise(r => setTimeout(r, 2000)); // TEMP: force 2s delay to test bubble
  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: value, history: history.slice(-6) })
    });
    const data = await res.json();
    hideTyping();
    addMessage(data.reply, 'bot');
    history.push({ role: 'model', content: data.reply });
    renderQuickReplies(data.quickReplies);
  } catch (e) {
    hideTyping();
    addMessage("Sorry, something went wrong. Please try again in a bit.", 'bot');
  }
}  

  sendBtn.onclick = () => {
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    sendMessage(val);
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') sendBtn.onclick(); });

  bubble.onclick = () => {
    open = !open;
    win.classList.toggle('open', open);
    if (open && body.children.length === 0) {
      sendMessage('__init__');
    }
  };
})();

