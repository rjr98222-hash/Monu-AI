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
    if (!env.OPENAI_API_KEY) return json({ error: "Server is not configured" }, 503);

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

    try {
      const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ model: "gpt-4o-mini", messages, temperature: 0.7, max_tokens: 700 })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const apiError = data?.error || {};
        const safeMessage = typeof apiError.message === "string"
          ? apiError.message.slice(0, 240)
          : "The AI provider rejected the request.";
        return json({
          error: "OpenAI API error",
          upstream_status: upstream.status,
          error_type: apiError.type || "unknown",
          error_code: apiError.code || null,
          message: safeMessage
        }, 502);
      }
      const answer = data?.choices?.[0]?.message?.content?.trim();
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
