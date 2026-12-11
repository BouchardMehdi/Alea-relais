# Aléa Relais

- `front/` contient les pages HTML, CSS et JavaScript servies par Nginx.
- `back/` contient l’API NestJS et sa connexion à PostgreSQL.
- `bdd/` contient le schéma initial, la migration SQL et les données de démonstration.
- `routing/` prépare les données de la STAR et configure le calculateur OpenTripPlanner.

## Démarrage local

Copier `.env.example` vers `.env`, renseigner `POSTGRES_PASSWORD`, puis démarrer les conteneurs.

```sh
docker compose up -d --build
```

- Front et API via Nginx sur [http://127.0.0.1:8088](http://127.0.0.1:8088/).
- Test direct du back sur [http://127.0.0.1:3008/api/health](http://127.0.0.1:3008/api/health).

Au premier démarrage, Docker télécharge les horaires STAR et les données OpenStreetMap, puis construit le graphe des itinéraires. Suivre la progression avec `docker compose logs -f star-data routing`. Le site et les covoiturages sont accessibles pendant cette préparation.

Dans **Mes trajets**, essayer `Gares` vers `Beaulieu INSA`, ou sélectionner deux arrêts proposés par le formulaire. Les horaires théoriques proviennent du GTFS de la STAR et les estimations de départ du flux GTFS-RT lorsqu’elles sont disponibles. Les cartes Leaflet utilisent les tracés d’OpenTripPlanner. L’exemple de l’accueil utilise deux vrais arrêts et présente un plan B si le calculateur propose un autre parcours.

- `GET /api/trajets?departure=Gares&destination=Beaulieu%20INSA` calcule les itinéraires à partir de maintenant. Une `date` future au format `AAAA-MM-JJ` lance la recherche à 6 h, heure de Rennes, dans la période couverte par le GTFS.
- `GET /api/star/arrets` liste les arrêts STAR. `GET /api/star/passages?stop=Gares` donne les prochains passages à un arrêt via les flux publics bus et métro. `GET /api/star/alertes` retourne les alertes actives. `GET /api/star/dashboard` alimente l’accueil.
- `GET /api/covoiturages` utilise les offres de démonstration de PostgreSQL, filtrables par `departure`, `destination`, `date` et `seats`. Les réservations sont simulées dans la page. Les comptes, les favoris et l’historique pourront utiliser PostgreSQL quand ces fonctions seront implémentées.

Le back applique les migrations au démarrage une seule fois par volume. Cela fonctionne aussi avec un volume PostgreSQL existant. Voir [le guide de déploiement](deploy.md) pour le VPS.
