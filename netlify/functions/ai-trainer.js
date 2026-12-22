// Netlify Function: AI Trainer proxy. Keep OPENAI_API_KEY in Netlify environment variables.
const windows = new Map();

function rateLimit(key, now) {
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 5;
  const previous = windows.get(key) || [];
  const recent = previous.filter((stamp) => now - stamp < windowMs);
  if (recent.length >= maxRequests) {
    windows.set(key, recent);
    return false;
  }
  recent.push(now);
  windows.set(key, recent);
  // Keep the in-memory map bounded.
  if (windows.size > 2000) {
    for (const [storedKey, stamps] of windows) {
      if (!stamps.some((stamp) => now - stamp < windowMs)) windows.delete(storedKey);
      if (windows.size <= 1500) break;
    }
  }
  return true;
}

exports.handler = async (event) => {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || "https://gyaim.netlify.app";
  const origin = event.headers && (event.headers.origin || event.headers.Origin);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": allowedOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };
  if (origin && origin !== allowedOrigin) {
    return { statusCode: 403, headers, body: JSON.stringify({ error: "Origine non autorizzata." }) };
  }
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: JSON.stringify({ error: "Metodo non consentito." }) };
  if (!process.env.OPENAI_API_KEY) return { statusCode: 503, headers, body: JSON.stringify({ error: "AI non configurata: aggiungi OPENAI_API_KEY nelle variabili ambiente di Netlify." }) };

  const now = Date.now();
  const ip = (event.headers && (event.headers["x-nf-client-connection-ip"] || event.headers["x-forwarded-for"])) || "unknown";
  const clientKey = String(ip).split(",")[0].trim().slice(0, 100);
  if (!rateLimit(clientKey, now)) {
    return { statusCode: 429, headers, body: JSON.stringify({ error: "Hai inviato diverse richieste in poco tempo. Aspetta 10 minuti e riprova." }) };
  }

  let payload;
  try { payload = JSON.parse(event.body || "{}"); }
  catch { return { statusCode: 400, headers, body: JSON.stringify({ error: "Richiesta non valida." }) }; }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  const history = Array.isArray(payload.history) ? payload.history.slice(-4) : [];
  if (!message || message.length > 1000) return { statusCode: 400, headers, body: JSON.stringify({ error: "Scrivi un messaggio (massimo 1000 caratteri)." }) };

  const transcript = history
    .filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
    .map(item => ({ role: item.role, content: item.content.slice(0, 800) }));
  transcript.push({ role: "user", content: message });

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: "Sei AI GYM, un assistente fitness prudente, motivante e concreto. Rispondi in italiano in modo conciso (idealmente entro 120 parole). Personalizza consigli generali su allenamento, recupero e abitudini. Non diagnosticare, non prescrivere diete estreme o farmaci. Se l'utente riferisce dolore, infortunio, gravidanza o patologie, invita a rivolgersi a un professionista sanitario e non proporre esercizi che possano aggravare il problema. Non promettere risultati. Chiedi chiarimenti quando mancano informazioni importanti.",
        input: transcript,
        store: false,
        max_output_tokens: 350
      })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error", response.status, data && data.error && data.error.type, data && data.error && data.error.code, data && data.error && typeof data.error.message === "string" ? data.error.message.slice(0, 300) : "");
      return { statusCode: 502, headers, body: JSON.stringify({ error: "Il servizio AI al momento non riesce a rispondere. Riprova tra poco." }) };
    }
    const answer = (data.output || []).flatMap(item => item.content || []).filter(part => part.type === "output_text").map(part => part.text).join("\n").trim();
    if (!answer) return { statusCode: 502, headers, body: JSON.stringify({ error: "La risposta AI è vuota. Riprova." }) };
    return { statusCode: 200, headers, body: JSON.stringify({ answer }) };
  } catch (error) {
    console.error("AI Trainer request failed", error && error.message);
    return { statusCode: 502, headers, body: JSON.stringify({ error: "Connessione al servizio AI non riuscita." }) };
  }
};