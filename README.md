# pairdrop-live-proof

## Charakter

Dieses Repo ist ein schlanker Proof-Fork von
`schlagmichdoch/PairDrop` fuer einen begrenzten Demo-Claim auf
`coolify-01`.

- Upstream-Basis:
  - `31ec776fb304fd7ddf0eeffba41b1631f712887b`
- Projekttyp:
  - `public + stateless + dockerfile + browser-based transfer`
- Beabsichtigter Claim:
  - same-workstation PairDrop-Proof mit zwei isolierten Browser-Kontexten
- Bewusste Nicht-Claims:
  - kein TURN
  - kein Cross-NAT-/Internet-Transfer
  - keine retained Runtime

## Aktueller Zustand

- Das Repo ist lokal proof-tauglich vorbereitet und der bounded Live-Proof ist
  erfolgreich abgeschlossen.
- Die App fuehrt einen sichtbaren Marker `PAIRDROP-LIVE-PROOF OK`.
- `GET /healthz` liefert den aktuellen Proof-Zustand inklusive `wsFallback`.
- `robots.txt`, HTML-`noindex` und `X-Robots-Tag` sind aktiv.
- Der lokale QA-Pfad deckt Root-/Header-/WebSocket-Readiness sowie einen
  agent-only Browser-Smoke fuer Text- und kleinen Filetransfer ab.
- Current steady state: historical proof repo; no live deployment, no retained
  DNS, no retained runtime resources.

## Lokale Entwicklung

```powershell
npm install
npm test
node tools/proof/browser-smoke.mjs
```

Fuer den privaten Host-Gegenbeweis ohne oeffentlichen DNS-Cutover kann
derselbe Smoke mit einer expliziten Browser-Resolver-Regel laufen:

```powershell
$env:PAIRDROP_BASE_URL='http://pairdrop.dental-school.education'
$env:PLAYWRIGHT_HOST_RESOLVER_RULES='MAP pairdrop.dental-school.education 78.46.190.23'
node tools/proof/browser-smoke.mjs
```

Wenn der lokale Chrome-Pfad nicht ueber den normalen Playwright-Channel
gefunden wird, kann ein expliziter Pfad gesetzt werden:

```powershell
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:\Program Files\Google\Chrome\Application\chrome.exe'
node tools/proof/browser-smoke.mjs
```

## Laufzeitverhalten

- Default-Port lokal und im Container: `3000`
- Signaling bleibt im selben Prozess unter `/server`
- `WS_FALLBACK` ist fuer den Proof standardmaessig `false`
- `GET /config` bleibt der Upstream-Konfigpfad
- `GET /healthz` ist der kleine projekt-lokale Readiness-Pfad
- Anti-Indexing:
  - `robots.txt`
  - HTML-`<meta name="robots" ...>`
  - `X-Robots-Tag`

## Proof-Status

- Lokal:
  - repo-lokal automatisiert und gruen
- Privat auf Host:
  - gruen
- Oeffentlicher HTTPS-Proof:
  - gruen
- Cleanup:
  - gruen; kein retained DNS und keine retained Runtime

## Reale Evidence

- Der bounded Zielpfad fuer den finalen Demo-Block ist:
  - `pairdrop.dental-school.education`
- Gruener importierter Commit im Coolify-Deploy-Log:
  - `df19c6208faec252c63f6ba1245d8e04912c4d91`
- Erfolgreicher bounded Proof:
  - privater HTTP-Gegenbeweis mit forced host
  - kurzer Public-Proof auf `https://pairdrop.dental-school.education`
  - agent-only Browser-Proof in zwei isolierten Kontexten
  - Texttransfer gruen
  - kleiner Filetransfer gruen
  - Byte-Readback gruen
  - Same-Ref-Redeploy gruen
- Cleanup danach:
  - `A pairdrop.dental-school.education` wieder entfernt
  - Coolify-App wieder entfernt
  - forced-host/IP danach negativ
- Deploy-Vertrag lebt in `ops/deploy-contract.v1.yaml`.
- Repo-lokaler Closeout:
  - `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/repo/check-project-closeout.ps1`
