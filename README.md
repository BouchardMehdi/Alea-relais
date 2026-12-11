# Aléa Relais

- `front/` contient les pages HTML, CSS et JavaScript servies par Nginx.
- `back/` contient l’API NestJS et sa connexion à PostgreSQL.
- `bdd/` contient le schéma initial, la migration SQL et les données de démonstration.

## Démarrage local

Copier `.env.example` vers `.env`, renseigner `POSTGRES_PASSWORD`, puis lancer les trois services.

```sh
docker compose up -d --build
```

- Front et API via Nginx sur [http://127.0.0.1:8088](http://127.0.0.1:8088/).
- Test direct du back sur [http://127.0.0.1:3008/api/health](http://127.0.0.1:3008/api/health).

Dans **Mes trajets**, essayer `Gare de Rennes` vers `Campus Beaulieu`, ou `République` vers `Sainte-Anne`. Dans **Les covoiturages**, filtrer les trois offres de démo par lieu, date et nombre de places. Les propositions et réservations simulées vivent pendant la session de la page.

L’API est en lecture seule. `GET /api/demo` fournit les données du tableau de bord et du plan B. `GET /api/trajets` et `GET /api/covoiturages` acceptent les filtres `departure`, `destination` et `date`. Pour les trajets, la date choisie accompagne le tracé de démonstration. Pour les covoiturages, elle filtre les offres, tout comme `seats`.

Le back applique les migrations au démarrage une seule fois par volume. Cela fonctionne aussi avec un volume PostgreSQL existant. Voir [le guide de déploiement](deploy.md) pour le VPS.
