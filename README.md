# pairdrop-live-proof

## Kurzstatus

| Feld | Stand |
|---|---|
| Contract-Klasse | `lifecycle.mode: live`, historischer begrenzter PairDrop-Browsertransfer-Proof |
| Aktuelle Runtime | keine retained Runtime |
| Aktuelles DNS | kein retained DNS fuer `pairdrop.dental-school.education` |
| Retained Ressourcen | keine Host-Ressourcen, keine Runtime-Secrets |
| Branch-/Source-Ref | Remote-`HEAD` und Deploy-Contract zeigen auf `proof/pairdrop-live-proof-private-20260403-r1`; der urspruengliche Runtime-Commit war `8bd30685c19545656f54fccb3967e8aa4035c806`, spaetere Commits sind Doku-/Repo-Hygiene |
| Evidence-Locator | Host-Repo `docs/provisioning-log/2026-04.md`, Eintrag `2026-04-03: pairdrop-live-proof`, plus `docs/projects/index.md` |

## Charakter

Dieses Repo ist ein schlanker Proof-Fork von `schlagmichdoch/PairDrop` fuer
einen begrenzten Demo-Claim auf `coolify-01`.

- Upstream-Basis:
  - `31ec776fb304fd7ddf0eeffba41b1631f712887b`
- Projekttyp:
  - `public + stateless + dockerfile + browser-based transfer`
- Bewiesener Claim:
  - same-workstation PairDrop-Proof mit zwei isolierten Browser-Kontexten
- Bewusste Nicht-Claims:
  - kein TURN
  - kein Cross-NAT-/Internet-Transfer
  - keine retained Runtime

Upstream-Dateien wie `docker-compose.yml`, `docker-compose-coturn.yml`,
`turnserver_example.conf` und `docs/host-your-own.md` bleiben als importierte
PairDrop-Referenz im Fork. Sie sind **nicht** der kanonische Coolify-Proofpfad
fuer diesen Repo-Claim; kanonisch sind `Dockerfile`, `ops/deploy-contract.v1.yaml`
und die Host-Evidence.

## Aktueller Zustand

Klarstellung: `lifecycle.mode: live` beschreibt hier die Proof-/Deploy-Contract-Klasse. Ob aus diesem Repo aktuell ein Dienst, DNS oder Host-Ressourcen retained sind, steht in den folgenden Bulletpoints und in den `notes` des Deploy-Contracts.

- historischer Proof: erfolgreich
- privater Host-Proof: erfolgreich
- kurzer oeffentlicher HTTPS-Proof: erfolgreich
- Cleanup: abgeschlossen
- Current steady state: historical proof only; no live deployment, no retained
  DNS, no retained runtime resources.

| Branch | Rolle |
|---|---|
| `proof/pairdrop-live-proof-private-20260403-r1` | Remote-`HEAD`, Deploy-Contract-Ref und historische Proof-Oberflaeche |
| `main` | aelterer Upstream-/Proof-Snapshot; nicht die aktuelle Default-Oberflaeche |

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
  - erfolgreich und repo-lokal automatisiert
- Privat auf Host:
  - erfolgreich
- Oeffentlicher HTTPS-Proof:
  - erfolgreich fuer `pairdrop.dental-school.education`
- Cleanup:
  - abgeschlossen; keine retained Host-Runtime

## Reale Evidence

- bounded historischer Demo-FQDN:
  - `pairdrop.dental-school.education`
- Host-Chronologie:
  - `docs/provisioning-log/2026-04.md`
- Deploy-Vertrag:
  - `ops/deploy-contract.v1.yaml`
- Repo-lokaler Closeout:
  - `pwsh -NoProfile -ExecutionPolicy Bypass -File tools/repo/check-project-closeout.ps1`
