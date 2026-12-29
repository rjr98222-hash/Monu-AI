const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Content-Type": "application/json; charset=utf-8",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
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

    const systemText = messages.filter(m => m.role === "system").map(m => m.content).join("\n\n");
    const contents = messages.filter(m => m.role !== "system").map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));
    if (!contents.length) return json({ error: "A user message is required" }, 400);

    try {
      const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
        method: "POST",
        headers: {
          "x-goog-api-key": env.GEMINI_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...(systemText ? { systemInstruction: { parts: [{ text: systemText }] } } : {}),
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
        })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const apiError = data?.error || {};
        const safeMessage = typeof apiError.message === "string"
          ? apiError.message.slice(0, 240)
          : "The Gemini API rejected the request.";
        return json({
          error: "Gemini API error",
          upstream_status: upstream.status,
          error_code: apiError.status || apiError.code || null,
          message: safeMessage
        }, 502);
      }
      const answer = data?.candidates?.[0]?.content?.parts
        ?.map(part => typeof part.text === "string" ? part.text : "")
        .join("").trim();
      if (!answer) return json({ error: "AI returned an empty response" }, 502);
      return json({ answer }, 200);
    } catch {
      return json({ error: "AI service unavailable" }, 502);
    }
  }
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}
