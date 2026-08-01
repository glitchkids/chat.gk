# Développement — chat.gk

Guide technique pour installer, développer, tester et publier chat.gk.

## Prérequis

- Node.js 20+
- pnpm (recommandé pour le développement) ou npm (installation globale)
- Une clé API [OpenRouter](https://openrouter.ai/)

## Installation locale

```bash
git clone <repo-url>
cd open-router-gui
pnpm install
cp .env.example .env
```

Renseignez `OPENROUTER_API_KEY` dans `.env`, puis :

```bash
pnpm dev
```

Ouvrez [http://localhost:5173](http://localhost:5173).

La base SQLite et les fichiers sont stockés dans `./data/` par défaut. Les migrations Drizzle s’appliquent automatiquement au démarrage.

## Installation globale



### Depuis GitHub (recommandé)

```bash
pnpm -g github:glitchkids/chat.gk#path:/dist
chat.gk
```

Le script `prepare` compile automatiquement le serveur si `build/index.js` est absent (cas d’une install depuis le dépôt Git).

### Depuis les sources (développement)

```bash
pnpm install
pnpm build
pnpm link --global
chat.gk
```

Pour éviter la compilation lors d’un `pnpm install` en dev (mode `pnpm dev` uniquement) :

```bash
CHAT_GK_SKIP_PREPARE_BUILD=1 pnpm install
```

La CLI `chat.gk` :

- crée `~/.chat.gk/` si nécessaire
- demande la clé API au premier lancement (TTY)
- écrit `~/.chat.gk/.env` avec des permissions restreintes
- démarre le build Node (`build/index.js`)

> **Windows** : `better-sqlite3` est un module natif. `npm install -g` peut nécessiter [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/).



## Scripts


| Commande                               | Description                                |
| -------------------------------------- | ------------------------------------------ |
| `pnpm dev`                             | Serveur de développement Vite              |
| `pnpm build`                           | Build production (adapter-node)            |
| `pnpm preview`                         | Prévisualisation du build                  |
| `pnpm version:bump patch`              | Incrémente la version dans `package.json`  |
| `pnpm version:bump minor --tag --push` | Release : bump, commit, tag `vX.Y.Z`, push |
| `pnpm check`                           | Vérification TypeScript + Svelte           |
| `pnpm db:push`                         | Appliquer le schéma SQLite (dev)           |
| `pnpm db:generate`                     | Générer une migration Drizzle              |
| `pnpm db:studio`                       | Interface Drizzle Studio                   |




### Versionnement

```bash
# Incrémenter uniquement package.json
pnpm version:bump patch   # 0.1.0 → 0.1.1
pnpm version:bump minor   # 0.1.0 → 0.2.0
pnpm version:bump major   # 0.1.0 → 1.0.0

# Release complète (commit + tag git)
pnpm version:bump patch --tag --push

# Aperçu sans modification
pnpm version:bump patch --dry-run
```



## Publication npm

```bash
pnpm build
npm pack          # test local
npm publish       # publication (compte npm requis)
```

Fichiers publiés : `bin/`, `build/`, `drizzle/` (voir `package.json` → `files`).

## Variables d’environnement


| Variable                    | Description                        | Défaut                               |
| --------------------------- | ---------------------------------- | ------------------------------------ |
| `OPENROUTER_API_KEY`        | Clé API OpenRouter (requise)       | —                                    |
| `DATABASE_URL`              | Chemin SQLite                      | `data/app.db` ou `~/.chat.gk/app.db` |
| `CHAT_GK_DATA`              | Répertoire data racine             | `./data` ou `~/.chat.gk`             |
| `HOST`                      | Interface d’écoute                 | `127.0.0.1`                          |
| `PORT`                      | Port HTTP                          | `5173`                               |
| `ORIGIN`                    | URL publique (referrer OpenRouter) | `http://HOST:PORT`                   |
| `DRIZZLE_MIGRATIONS_FOLDER` | Dossier migrations (CLI)           | `./drizzle`                          |




## Sécurité de la clé API

- La clé **n’est jamais** envoyée au navigateur (serveur uniquement)
- Utilisez une clé OpenRouter **dédiée** à cette application
- Ne commitez jamais `.env` (déjà dans `.gitignore`)
- En install globale, protégez `~/.chat.gk/.env` (`chmod 600`)
- Par défaut le serveur écoute sur `127.0.0.1` uniquement



## Stack technique


| Couche          | Technologie                                     |
| --------------- | ----------------------------------------------- |
| UI              | Svelte 5, SvelteKit 2, Vite                     |
| Chat IA         | Effect + `@effect/ai` + `@effect/ai-openrouter` |
| Médias IA       | `@openrouter/sdk`                               |
| Base de données | Drizzle ORM + better-sqlite3                    |
| Markdown        | marked + isomorphic-dompurify + highlight.js    |
| Déploiement     | `@sveltejs/adapter-node`, CLI `bin/chat.gk.js`  |




## Structure du projet

```
bin/chat.gk.js              # Point d’entrée CLI npm global
scripts/
  prepare.mjs               # sync + build auto (install GitHub)
  version.mjs               # bump semver / release
drizzle/                    # Migrations SQL
src/
  lib/
    server/
      config.ts             # Configuration runtime, chemins data
      chat-stream.ts        # Streaming SSE assistant
      messages.ts           # Historique, suppression, titres
      openrouter.ts         # Client Effect AI OpenRouter
      db/                   # Schéma Drizzle + migrations
    components/             # UI Svelte
    api.ts                  # Client fetch côté navigateur
  routes/
    +page.svelte            # Application principale
    api/                    # Routes REST + SSE
```



## API (aperçu)


| Méthode            | Route                           | Rôle                             |
| ------------------ | ------------------------------- | -------------------------------- |
| `GET`              | `/api/conversations`            | Liste des conversations          |
| `POST`             | `/api/conversations`            | Créer une conversation           |
| `GET/PATCH/DELETE` | `/api/conversations/[id]`       | Détail, mise à jour, suppression |
| `POST`             | `/api/chat`                     | Stream chat (SSE)                |
| `PATCH/DELETE`     | `/api/messages/[id]`            | Éditer / supprimer un message    |
| `POST`             | `/api/messages/[id]/regenerate` | Régénérer une réponse            |
| `GET`              | `/api/models`                   | Liste des modèles OpenRouter     |
| `POST`             | `/api/uploads`                  | Upload de fichier                |
| `POST`             | `/api/images`                   | Génération d’image               |
| `POST`             | `/api/videos`                   | Démarrer une génération vidéo    |
| `GET`              | `/api/videos/[id]`              | Polling statut vidéo             |
| `GET`              | `/api/media/[...path]`          | Servir les médias stockés        |




## Fonctionnalités implémentées (référence)

- Chat SSE multimodal (texte + fichiers streamés)
- Pièces jointes (images, vidéo, audio, PDF)
- Génération image / vidéo async
- Stop stream, régénérer, éditer, supprimer messages
- Réglages par conversation (system prompt, temperature, max tokens)
- Usage tokens / coût (si renvoyé par OpenRouter)
- Export Markdown côté client
- Thème clair / sombre

