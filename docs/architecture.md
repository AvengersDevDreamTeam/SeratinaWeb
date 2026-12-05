# Architettura del Portale Web — SeratinaWeb 🌐

Questo documento descrive l'architettura del sito statico **SeratinaWeb** (`https://seratina.org`), ospitato su **Firebase Hosting**.

---

## 1. Principi Architetturali

1. **Zero Build Step, Zero Dipendenze npm**: Nessun bundler, nessun `package.json`, nessun runtime Node.js. Le pagine HTML5 usano CSS/JS statici in `assets/`, font Google **Outfit** e **DM Mono**, e immagini `.webp` multi-risoluzione (`320w`/`560w`/`760w`).
2. **Hosting**: Il sito è servito da Firebase Hosting con HTTPS. Le pagine evento `/eventi/{id}` sono generate dal backend (vedi sezione 5).
3. **Pagine sempre disponibili**: Le pagine legali, informative e di opt-out sono statiche e restano consultabili anche se le API non rispondono.

---

## 2. Pagine e Moduli Inclusi

| File | Scopo | API usate |
|---|---|---|
| **`index.html`** | Landing page: header con voci Eventi, Città (`/eventi/citta`), Schermate, Come funziona, Social, Newsletter, Gestori; Hero triptych (pulsanti `App Store` / `Google Play`, ancora `#scarica`), 4 schermate app (`#anteprima`), sezione "Tutta la vita notturna a portata di mappa" (`#scopri`), card social TikTok/Instagram (`#social`), newsletter + footer (`#newsletter`). Reindirizza i link legacy `/?event=ID` a `/eventi/ID`. | `POST /newsletter/subscribe` |
| **`eventi.html`** | Ricerca eventi: elenco paginato con ricerca, filtri (zona, data, categoria) e ordinamento GPS. Le card portano alla pagina evento `/eventi/ID`; link "Sfoglia gli eventi per città" a `/eventi/citta`. | `GET /events`, `GET /events/zones` |
| **`evento.html`** | Template della pagina evento: header, footer, stili e segnaposto `SSR:HEAD` / `SSR:MAIN`. Lo riempie SeratinaBE per servire `/eventi/{id}` e le pagine città e locale (`/eventi/citta`, `/eventi/citta/{slug}`, `/eventi/locale/{username}`, stili `ls-*`); il file grezzo è `noindex`. Usa solo percorsi assoluti (`/assets/...`, `/eventi.html`), perché la pagina vive sotto `/eventi/`. | Nessuna (lo scarica il backend) |
| **`gestori.html`** | Modulo per i titolari dei locali: verifica o correzione dei dati, rivendicazione della scheda o diritto di opposizione (Opt-Out GDPR Art. 21). | `POST /gestori/richiesta` |
| **`privacy.html`** | Informativa sul trattamento dei dati personali (GDPR, Apple App Store, Google Play Data Safety). | — |
| **`terms.html`** | Termini di servizio e clausola di non responsabilità sui dati aggregati. | — |
| **`delete-account.html`** | Istruzioni per richiedere la cancellazione dell'account, richieste dalle policy di Google Play e Apple. | — |
| **`unsubscribe.html`** | Disiscrizione 1-click dalla newsletter dal link presente nelle email (`?token=...`). | `POST /newsletter/unsubscribe` |

Tutte le chiamate vanno all'API pubblica di Seratina, il cui indirizzo è definito negli script di ogni pagina.

---

## 3. Newsletter con Geocoding (`index.html`)

- **Posizione GPS**: `navigator.geolocation` per latitudine e longitudine correnti (opzionale).
- **Ricerca del comune**: OpenStreetMap Nominatim limitato all'Italia (`countrycodes=it`), con selezione della città dall'elenco dei risultati.
- **Invio**: `POST /newsletter/subscribe` con email, città e coordinate.

---

## 4. Ricerca Eventi (`eventi.html`)

