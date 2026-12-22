AI GYM - prima versione PWA

CONTENUTO
- index.html: app interattiva in italiano
- manifest.webmanifest: configurazione installabile
- sw.js: cache offline di base
- icons/: icone app

IMPORTANTE
Questa versione è un prototipo funzionante con generazione di schede basata su regole locali.
Non è collegata a un modello di intelligenza artificiale esterno. Per aggiungere una vera AI serve un backend HTTPS con una chiave API custodita lato server; non inserire mai chiavi segrete nel codice dell'app.

COME INSTALLARLA SU IPHONE
1. Pubblica l'intera cartella su un hosting HTTPS (ad esempio GitHub Pages o Netlify).
2. Apri l'indirizzo HTTPS in Safari su iPhone.
3. Tocca Condividi > Aggiungi alla schermata Home.
4. Avvia AI GYM dalla nuova icona.

LIMITI E SICUREZZA
- Le statistiche sono salvate solo nel browser/dispositivo.
- Non c'è account, cloud sync, telemetria o backend.
- Le schede sono esempi generali e non sostituiscono valutazioni professionali.
- Il campo limitazioni non è un controllo medico: le esclusioni automatiche sono minime.
- Prima di un rilascio pubblico servono test, privacy policy, accessibilità e revisione della sicurezza.