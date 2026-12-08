// PeerTalk server function: forwards Tyler's conversation to the Anthropic API.
// The API key lives only in Netlify environment variables, never in the page.
// Conversation text is passed through and not stored or logged here.

const MAX_MESSAGES = 80;
const MAX_CHARS = 150000;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const code = process.env.PEERTALK_ACCESS_CODE;
  if (!code) return json({ error: "no_access_code_configured" }, 500);
  if (!safeEqual(req.headers.get("x-access-code") || "", code)) return json({ error: "bad_code" }, 401);

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: "no_key" }, 500);

  let body;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  if (body.mode === "ping") return json({ ok: true });

  const { system, messages, tier, stream } = body;
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MESSAGES) return json({ error: "bad_messages" }, 400);
  let total = typeof system === "string" ? system.length : 0;
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || !m.content.trim()) return json({ error: "bad_messages" }, 400);
    total += m.content.length;
  }
  if (messages[0].role !== "user" || total > MAX_CHARS) return json({ error: "bad_messages" }, 400);

  const model = tier === "rich"
    ? (process.env.MODEL_RICH || "claude-sonnet-5-5")
    : (process.env.MODEL_FAST || "claude-haiku-5-5");
  const max_tokens = Math.min(Math.max(parseInt(body.max_tokens, 10) || 350, 50), 2000);

  const payload = { model, max_tokens, messages, stream: !!stream };
  if (typeof system === "string" && system.trim()) payload.system = system;

  const base = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";
  let upstream;
  try {
    upstream = await fetch(base + "/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return json({ error: "upstream_unreachable" }, 502);
  }

  if (!upstream.ok) {
    const status = upstream.status;
    const error = status === 429 || status === 529 ? "rate_limited" : status === 401 ? "bad_api_key" : "upstream_error";
    return json({ error, status }, 502);
  }

  if (stream) {
    return new Response(upstream.body, {
      headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
    });
  }
  const data = await upstream.json();
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  return json({ text });
};

export const config = { path: "/api/chat" };
