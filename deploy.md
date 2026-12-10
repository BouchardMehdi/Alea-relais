# Déployer Aléa Relais sur le VPS

1. Créer chez Hostinger un enregistrement DNS de type A pour le sous-domaine choisi, par exemple `alea.bouchard-mehdi.fr`, vers l’IP actuelle du VPS.
2. Cloner le dépôt sous `/home/projects`, se placer dans le dossier du projet et exécuter `cp .env.example .env`.
3. Dans `.env`, saisir un mot de passe PostgreSQL et choisir un port libre pour le front. Les exemples ci-dessous utilisent le port 8088.
4. Démarrer les conteneurs et vérifier les services.

```sh
docker compose up -d --build
docker compose ps
docker compose logs --tail=100
curl -I http://127.0.0.1:8088/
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
curl -fsS https://alea.bouchard-mehdi.fr/
```

## Mettre à jour

Depuis le dossier du projet, lancer `git pull`, puis `docker compose up -d --build` et `docker compose logs --tail=50`.

PostgreSQL stocke ses données dans le volume `postgres_data`. Le schéma est chargé uniquement à la création du volume. Les modifications ultérieures du schéma devront être appliquées via une migration SQL.
