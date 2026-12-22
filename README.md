# AI GYM – Personal Trainer PWA

Progressive Web App in italiano, con interfaccia mobile-first.

## Funzioni
- Profilo atleta e generazione di una scheda dimostrativa tramite regole locali.
- Sessione allenamento, timer recupero e statistiche salvate nel browser.
- Chat AI Trainer tramite Netlify Function e OpenAI Responses API.

## Deploy su Netlify
1. Collega questa repository a Netlify e pubblica il branch `main`.
2. In **Site configuration → Environment variables**, aggiungi `OPENAI_API_KEY` con una chiave API OpenAI.
3. Facoltativamente imposta `OPENAI_MODEL` (default: `gpt-4.1-mini`).
4. Avvia un nuovo deploy. La funzione è disponibile su `/.netlify/functions/ai-trainer`.

La chiave API deve restare esclusivamente nelle variabili ambiente di Netlify. Non inserirla mai nel codice, nel repository o nel browser. L'uso dell'API è fatturato separatamente da ChatGPT e richiede un account API con billing attivo.

## Note prima del rilascio pubblico
La funzione limita dimensione dei messaggi e cronologia, ma per un'app pubblica è ancora necessario aggiungere rate limiting persistente, protezione anti-abuso e monitoraggio dei costi. La chat fornisce informazioni generali e non sostituisce un medico o un professionista qualificato. Le statistiche restano sul dispositivo.
