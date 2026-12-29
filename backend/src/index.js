const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Content-Type": "application/json; charset=utf-8",
};

const website = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#101018"><title>MONU AI — Your personal assistant</title>
<style>
:root{color-scheme:dark;--bg:#0c0d14;--panel:#151724;--panel2:#1d2030;--line:#2b2e42;--text:#f5f5fb;--muted:#a5a8bd;--accent:#8875f5;--accent2:#b2a5ff}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% -20%,#30265e 0,transparent 48%),var(--bg);color:var(--text);font:15px/1.5 Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh;display:flex;flex-direction:column}
header{height:70px;border-bottom:1px solid #ffffff12;display:flex;align-items:center;justify-content:space-between;padding:0 max(20px,calc((100% - 900px)/2));backdrop-filter:blur(14px)}
.brand{display:flex;align-items:center;gap:11px;font-weight:800;letter-spacing:1.4px}.logo{width:38px;height:38px;border-radius:13px;background:linear-gradient(135deg,#9c8cff,#5544bf);display:grid;place-items:center;font-size:20px;box-shadow:0 8px 30px #7660ed55}
button{font:inherit;cursor:pointer;border:0}.settings{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:9px 13px}
main{width:min(850px,100%);margin:0 auto;flex:1;display:flex;flex-direction:column;padding:36px 20px 18px}
.welcome{text-align:center;margin:18px 0 28px}.orb{width:66px;height:66px;border-radius:23px;background:linear-gradient(145deg,#9c8cff,#5745c0);display:grid;place-items:center;font-size:30px;margin:0 auto 16px;box-shadow:0 12px 48px #7963ef55}.welcome h1{font-size:clamp(27px,5vw,38px);margin:0 0 8px;letter-spacing:-1px}.welcome p{margin:0;color:var(--muted)}
#chat{flex:1;display:flex;flex-direction:column;gap:14px;padding:10px 0 20px}
.msg{max-width:min(78%,680px);padding:13px 16px;border-radius:18px;white-space:pre-wrap;overflow-wrap:anywhere}.user{align-self:flex-end;background:linear-gradient(135deg,#7664e5,#5c4bc1);border-bottom-right-radius:5px}.bot{align-self:flex-start;background:var(--panel2);border:1px solid var(--line);border-bottom-left-radius:5px}
.composer{position:sticky;bottom:12px;background:#171927eF;border:1px solid var(--line);border-radius:20px;padding:10px;display:flex;gap:9px;box-shadow:0 15px 50px #0008;backdrop-filter:blur(18px)}
textarea{flex:1;resize:none;max-height:140px;min-height:44px;background:transparent;border:0;outline:0;color:var(--text);font:inherit;padding:10px 9px}textarea::placeholder{color:#8589a1}
.send{width:46px;height:46px;border-radius:14px;background:var(--accent);color:white;font-size:19px}.send:disabled{opacity:.5;cursor:wait}
.status{color:var(--muted);font-size:12px;text-align:center;min-height:22px;padding:9px}
.overlay{position:fixed;inset:0;background:#0009;display:none;place-items:center;padding:18px}.overlay.open{display:grid}.modal{width:min(430px,100%);background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:22px;box-shadow:0 20px 80px #0009}.modal h2{margin:0 0 5px}.modal p{color:var(--muted);font-size:13px;margin:0 0 18px}.modal label{display:block;color:var(--muted);font-size:13px;margin:12px 0 6px}.modal input{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:11px;padding:12px;color:var(--text);font:inherit}.actions{display:flex;justify-content:flex-end;gap:9px;margin-top:18px}.primary{background:var(--accent);color:white;border-radius:11px;padding:10px 16px}.secondary{background:var(--panel2);color:var(--text);border-radius:11px;padding:10px 16px}
@media(max-width:560px){header{height:62px;padding:0 16px}main{padding:24px 14px 12px}.welcome{margin:18px 0 20px}.msg{max-width:90%}.settings{padding:8px 10px}}
</style></head>
<body>
<header><div class="brand"><div class="logo">✦</div><span>MONU AI</span></div><button class="settings" id="settingsBtn">⚙ Settings</button></header>
<main><section class="welcome" id="welcome"><div class="orb">✦</div><h1>Hello! I'm MONU AI</h1><p>Your personal AI assistant. Ask me anything.</p></section>
<section id="chat" aria-live="polite"></section>
<div class="composer"><textarea id="prompt" rows="1" placeholder="Message MONU AI…"></textarea><button class="send" id="send" aria-label="Send">➤</button></div><div class="status" id="status">Ready · Powered by Gemini</div></main>
<div class="overlay" id="overlay"><div class="modal"><h2>MONU AI Settings</h2><p>Your access token is saved only in this browser. Never enter your Gemini API key here.</p><label for="token">MONU Access Token</label><input id="token" type="password" autocomplete="off" placeholder="Enter your MONU access token"><div class="actions"><button class="secondary" id="cancel">Cancel</button><button class="primary" id="save">Save</button></div></div></div>
<script>
const chat=document.getElementById('chat'),promptBox=document.getElementById('prompt'),sendBtn=document.getElementById('send'),statusEl=document.getElementById('status'),overlay=document.getElementById('overlay'),tokenInput=document.getElementById('token');
let history=[];
function addMessage(text,role){const el=document.createElement('div');el.className='msg '+(role==='user'?'user':'bot');el.textContent=text;chat.appendChild(el);el.scrollIntoView({behavior:'smooth',block:'end'});}
function setBusy(v){sendBtn.disabled=v;statusEl.textContent=v?'Thinking…':'Ready · Powered by Gemini';}
async function send(){const text=promptBox.value.trim();if(!text||sendBtn.disabled)return;const token=localStorage.getItem('monu_access_token')||'';if(!token){overlay.classList.add('open');statusEl.textContent='Add your access token in Settings to start.';return;}
promptBox.value='';promptBox.style.height='auto';document.getElementById('welcome').style.display='none';addMessage(text,'user');setBusy(true);
const recent=history.slice(-24);const messages=[{role:'system',content:'You are MONU AI, a friendly concise personal voice assistant. Reply in the same language as the user; use Bangla when the user speaks Bangla.'},...recent,{role:'user',content:text}];
try{const res=await fetch('/chat',{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({messages})});let data;try{data=await res.json()}catch{throw new Error('Server returned an unreadable response.')}
if(!res.ok){const detail=[data.error,data.upstream_status,data.error_code,data.message].filter(Boolean).join(' | ');throw new Error(detail||'Request failed ('+res.status+')');}
const answer=String(data.answer||'').trim();if(!answer)throw new Error('AI returned an empty response');addMessage(answer,'assistant');history=[...recent,{role:'user',content:text},{role:'assistant',content:answer}];
}catch(e){addMessage('দুঃখিত, সমস্যা হয়েছে: '+e.message,'assistant');statusEl.textContent='Connection error';}finally{sendBtn.disabled=false;if(statusEl.textContent!=='Connection error')statusEl.textContent='Ready · Powered by Gemini';promptBox.focus();}}
sendBtn.addEventListener('click',send);promptBox.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}});promptBox.addEventListener('input',()=>{promptBox.style.height='auto';promptBox.style.height=Math.min(promptBox.scrollHeight,140)+'px';});
document.getElementById('settingsBtn').onclick=()=>{tokenInput.value=localStorage.getItem('monu_access_token')||'';overlay.classList.add('open');};document.getElementById('cancel').onclick=()=>overlay.classList.remove('open');document.getElementById('save').onclick=()=>{localStorage.setItem('monu_access_token',tokenInput.value.trim());overlay.classList.remove('open');statusEl.textContent=tokenInput.value.trim()?'Access token saved · Ready':'Access token required';};overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.classList.remove('open');});
</script></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      return new Response(website, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "MONU AI", configured: Boolean(env.MONU_ACCESS_TOKEN && env.GEMINI_API_KEY) });
    }
    if (request.method !== "POST" || url.pathname !== "/chat") return json({ error: "Not found" }, 404);
    const supplied = request.headers.get("Authorization") || "";
    if (!env.MONU_ACCESS_TOKEN || supplied !== `Bearer ${env.MONU_ACCESS_TOKEN}`) {
      return json({ error: "Unauthorized" }, 401);
    }
    if (!env.GEMINI_API_KEY) return json({ error: "Server is not configured: GEMINI_API_KEY is missing" }, 503);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 30) {
      return json({ error: "Invalid messages" }, 400);
    }
    const messages = body.messages.filter(m =>
      m && ["system", "user", "assistant"].includes(m.role) &&
      typeof m.content === "string" && m.content.length <= 12000
    );
    if (messages.length !== body.messages.length) return json({ error: "Invalid message format" }, 400);

    const systemText = messages.filter(m => m.role === "system").map(m => m.content).join("\\n\\n") + "\\n\\nGive accurate, useful, well-structured answers. Understand the full question. Explain complex topics step by step with examples when useful. Reply naturally in the user’s language, especially Bangla for Bangla queries. Never invent facts, dates, statistics, prices, citations, or capabilities; clearly say when uncertain. Use Google Search for current or changing information and include source links when available.";
    const turns = messages.filter(m => m.role !== "system");
    if (!turns.length || turns[0].role !== "user") return json({ error: "Invalid messages: conversation must start with a user message" }, 400);
    const contents = [];
    for (const message of turns) {
      const role = message.role === "assistant" ? "model" : "user";
      const previous = contents[contents.length - 1];
      if (previous && previous.role === role) previous.parts[0].text += "\\n\\n" + message.content;
      else contents.push({ role, parts: [{ text: message.content }] });
    }

    try {
      const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
        method: "POST",
        headers: { "x-goog-api-key": env.GEMINI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(systemText ? { systemInstruction: { parts: [{ text: systemText }] } } : {}),
          contents,
          tools: [{ googleSearch: {} }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 1800 }
        })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const apiError = data?.error || {};
        const safeMessage = typeof apiError.message === "string" ? apiError.message.slice(0, 240) : "The Gemini API rejected the request.";
        return json({ error: "Gemini API error", upstream_status: upstream.status, error_code: apiError.status || apiError.code || null, message: safeMessage }, 502);
      }
      const answer = data?.candidates?.[0]?.content?.parts?.map(part => typeof part.text === "string" ? part.text : "").join("").trim();
      if (!answer) return json({ error: "AI returned an empty response" }, 502);
      const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = [];
      const seen = new Set();
      for (const chunk of chunks) {
        const web = chunk?.web;
        if (web?.uri && web?.title && !seen.has(web.uri)) {
          seen.add(web.uri);
          sources.push({ title: web.title, url: web.uri });
        }
      }
      const answerWithSources = sources.length
        ? answer + "\n\nSources:\n" + sources.slice(0, 5).map((s, i) => (i + 1) + ". " + s.title + " — " + s.url).join("\n")
        : answer;
      return json({ answer: answerWithSources, sources }, 200);
    } catch {
      return json({ error: "AI service unavailable" }, 502);
    }
  }
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}
