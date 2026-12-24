// Netlify Function: AI Trainer proxy. Keep OPENAI_API_KEY in Netlify environment variables.
const windows = new Map();
function rateLimit(key, now) {
  const windowMs = 10 * 60 * 1000, maxRequests = 5;
  const recent = (windows.get(key) || []).filter(stamp => now - stamp < windowMs);
  if (recent.length >= maxRequests) { windows.set(key, recent); return false; }
  recent.push(now); windows.set(key, recent);
  if (windows.size > 2000) for (const [storedKey, stamps] of windows) {
    if (!stamps.some(stamp => now - stamp < windowMs)) windows.delete(storedKey);
    if (windows.size <= 1500) break;
  }
  return true;
}
function safeProfile(value) {
  const p = value && typeof value === "object" ? value : {};
  const age = Number(p.age), days = Number(p.days);
  return {
    age: Number.isFinite(age) ? Math.min(90, Math.max(16, age)) : 30,
    days: Number.isFinite(days) ? Math.min(5, Math.max(2, days)) : 3,
    goal: ["massa","forza","dimagrire","benessere"].includes(p.goal) ? p.goal : "benessere",
    level: ["principiante","intermedio","avanzato"].includes(p.level) ? p.level : "principiante",
    place: p.place === "casa" ? "casa" : "palestra",
    limits: typeof p.limits === "string" ? p.limits.trim().slice(0,300) : ""
  };
}
function outputText(data) {
  return (data.output || []).flatMap(item => item.content || []).filter(part => part.type === "output_text").map(part => part.text).join("\n").trim();
}
exports.handler = async (event) => {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || "https://gyaim.netlify.app";
  const origin = event.headers && (event.headers.origin || event.headers.Origin);
  const headers = {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":allowedOrigin,"Vary":"Origin","Access-Control-Allow-Headers":"Content-Type","Access-Control-Allow-Methods":"POST, OPTIONS"};
  if (origin && origin !== allowedOrigin) return {statusCode:403,headers,body:JSON.stringify({error:"Origine non autorizzata."})};
  if (event.httpMethod === "OPTIONS") return {statusCode:204,headers,body:""};
  if (event.httpMethod !== "POST") return {statusCode:405,headers,body:JSON.stringify({error:"Metodo non consentito."})};
  if (!process.env.OPENAI_API_KEY) return {statusCode:503,headers,body:JSON.stringify({error:"AI non configurata: aggiungi OPENAI_API_KEY nelle variabili ambiente di Netlify."})};
  const now=Date.now(), ip=(event.headers && (event.headers["x-nf-client-connection-ip"] || event.headers["x-forwarded-for"])) || "unknown";
  const clientKey=String(ip).split(",")[0].trim().slice(0,100);
  if (!rateLimit(clientKey,now)) return {statusCode:429,headers,body:JSON.stringify({error:"Hai inviato diverse richieste in poco tempo. Aspetta 10 minuti e riprova."})};
  let payload;
  try { payload=JSON.parse(event.body || "{}"); } catch { return {statusCode:400,headers,body:JSON.stringify({error:"Richiesta non valida."})}; }
  const action=payload.action === "generate_plan" ? "generate_plan" : "chat";
  const healthPattern=/\b(diabete|diabet\w*|obes\w*|ipertension\w*|cardiopat\w*|patolog\w*|infortun\w*|ernia|protes\w*|artrit\w*|artros\w*|epiless\w*|tumor\w*|cancro|gravid\w*|insulin\w*|amputat\w*|amputazion\w*|arto\s+mancante|senza\s+(?:un\s+)?(?:piede|gamba|braccio|arto)|manca\s+(?:un\s+)?(?:piede|gamba|braccio|arto)|disabil\w*|disabile|sedia\s+a\s+rotelle|parapleg\w*|tetrapleg\w*|emipleg\w*|sclerosi\s+multipla|parkinson|trapiant\w*|chemioterap\w*|radioterap\w*|operat\w*|intervent\w*\s+chirurg\w*|malattia\s+cronica|condizione\s+medica|problemi?\s+di\s+salute|amputazion\w*|disabil\w*|parapleg\w*|tetrapleg\w*|emipleg\w*|sclerosi\s+multipla|parkinson|protesi\s+(?:di\\s+)?(?:arto|gamba|braccio|anca|ginocchio)|problemi?\s+(?:al|di)\s+(?:cuore|schiena|ginocchio|anca))\b/i;
  const submittedMessage=typeof payload.message === "string" ? payload.message : "";
  const submittedLimits=payload.profile && typeof payload.profile.limits === "string" ? payload.profile.limits : "";
  const submittedHistory=Array.isArray(payload.history) ? payload.history.map(item => item && typeof item.content === "string" ? item.content : "").join(" ") : "";
  if (healthPattern.test(submittedMessage) || healthPattern.test(submittedLimits) || healthPattern.test(submittedHistory)) return {statusCode:403,headers,body:JSON.stringify({error:"Per la tua sicurezza, contatta il medico o un professionista sanitario prima di svolgere attività fisica."})};
  let input,instructions,maxOutputTokens;
  if (action === "generate_plan") {
    const p=safeProfile(payload.profile);
    instructions="Sei AI GYM, un personal trainer digitale prudente. Crea un programma generale di allenamento in italiano basato sul profilo fornito. Non fare diagnosi, non prescrivere diete o farmaci. Se il profilo indica dolore, infortunio, patologia, gravidanza o limitazioni mediche, non prescrivere esercizi: spiega brevemente che serve prima il parere di un professionista sanitario. Non inventare attrezzatura: per casa usa esercizi a corpo libero o zaino leggero; in palestra usa macchine ed esercizi comuni. Proponi 4-6 esercizi totali, dosi realistiche e indicazioni tecniche concise. La scheda è una singola sessione-tipo, non una pianificazione medica. Rispondi SOLO con JSON valido con chiavi title, summary e plan. plan deve essere un array di oggetti con name, how, dose, muscle. Non inserire testo fuori dal JSON.";
    input="Crea la scheda per questo profilo: "+JSON.stringify(p)+". Restituisci il risultato esclusivamente come json valido."; maxOutputTokens=1600;
  } else {
    const message=typeof payload.message === "string" ? payload.message.trim() : "";
    if (!message || message.length>1000) return {statusCode:400,headers,body:JSON.stringify({error:"Scrivi un messaggio (massimo 1000 caratteri)."})};
    const history=Array.isArray(payload.history) ? payload.history.slice(-4) : [];
    const transcript=history.filter(item=>item && ["user","assistant"].includes(item.role) && typeof item.content==="string").map(item=>({role:item.role,content:item.content.slice(0,800)}));
    transcript.push({role:"user",content:message});
    instructions="Sei AI GYM, un assistente fitness prudente, motivante e concreto. Rispondi in italiano in modo conciso (idealmente entro 120 parole). Tieni conto del profilo atleta quando pertinente: "+JSON.stringify(safeProfile(payload.profile))+". Personalizza consigli generali su allenamento, recupero e abitudini. Non diagnosticare, non prescrivere diete estreme o farmaci. Se l'utente riferisce dolore, infortunio, gravidanza o patologie, invita a rivolgersi a un professionista sanitario e non proporre esercizi che possano aggravare il problema. Non promettere risultati. Chiedi chiarimenti quando mancano informazioni importanti.";
    input=transcript; maxOutputTokens=350;
  }
  try {
    const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":`Bearer ${process.env.OPENAI_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL || "gpt-4.1-mini",instructions,input,store:false,max_output_tokens:maxOutputTokens,...(action === "generate_plan" ? {text:{format:{type:"json_object"}}} : {})})});
    const data=await response.json();
    if (!response.ok) { console.error("OpenAI API error",response.status,data && data.error && data.error.type,data && data.error && data.error.code,data && data.error && typeof data.error.message==="string" ? data.error.message.slice(0,300) : ""); return {statusCode:502,headers,body:JSON.stringify({error:"Il servizio AI al momento non riesce a rispondere. Riprova tra poco."})}; }
    const answer=outputText(data);
    if (!answer) return {statusCode:502,headers,body:JSON.stringify({error:"La risposta AI è vuota. Riprova."})};
    if (action === "generate_plan") {
      let result; try { const cleaned=answer.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,""); result=JSON.parse(cleaned); } catch { console.error("AI plan JSON parse failed",answer.slice(0,500)); return {statusCode:502,headers,body:JSON.stringify({error:"La risposta AI non è arrivata in formato scheda. Riprova."})}; }
      if (!Array.isArray(result.plan) || result.plan.length<1 || result.plan.length>8) return {statusCode:502,headers,body:JSON.stringify({error:"La scheda generata non è valida. Riprova."})};
      const plan=result.plan.map(item=>({name:String(item.name || "Esercizio").slice(0,80),how:String(item.how || "").slice(0,300),dose:String(item.dose || "").slice(0,80),muscle:String(item.muscle || "Generale").slice(0,60)}));
      return {statusCode:200,headers,body:JSON.stringify({title:String(result.title || "La tua scheda AI").slice(0,80),summary:String(result.summary || "Scheda generata in base al tuo profilo.").slice(0,240),plan})};
    }
    return {statusCode:200,headers,body:JSON.stringify({answer})};
  } catch (error) {
    console.error("AI Trainer request failed",error && error.message);
    return {statusCode:502,headers,body:JSON.stringify({error:"Connessione al servizio AI non riuscita."})};
  }
};