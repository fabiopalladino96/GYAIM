# AI GYM – Personal Trainer PWA

Prima versione installabile di AI GYM.

## Contenuto
- `index.html`: app web interattiva in italiano
- `manifest.webmanifest`: configurazione PWA
- `sw.js`: service worker e cache offline
- `icons/`: icone dell'app

## Stato attuale
Questa versione genera schede dimostrative tramite regole locali. **Non è ancora collegata a un modello AI esterno.**

Per integrare una vera AI serve un backend HTTPS con una chiave API custodita lato server. Non inserire mai chiavi segrete nel frontend o nel repository.

## Installazione su iPhone
1. Pubblicare la cartella su un hosting HTTPS (ad esempio Netlify).
2. Aprire l'indirizzo HTTPS in Safari.
3. Toccare Condividi → Aggiungi alla schermata Home.

## Limiti
Le statistiche sono salvate localmente sul dispositivo. Non ci sono account, sincronizzazione cloud o backend. Le schede sono indicazioni generali e non sostituiscono valutazioni professionali.