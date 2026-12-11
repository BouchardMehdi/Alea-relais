# Déployer Aléa Relais sur le VPS

1. Créer chez Hostinger un enregistrement DNS de type A pour le sous-domaine choisi, par exemple `alea.bouchard-mehdi.fr`, vers l’IP actuelle du VPS.
2. Cloner le dépôt sous `/home/projects`, se placer dans le dossier du projet et exécuter `cp .env.example .env`.
3. Dans `.env`, saisir un mot de passe PostgreSQL et choisir un port libre pour chaque service web. Les exemples ci-dessous utilisent 8088 pour le front et 3008 pour l’API.
4. Démarrer les conteneurs et vérifier les services.

```sh
docker compose up -d --build
docker compose ps
docker compose logs --tail=100
curl -I http://127.0.0.1:8088/
curl -fsS http://127.0.0.1:3008/api/health
curl -fsS http://127.0.0.1:8088/api/demo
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
