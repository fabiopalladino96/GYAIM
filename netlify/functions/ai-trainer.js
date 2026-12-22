// Netlify Function: AI Trainer proxy. Keep OPENAI_API_KEY in Netlify environment variables.
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: JSON.stringify({ error: "Metodo non consentito." }) };
  if (!process.env.OPENAI_API_KEY) return { statusCode: 503, headers, body: JSON.stringify({ error: "AI non configurata: aggiungi OPENAI_API_KEY nelle variabili ambiente di Netlify." }) };

  let payload;
  try { payload = JSON.parse(event.body || "{}"); }
  catch { return { statusCode: 400, headers, body: JSON.stringify({ error: "Richiesta non valida." }) }; }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  const history = Array.isArray(payload.history) ? payload.history.slice(-8) : [];
  if (!message || message.length > 2000) return { statusCode: 400, headers, body: JSON.stringify({ error: "Scrivi un messaggio (massimo 2000 caratteri)." }) };

  const transcript = history
    .filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
    .map(item => ({ role: item.role, content: item.content.slice(0, 2000) }));
  transcript.push({ role: "user", content: message });

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: "Sei AI GYM, un assistente fitness prudente, motivante e concreto. Rispondi in italiano. Personalizza consigli generali su allenamento, recupero e abitudini. Non diagnosticare, non prescrivere diete estreme o farmaci. Se l'utente riferisce dolore, infortunio, gravidanza o patologie, invita a rivolgersi a un professionista sanitario e non proporre esercizi che possano aggravare il problema. Non promettere risultati. Chiedi chiarimenti quando mancano informazioni importanti.",
        input: transcript,
        store: false,
        max_output_tokens: 700
      })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error", response.status, data && data.error && data.error.type);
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