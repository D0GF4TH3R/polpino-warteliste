# polpino.de (Entwurf P134)

Eigenständige, statische Webseite von **Polpino Deutschland**, einem Dienst der BB Project Space UG (haftungsbeschränkt), Hamburg. Technik und Betrieb: Aigency AG, Zürich. Stand: Entwurf vom 01.12.2026 mit Platzhaltern, noch nicht live.

Gestaltung, Bauteile und Bilder sind von polpino.ch übernommen (Startseite «acht Arme», Beta, Textseiten). Texte für Deutschland mit ß, Du-Form wie auf polpino.ch. Impressum und Datenschutz sind wörtlich die Texte T1 und T2 aus `57_Deutschland_Vertraege_und_Texte.md`. Alle Seiten tragen `noindex, nofollow`, `robots.txt` sperrt alles bis zum Start.

## Inhalt

- `index.html`, `beta.html`, `impressum.html`, `datenschutz.html`, `404.html`
- `assets/seite.css` (Startseite), `assets/text.css` (Beta, Textseiten, 404, mit Klasse `platzhalter`)
- `assets/seite.js` (Beispiele der acht Arme für Deutschland; ohne Skript bleibt alles sichtbar)
- `assets/img/`, `assets/fonts/` (Kopien aus polpino.ch, keine Verweise nach außen)
- `robots.txt` (Disallow: /), `CNAME` (polpino.de, nur für GitHub Pages), `.nojekyll`

Pfade sind relativ, nur `404.html` nutzt Pfade ab `/`, weil sie unter jedem Pfad ausgeliefert wird. Der Ordner ist darum nur als Wurzel einer eigenen Domain vollständig; unter `polpino.ch/de/` sieht die 404-Seite ungestylt aus.

## Ausliefern

**Variante A, Cloudflare Pages:** Neues Pages-Projekt, mit dem Repo verbunden, Zweig `gh-pages`, kein Build-Befehl, Ausgabeordner `de`. Unter «Custom domains» `polpino.de` (und `www.polpino.de` mit Weiterleitung) eintragen; DNS bei Hostpoint auf Cloudflare zeigen lassen oder die Zone zu Cloudflare umziehen. `CNAME` wird dort ignoriert, `404.html` erkennt Cloudflare Pages selbst.

**Variante B, eigene GitHub-Pages-Seite:** Eigenes Repo (etwa `polpino-de`) anlegen und den Ordner als Wurzel pushen:

```
git subtree split --prefix de -b polpino-de-pages
git push git@github.com:<konto>/polpino-de.git polpino-de-pages:gh-pages
```

In den Repo-Einstellungen Pages auf `gh-pages` / Wurzel stellen; `CNAME` setzt die Domain `polpino.de`. DNS bei Hostpoint: A-Einträge auf die GitHub-Pages-Adressen, `www` als CNAME auf `<konto>.github.io`. Danach «Enforce HTTPS».

Hinweis: Solange `de/` im Zweig `gh-pages` von polpino.ch liegt, ist der Entwurf auch unter `polpino.ch/de/` erreichbar (noindex).

Beim Start: `robots.txt` auf `Allow: /` stellen und `noindex` entfernen, erst wenn alle Platzhalter ersetzt sind und Dominic abgenommen hat.

## Platzhalter

Jede Stelle mit der Nummer trägt zusätzlich den Kommentar `<!-- NUMMER_DE: hier einsetzen -->`. Sichtbare Platzhalter sind über die Klasse `platzhalter` gelb markiert.

| Platzhalter | Datei | Was hinein gehört |
|---|---|---|
| `https://wa.me/49XXXXXXXXXX` (2×) | `index.html` | WhatsApp-Link der Hamburger 040-Nummer (49 und Nummer ohne 0) |
| `https://wa.me/49XXXXXXXXXX` | `beta.html` | dito |
| `[040-NUMMER]` | `beta.html` | Anzeige der 040-Nummer |
| `[QR-CODE DE]` | `beta.html` | QR-Code als SVG zum wa.me-Link (Vorlage: `qr-bild` in polpino.ch/beta.html) |
| `[Straße Hausnummer]`, `[PLZ]` | `impressum.html` | Anschrift der UG |
| `[Vorname Nachname]` | `impressum.html` | Geschäftsführer der UG |
| `[Telefonnummer der UG …]` | `impressum.html` | Telefonnummer der UG mit Mensch (optional), nicht die Polpino-Nummer |
| `[Nummer]` | `impressum.html` | HRB-Nummer beim Amtsgericht Hamburg |
| `[DE…]`, `[Zeile streichen, falls keine vorhanden]` | `impressum.html` | USt-IdNr. oder ganze Zeile streichen |
| `[Anschrift]` | `datenschutz.html` | Anschrift der UG |
| `[30 Tage nach Ende der Testphase, falls du nicht weitermachst]` | `datenschutz.html` | Frist nach der Testphase (entscheidet Dominic) |
| `[GitHub Pages oder Cloudflare Pages, nach Entscheid in 56]` | `datenschutz.html` | gewählter Hoster |

Ändern sich T1 oder T2 in 57, beide Seiten wörtlich nachziehen.
