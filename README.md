# Juste Prix

Application mobile Expo avec API Node.js + TypeScript + Express.

## Lancer le backend

```sh
npm install
Copy-Item .env.example .env
npm run dev
```

Le backend expose `GET /api/health`, `POST /api/estimate` et les routes d’historique décrites ci-dessous. Toutes les estimations appellent OpenAI; aucune donnée de démonstration n’est renvoyée.

## Lancer l’app Expo

```sh
cd mobile
npm install
Copy-Item .env.example .env
npm run start
```

Configurez `EXPO_PUBLIC_API_URL` dans `mobile/.env` avec l’adresse du backend. Sur un téléphone physique, indiquez l’adresse IP locale de l’ordinateur au lieu de `localhost`.

## Écrans intégrés

Accueil, scan caméra/photo, résultat (avec saisie du prix vendeur), Taxi, Demander un prix, Historique et Profil. Les analyses et l’historique utilisent l’API backend.

Les données inventées de la maquette ne sont pas préchargées dans l’app. L’interface affiche un état vide tant qu’aucune vérification n’a été enregistrée.

## Routes backend

- `GET /api/health`
- `POST /api/estimate` (multipart)
- `GET /api/history`
- `POST /api/history`
- `DELETE /api/history/:id`

La carte des zones touristiques reste à implémenter à partir de données observées; elle n’est pas présente dans le fichier de design fourni.
