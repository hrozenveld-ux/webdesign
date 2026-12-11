# Git — commit & push (centraal punt)

## Repo

- Root: `/var/www/html/WebDesign` (git root)
- Remote: `https://origin.cursor.com/hendrik-rozenveld/webdesign.git`
- Huidige branch: `cursor/podium-rij-sjabloon-guard-e6ff`
- Credentials: globale git-config `credential.https://origin.cursor.com.helper = !/home/run/.local/bin/origin credential-helper` (JWT, automatisch)

## Commit

```bash
cd /var/www/html/WebDesign
git add -A
git commit -m "type(scope): korte titel

- bullet met wat er wijzigt

Co-authored-by: hrozenveld-ux <hrozenveld-ux@users.noreply.github.com>"
```

- Cursor voegt automatisch `Co-authored-by` toe via de commit-msg hook (hooksPath in `.git/config`).
- `.gitignore` excludes: `node_modules/`, `dist/`, `*.log`.

## Push

```bash
git push origin cursor/podium-rij-sjabloon-guard-e6ff
```

- Branch pushen naar `origin` (cursor.com). Geen force-push nodig bij fast-forward.

## Waarom het in andere mappen niet lukt

| Map | Probleem | Oplossing |
|---|---|---|
| `camporosas.nl`, `faraelassalon.nl`, `musicboys`, `shopmodule` | geen `.git` | `git init` + remote toevoegen, of als werkkopie laten |
| `e-kassa.local/index.html` | `.git` is van `www-data`, niet in `safe.directory` → "dubious ownership" | `git config --global --add safe.directory <pad>` (zie onder) |
| elders zonder credential | remote host heeft geen credential helper | globale config: `credential.https://<host>.helper = !<helper> credential-helper` |

## Safe.directory (reeds ingesteld)

```bash
git config --global --add safe.directory /var/www/html/e-kassa.local
git config --global --add safe.directory /var/www/html/e-kassa.local/index.html
```

Controle: `git config --global --get-all safe.directory`

## Verificatie na push

```bash
git status -sb          # geen "ahead" meer = synchroon
git log origin/<branch>..HEAD --oneline   # leeg = alles gepusht
```
