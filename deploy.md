# Déployer Aléa Relais sur le VPS

1. Créer chez Hostinger un enregistrement DNS de type A pour le sous-domaine choisi, par exemple `alea.bouchard-mehdi.fr`, vers l’IP actuelle du VPS.
2. Cloner le dépôt sous `/home/projects`, se placer dans le dossier du projet et exécuter `cp .env.example .env`.
3. Dans `.env`, saisir un mot de passe PostgreSQL et choisir un port libre pour chaque service web. Les exemples ci-dessous utilisent 8088 pour le front et 3008 pour l’API.
4. Démarrer les conteneurs et vérifier les services.

```sh
docker compose up -d --build
docker compose ps
docker compose logs --tail=100
docker compose logs --tail=50 star-data routing
curl -I http://127.0.0.1:8088/
curl -fsS http://127.0.0.1:3008/api/health
curl -fsS 'http://127.0.0.1:8088/api/trajets?departure=Gares&destination=Beaulieu%20INSA'
docker compose exec db sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

5. Créer `/etc/nginx/sites-available/alea` avec la configuration suivante. Adapter le sous-domaine et les ports aux valeurs choisies.

```nginx
server {
    listen 80;
    server_name alea.bouchard-mehdi.fr;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    location /api/ {
        proxy_pass http://127.0.0.1:3008;
    }

    location / {
        proxy_pass http://127.0.0.1:8088;
    }
}
```

6. Activer le site, recharger Nginx et demander le certificat avec la redirection vers HTTPS. Remplacer le sous-domaine d’exemple si besoin.

```sh
sudo ln -s /etc/nginx/sites-available/alea /etc/nginx/sites-enabled/alea
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx --redirect -d alea.bouchard-mehdi.fr
curl -fsS https://alea.bouchard-mehdi.fr/api/health
```

## Mettre à jour

Depuis le dossier du projet, lancer `git pull`, puis `docker compose up -d --build` et `docker compose logs --tail=50`.

PostgreSQL conserve ses données dans le volume `postgres_data`. Le schéma initial est chargé lors de la création du volume. Au démarrage, NestJS applique les nouveaux fichiers numérotés de `bdd/migrations/`, y compris sur un volume existant. PostgreSQL est accessible sur le réseau Docker.

## Actualiser les horaires STAR

OpenTripPlanner fonctionne sur le réseau Docker et utilise un cache des fichiers GTFS et OpenStreetMap dans le volume `star_data`. Le premier import télécharge environ 330 Mo de voirie avant de la découper autour de Rennes. Par défaut, la JVM est configurée avec un tas de 2 Go. Réserver aussi de la mémoire pour la JVM hors tas, NestJS et PostgreSQL. `OTP_HEAP` permet d’ajuster le tas dans `.env`.

Les départs estimés se mettent à jour via GTFS-RT. Pour renouveler les horaires théoriques, exécuter chaque jour après 2 h, heure de Rennes, depuis le dossier du projet. Le premier appel attend que le GTFS ait été téléchargé et contrôlé avant de redémarrer le calculateur.

```sh
docker compose run --rm star-data && docker compose restart routing
```

Pour automatiser l’actualisation, ajouter cette ligne à la crontab d’un compte autorisé à utiliser Docker. Adapter le chemin au dossier du clone. Sur un VPS en UTC ou en heure de Paris, 03 h 15 est après la publication quotidienne.

```cron
15 3 * * * cd /home/projects/alea && docker compose run --rm star-data && docker compose restart routing
```

Le calcul des trajets est brièvement indisponible pendant la reconstruction du graphe. Pour actualiser aussi la voirie, lancer `docker compose run --rm star-data --refresh-osm && docker compose restart routing`.
