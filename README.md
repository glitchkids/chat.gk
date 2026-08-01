# chat.gk

Interface de chat locale pour [OpenRouter](https://openrouter.ai/). Discutez avec des centaines de modèles, envoyez des fichiers, générez des images ou des vidéos — le tout depuis votre machine.

## Les problèmes

- Les clients open-source courants (OpenWebUI, LibreChat…) exigent trop de configuration pour un usage OpenRouter simple
- Peu d’interfaces locales permettent d’envoyer des pièces jointes multimodales via OpenRouter
- La génération vidéo est rarement intégrée au même fil que le chat et les pièces jointes

## Ce que fait chat.gk

chat.gk répond à ce besoin avec une application qui tourne sur votre ordinateur :

- **Chat en streaming** avec historique sauvegardé sur disque
- **Choix libre du modèle** (chat, image ou vidéo selon les capacités du modèle)
- **Pièces jointes** : images, vidéos, audio, PDF pour l’analyse multimodale
- **Génération d’images** et **génération de vidéos** (suivi de progression)
- **Conversations** organisées dans une barre latérale, avec recherche et renommage
- **Réglages par conversation** : instructions système, température, limite de tokens
- **Actions sur les messages** : copier, télécharger, régénérer, modifier, supprimer
- **Export Markdown** d’une conversation
- **Thème clair ou sombre**

Vos conversations, uploads et médias générés restent chez vous. La clé API OpenRouter ne quitte jamais le serveur local.

## Démarrage rapide



### Option 1 — Installation globale (recommandée)

Prérequis : [pnpm](https://pnpm.io/).

```bash
pnpm -g github:glitchkids/chat.gk#path:/dist
chat.gk
```

La première installation compile le serveur automatiquement (quelques minutes). Sur Windows, `better-sqlite3` peut nécessiter [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/).

Au premier lancement, l’application demande votre clé API OpenRouter et la enregistre dans `~/.chat.gk/.env`. Ouvrez ensuite [http://127.0.0.1:5173](http://127.0.0.1:5173).

### Option 2 — Depuis les sources

Voir [DEVELOPMENT.md](./DEVELOPMENT.md) pour cloner le dépôt, installer les dépendances et lancer en mode développement.

### Clé API

Créez une clé sur [openrouter.ai](https://openrouter.ai/). Utilisez une clé **dédiée** à cette application.

Configuration manuelle (install globale) :

```bash
mkdir -p ~/.chat.gk
echo "OPENROUTER_API_KEY=sk-or-v1-..." > ~/.chat.gk/.env
chmod 600 ~/.chat.gk/.env
chat.gk
```



## Utilisation



### Conversations

- **Nouvelle conversation** : bouton dans la barre latérale
- **Changer de conversation** : clic sur une entrée de la liste
- **Renommer** : double-clic sur le titre dans la sidebar
- **Rechercher** : champ de recherche au-dessus de la liste
- **Supprimer** : icône × (confirmation demandée)

Le titre se génère automatiquement à partir de votre premier message si vous ne l’avez pas renommé.

### Envoyer un message

1. Choisissez un modèle dans le sélecteur en haut (recherche et rafraîchissement de la liste disponibles).
2. Rédigez votre message dans la zone en bas.
3. **Entrée** pour envoyer, **Maj + Entrée** pour un saut de ligne.
4. Pendant une réponse en cours, cliquez **Arrêter** pour interrompre le stream (le texte déjà reçu est conservé).



### Pièces jointes

Joignez des fichiers via le bouton d’upload du composeur (selon les modalités acceptées par le modèle). Formats pris en charge : images, vidéos, audio, PDF.

### Modèles image et vidéo

Quand vous sélectionnez un modèle qui **génère** des images ou des vidéos (et non du texte), le composeur s’adapte :

- **Image** : décrivez l’image à produire
- **Vidéo** : décrivez la scène ; choisissez format (16:9, 9:16, 1:1), durée et résolution avant l’envoi

La génération vidéo peut prendre quelques minutes ; un indicateur de progression s’affiche.

### Actions sur les messages

Survolez un message pour afficher les actions :


| Action      | Disponible sur                                     |
| ----------- | -------------------------------------------------- |
| Copier      | Messages avec du texte                             |
| Télécharger | Images et vidéos                                   |
| Régénérer   | Réponses de l’assistant (chat)                     |
| Modifier    | Vos messages (relance la suite de la conversation) |
| Supprimer   | Tout message (supprime aussi la suite)             |




### Réglages

Ouvrez **Réglages** depuis l’en-tête de la conversation :

- **Instructions système** : comportement de l’assistant pour cette conversation uniquement
- **Température** et **max tokens** : paramètres de génération
- **Thème** : clair ou sombre (mémorisé dans le navigateur)



### Export

**Exporter** télécharge la conversation au format Markdown (`.md`), prête à archiver ou partager.

## Où sont stockées vos données


| Mode                        | Emplacement              |
| --------------------------- | ------------------------ |
| Install globale (`chat.gk`) | `~/.chat.gk/`            |
| Développement local         | `./data/` dans le projet |


Contenu : base SQLite (historique), dossiers `uploads/` et `generated/` pour les fichiers.

## Sécurité et confidentialité

- Le serveur écoute par défaut sur **127.0.0.1** uniquement (accès local)
- La clé API reste côté serveur, jamais exposée au navigateur
- Protégez `~/.chat.gk/.env` (droits restreints sur Unix : `chmod 600`)



## Développement

Instructions pour contribuer, configurer l’environnement de dev, publier sur npm et la liste complète des variables d’environnement : **[DEVELOPMENT.md](./DEVELOPMENT.md)**.

## Licence

MIT