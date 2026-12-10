# SEO & Indicizzazione — SeratinaWeb 🔎

Questo documento descrive come il sito si presenta ai motori di ricerca e agli assistenti AI.

---

## 1. Meta Tag e Dati Strutturati per Pagina

| Pagina | Canonical | Schema.org |
|---|---|---|
| `index.html` | `https://seratina.org/` | `Organization`, `WebSite`, `SoftwareApplication` (gratuita, iOS e Android) |
| `eventi.html` | `https://seratina.org/eventi.html` | `CollectionPage` |
| `/eventi/ID` | `https://seratina.org/eventi/ID` | `Event` e `BreadcrumbList` (nell'HTML generato dal backend, vedi sezione 2) |
| `/eventi/citta` | `https://seratina.org/eventi/citta` | `BreadcrumbList` (generata dal backend, vedi sezione 3) |
| `/eventi/citta/SLUG` | `https://seratina.org/eventi/citta/SLUG` | `BreadcrumbList` e `ItemList` delle serate (vedi sezione 3) |
| `/eventi/locale/USERNAME` | `https://seratina.org/eventi/locale/USERNAME` | `BreadcrumbList`, `Place` e `ItemList` delle serate (vedi sezione 3) |
| `evento.html` | — | Template delle pagine generate dal backend, `noindex` (vedi sezione 2) |

Ogni pagina pubblica ha `title`, meta description, Open Graph (`og:title`, `og:description`, `og:url`, `og:image`), Twitter Card e un solo `<h1>`.

`SoftwareApplication` espone `downloadUrl` con i link App Store e Google Play.

---

## 2. Indicizzazione delle Singole Serate

Ogni serata ha un solo URL: `https://seratina.org/eventi/ID`.

**Pagina renderizzata lato server.** Firebase Hosting inoltra `/eventi/**` al backend su Cloud Run (`GET /eventi/{id}`, `event_page_renderer.py` in SeratinaBE). Il backend riempie il template `evento.html` di questo repo, quindi la pagina ha header, footer e stili del sito. Google riceve già nell'HTML:
- `<title>` (`{titolo} @ {locale} — Seratina`), description, canonical, Open Graph e Twitter Card;
- schema `Event` e `BreadcrumbList` in JSON-LD. In `Event`, `startDate` ha l'offset del fuso di Roma (`+01:00`/`+02:00`), altrimenti Google può leggerlo come UTC. `organizer.url` e `location.url` puntano alla pagina del locale; `offers.url` punta al link dei biglietti, se c'è;
- `<h1>`, locandina, data, orario, locale, indirizzo, prezzo e descrizione;
- link interni: breadcrumb (la città porta alla pagina città), nome del locale verso la pagina del locale e tutte le prossime serate dello stesso locale (anche quelle nascoste dietro "Mostra tutte", che restano nell'HTML).

Non serve eseguire JavaScript, quindi la pagina si indicizza come una pagina statica. Le risposte restano in cache sulla CDN di Firebase per un'ora (`s-maxage=3600`).

**Stati della pagina:**
- **Evento inesistente**: 410 Gone con `noindex, follow`. Lo scraper cancella le serate passate: il 410 dice a Google che la pagina non tornerà.
- **Evento passato**: 200 con il badge "Evento concluso". La pagina resta indicizzabile e non perde il valore accumulato.

**Template `evento.html`.** È pubblico (il backend lo scarica da `https://seratina.org/evento.html`), ma il blocco `<!--SSR:HEAD-->` contiene `<meta name="robots" content="noindex">`: il file grezzo non si indicizza, mentre nelle pagine generate il backend sostituisce l'intero blocco.

**Elenco `eventi.html`.** Ha canonical statico verso `eventi.html`. Le card sono link `<a href="/eventi/ID">` generati via JavaScript dalle API, quindi non sono nell'HTML iniziale: i link interni statici verso le serate arrivano dalle pagine città e locale (sezione 3). La vecchia scheda in modal (`eventi.html?event=ID`) non esiste più.

---

## 3. Pagine per Città e per Locale

Servono a due cose: dare a ogni `/eventi/ID` link interni nell'HTML (prima Google le trovava quasi solo dalla sitemap e molte restavano "Rilevata, ma attualmente non indicizzata") e avere pagine per le ricerche "eventi a <città>" e "<locale> <città>".

**Pagine.** Generate da SeratinaBE (`listing_page_renderer.py`) nel template `evento.html`, servite dal rewrite `/eventi/**`:
- `/eventi/citta`: tutte le città con serate in programma, per regione, con il numero di serate.
- `/eventi/citta/SLUG` (es. `/eventi/citta/milano`): testo introduttivo dai dati, striscia con i loghi dei 10 locali con più serate, tutte le serate future in ordine di data, griglia di tutti i locali della città.
- `/eventi/locale/USERNAME` (username Instagram del locale): scheda del locale e tutte le sue serate future.

Tutte le serate sono nell'HTML anche quando sono nascoste dietro "Mostra tutte".

**Soglia.**
- **Città**: è indicizzabile e in sitemap solo con almeno 3 serate future (`MIN_INDEXABLE_EVENTS = 3` in SeratinaBE). Con 1-2 serate è una pagina povera: ha `noindex, follow`, ma resta linkata dall'elenco città.
- **Locali**: sono sempre indicizzabili e in sitemap, anche senza serate (in quel caso la pagina mostra "Nessuna serata in programma" e il link alla città). Le ricerche reali in Search Console sono "nome locale + città" e le pagine evento scadono (410): la pagina del locale è quella che accumula valore nel tempo.

**Testi.** Title del locale "{locale} {città}: serate, eventi e biglietti", nello stesso ordine delle ricerche. Nelle pagine città: "ad" davanti alle città che iniziano per A ("ad Afragola") e singolare corretto ("1 serata", "1 locale").

**Da dove arrivano i link.** Voce "Città" nell'header (`index.html`, `eventi.html`, template `evento.html`), link "Eventi per città" nel footer, link alle città principali nella sezione `#scopri` di `index.html`, link "Sfoglia gli eventi per città" in `eventi.html`, breadcrumb e nome del locale nelle pagine evento.

**Dati delle città.** Il nome viene da `clubs.city` (normalizzato con `.strip().title()`): valori come `Bari (BA)` o un indirizzo intero creano pagine città separate. Vanno corretti nella tabella `clubs`.

---

## 4. Sitemap e Robots

- **`sitemap.xml`** (statica): home, `eventi.html`, `gestori.html`, `privacy.html`, `terms.html`.
- **Sitemap degli eventi** (`https://seratina.org/sitemap-eventi.xml`): generata dal backend e servita tramite il rewrite di Firebase Hosting; contiene un URL `/eventi/ID` per ogni serata di oggi e dei giorni successivi (fuso Europe/Rome), più `/eventi/citta`, le pagine città con almeno 3 serate e le pagine di tutti i locali. Il `lastmod` è la data di inserimento dell'evento (`scraped_at`), mai la data della serata: Google ignora i `lastmod` futuri. È sullo stesso host del sito, quindi si invia dalla proprietà `seratina.org` di Google Search Console.
- **`robots.txt`**: consente tutto tranne `delete-account.html` e `unsubscribe.html`; autorizza esplicitamente i crawler AI (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`) e dichiara entrambe le sitemap.

---

## 5. Contenuti per Assistenti AI

- **`llms.txt`**: panoramica del servizio, copertura geografica e link principali.
- **`llms-full.txt`**: documentazione estesa delle funzionalità (mappa, scheda serata, filtri per categoria, locali seguiti e notifiche, newsletter, area gestori, privacy).

Entrambi descrivono le categorie reali degli eventi (Club, Musica, Festival, Aperitivo, Arte & Spettacolo): Seratina non gestisce i generi musicali, quindi non vanno citati né qui né nei meta tag.

---

## 6. Checklist per le Modifiche

- Nuova pagina pubblica: canonical, title, description, Open Graph, un `<h1>`, voce in `sitemap.xml`.
- Pagina di servizio da non indicizzare: `Disallow` in `robots.txt` e nessuna voce in `sitemap.xml`.
- Nuova funzionalità del prodotto: aggiornare `llms.txt` e `llms-full.txt`.
- Modifica ai campi dell'evento mostrati o indicizzati: aggiornare `event_page_renderer.py` in SeratinaBE (pagina evento) e, per le card dell'elenco, il template in `eventi.html` con `escapeHtml()` su ogni nuovo valore.
- Modifica ai contenuti delle pagine città e locale: `listing_page_renderer.py` in SeratinaBE; stili `ls-*` in `evento.html`.
- Modifica all'header: va fatta in `index.html`, `eventi.html` e `evento.html`. Il backend evidenzia "Città" sulle pagine città e locale cercando il markup esatto dei link `href="/eventi.html" class="nav__link" aria-current="page"` e `href="/eventi/citta" class="nav__link"`.
- Modifica a header, footer o stili della pagina evento: `evento.html` e `assets/site.css`. Il backend rilegge il template entro 10 minuti; le pagine già in cache CDN si aggiornano entro un'ora.
- Le modifiche diventano visibili ai motori di ricerca solo dopo il merge di `develop` in `main` (deploy Firebase Hosting).
