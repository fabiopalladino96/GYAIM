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
4. Facoltativamente imposta `ALLOWED_ORIGIN` a `https://gyaim.netlify.app` (questo è anche il valore predefinito).
5. Avvia un nuovo deploy. La funzione è disponibile su `/.netlify/functions/ai-trainer`.

La chiave API deve restare esclusivamente nelle variabili ambiente di Netlify. Non inserirla mai nel codice, nel repository o nel browser. L'uso dell'API è fatturato separatamente da ChatGPT e richiede un account API con billing attivo.

## Controlli di consumo attuali
- Modello predefinito economico: `gpt-4.1-mini`.
- Risposte limitate a 350 token; istruzioni per risposte concise.
- Cronologia inviata limitata agli ultimi 4 messaggi e contenuti accorciati.
- Messaggi utente limitati a 1.000 caratteri.
- Limitazione di base: massimo 5 richieste ogni 10 minuti per IP, mantenuta in memoria dall'istanza della Function.

**Importante:** il limite per IP in memoria è solo una protezione di base e può azzerarsi quando Netlify riavvia o moltiplica le istanze. Non è un tetto di spesa globale e non garantisce da solo la protezione contro abusi. Prima di un rilascio pubblico su larga scala serve un rate limiter persistente/condiviso e monitoraggio dei consumi e dei limiti del progetto OpenAI.

La chat fornisce informazioni generali e non sostituisce un medico o un professionista qualificato. Le statistiche restano sul dispositivo.

## Deploy automatico
Ogni aggiornamento pubblicato sul branch `main` avvia un nuovo deploy Netlify, se il sito è collegato a questa repository.
