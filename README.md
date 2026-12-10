# Aléa Relais

- `front/` contient la landing page et la page Trajets en HTML, CSS et JavaScript, servies par Nginx.
- `back/` est réservé au futur back-end.
- `bdd/` contient le schéma PostgreSQL et les trajets fictifs de démonstration.

## Démarrage local

Copier `.env.example` vers `.env` et définir `POSTGRES_PASSWORD`, puis lancer Docker.

```sh
docker compose up -d --build
```

Ouvrir [la landing page](http://127.0.0.1:8088/). Le port du front peut être changé dans `.env`. Docker Compose démarre le front et PostgreSQL.

Voir [le guide de déploiement](deploy.md) pour le VPS.