- **Elenco**: `GET /events` con parametri `category`, `zone`, `date` (`oggi`, `domani`, `weekend`), `search`, `latitude`/`longitude` (pulsante "Vicino a me"), `page`, `page_size`. "Carica altre serate" richiede la pagina successiva.
- **Zone**: `GET /events/zones` popola il selettore della città.
- **Card come link**: ogni card è un `<a href="/eventi/ID">` verso la pagina evento renderizzata lato server (vedi [deep-linking.md](deep-linking.md)).
- **Stili condivisi**: token, header, griglia e card evento, pulsante "Carica altre serate" e footer sono in `assets/site.css`, usato da `eventi.html` e dal template `evento.html`. Gli stili propri di ciascuna pagina restano inline, tranne la pagina votazione (`assets/votazione.css`, collegato dal backend). Quando cambia `votazione.css` va pubblicato il sito prima del backend.
- **Prezzo**: se l'evento ha più tariffe diverse, la scheda mostra "A partire da €X" con il prezzo minimo; l'elenco delle tariffe resta sotto.
- **Menu mobile**: sotto 769px i link della barra sono sostituiti dal pulsante ☰, che apre il menu a schermo intero di `system.css`.

### Sicurezza dei dati mostrati

I dati degli eventi (titoli, locali, città, immagini) provengono da fonti esterne. Le card sono generate da un template HTML, quindi ogni valore passa da `escapeHtml()` prima di essere inserito; nella scheda evento i valori sono assegnati con `textContent`. Qualsiasi nuovo campo mostrato in pagina deve seguire la stessa regola: mai inserire dati dell'API in `innerHTML` senza escape.

Il comportamento SEO della pagina evento è descritto in [seo.md](seo.md).

## 4b. Statistiche (`assets/analytics.js`)

- **PostHog Cloud EU** (`https://eu.i.posthog.com`), caricato con `<script defer src="/assets/analytics.js">` in `index.html`, `eventi.html`, `evento.html` e `gestori.html`. Il percorso è assoluto perché `evento.html` è servito sotto `/eventi/{id}`.
- **Cookieless**: `cookieless_mode: 'always'`, quindi niente cookie, `localStorage` o `sessionStorage` e nessun banner di consenso. L'id visitatore è un hash calcolato dai server PostHog (IP + user agent + sale giornaliero): stabile nella giornata, nuovo il giorno dopo. Richiede **"Enable cookieless tracking"** attivo in PostHog (Settings → Web analytics), altrimenti gli eventi vengono scartati. Limiti: niente GeoIP né rilevamento bot; utenti sullo stesso IP con lo stesso browser possono essere uniti.
- **Eventi inviati**: solo `$pageview`, `store_badge_clicked` (proprietà `store`: `ios` / `android`, `page`) e `ticket_clicked` (link d'acquisto biglietti nelle pagine `/eventi/<id>` renderizzate dal BE; proprietà `page`), da un listener delegato sui link `a[data-track]`. Autocapture, pageleave, session replay, feature flag e survey sono disattivati per restare nel piano gratuito (1M eventi/mese).
- **Chiave**: la costante `POSTHOG_KEY` in `analytics.js` (Project API key pubblica `phc_...`, la stessa dell'app). Se viene riportata al valore `phc_REPLACE_ME` lo script non fa nulla.
- Per tracciare un nuovo link basta aggiungere `data-track="nome_evento"` (ed eventualmente `data-store`). Ogni evento nuovo va descritto in `privacy.html` (sezione 3.g).

---

## 5. Hosting e Deploy

Firebase Hosting (progetto `gen-lang-client-0131025154`) serve `https://seratina.org` con HTTPS; `www` e `http` sono reindirizzati a `https://seratina.org`. Il workflow `.github/workflows/firebase-hosting.yml` pubblica a ogni push su `main` con il secret `FIREBASE_SERVICE_ACCOUNT`. Lo sviluppo avviene su `develop`: le modifiche vanno online solo dopo il merge in `main`.

`firebase.json` pubblica la radice del repo (esclusi `docs/`, `README.md` e i file nascosti) e inoltra al servizio Cloud Run `seratina-be` (`europe-west8`), con il path invariato:
- `/eventi/**`: pagina evento e pagine città e locale, renderizzate lato server.
- `/votazione/**`: pagina della votazione di gruppo, renderizzata lato server dallo stesso template `evento.html` (`Cache-Control: no-store`, quindi mai in cache). I suoi stili sono in `assets/votazione.css`; l'immagine di anteprima WhatsApp è `assets/share-votazione.jpg`.
- `/sitemap-eventi.xml`: sitemap degli eventi.

I file statici hanno la precedenza sui rewrite, quindi `eventi.html` resta servito come file. Le risposte del backend sono messe in cache dalla CDN di Firebase (`s-maxage=3600`).
