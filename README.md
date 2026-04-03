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

- Das Repo ist lokal proof-tauglich vorbereitet.
- Die App fuehrt einen sichtbaren Marker `PAIRDROP-LIVE-PROOF OK`.
- `GET /healthz` liefert den aktuellen Proof-Zustand inklusive `wsFallback`.
- `robots.txt`, HTML-`noindex` und `X-Robots-Tag` sind aktiv.
- Der lokale QA-Pfad deckt Root-/Header-/WebSocket-Readiness sowie einen
  agent-only Browser-Smoke fuer Text- und kleinen Filetransfer ab.
- Current steady state: local proof repo only; no live deployment, no retained
  DNS, no retained runtime resources.

## Lokale Entwicklung

```powershell
npm install
npm test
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
  - vorgesehen und repo-lokal automatisiert
- Privat auf Host:
  - noch offen
- Oeffentlicher HTTPS-Proof:
  - noch offen
- Cleanup:
  - noch offen, da noch keine Host-Runtime erzeugt wurde

## Reale Evidence

- Der bounded Zielpfad fuer den finalen Demo-Block ist:
  - `pairdrop.dental-school.education`
- Deploy-Vertrag lebt in `ops/deploy-contract.v1.yaml`.
- Repo-lokaler Closeout:
  - `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/repo/check-project-closeout.ps1`
