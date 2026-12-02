# 💶 Mes Dépenses

Application web pour suivre ses dépenses **en quelques clics**. Multi-utilisateurs
(chaque compte ne voit que ses propres données), responsive, installable sur
téléphone (PWA), et prête à être **auto-hébergée** avec Docker.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** + composants maison + **lucide-react** (icônes)
- **PostgreSQL** + **Prisma 6** (ORM)
- **Auth.js (NextAuth v5)** — comptes email / mot de passe, sessions JWT
- **Recharts** — graphiques
- **Docker / Docker Compose** — déploiement

## Fonctionnalités

- Saisie éclair d'une dépense : montant + catégorie en un tap, note et date optionnelles
- Tableau de bord : total du mois, nombre de dépenses, moyenne, donut par catégorie
- Liste des dépenses avec filtre par catégorie + suppression
- Catégories personnalisables (nom, couleur) — 8 catégories créées par défaut
- Thème clair / sombre automatique
- Installable comme une app sur mobile (PWA)

---

## 🚀 Déploiement sur ton serveur (Docker)

Prérequis : **Docker** et **Docker Compose** installés sur le serveur.

1. Récupère le projet sur le serveur (git clone ou copie des fichiers).
2. Crée un fichier `.env` à la racine (à côté de `docker-compose.yml`) :

   ```env
   # Secret de session — génère-le avec la commande ci-dessous
   AUTH_SECRET="colle-ici-un-secret-genere"
   # URL publique de l'app (ton domaine en production)
   AUTH_URL="https://depenses.mondomaine.com"
   # (optionnel) mot de passe PostgreSQL
   DB_PASSWORD="un-mot-de-passe-solide"
   ```

   Pour générer un `AUTH_SECRET` :

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

3. Lance tout :

   ```bash
   docker compose up -d --build
   ```

   Au démarrage, le conteneur crée automatiquement les tables puis lance l'app.

4. Ouvre **http://IP_DU_SERVEUR:3000** (ou ton domaine derrière un reverse proxy).

Pour mettre à jour après une modif : `docker compose up -d --build`.
Pour voir les logs : `docker compose logs -f app`.

> Derrière un reverse proxy (Nginx, Caddy, Traefik), fais pointer ton domaine
> vers le port `3000` et gère le HTTPS au niveau du proxy. `AUTH_TRUST_HOST`
> est déjà activé pour ce cas.

---

## 🔔 Notifications push (alertes de budget)

L'app envoie une notification push (même app fermée) quand un budget atteint
80 % puis 100 %. Trois conditions pour que ça fonctionne **en production** :

1. **Clés VAPID** dans le `.env` du serveur. Génère une paire :

   ```bash
   npx web-push generate-vapid-keys
   ```

   Puis renseigne :

   ```env
   VAPID_PUBLIC_KEY="BxxxxLaCléPublique..."
   VAPID_PRIVATE_KEY="xxxxLaCléPrivée..."      # secret : jamais commité
   VAPID_SUBJECT="mailto:admin@mondomaine.com"
   ```

   Sans ces clés, l'écran Profil affiche « Non configuré côté serveur ».

2. **`CRON_SECRET`** dans le `.env`. Le service `cron` des fichiers
   `docker-compose.prod.yml` / `docker-compose.proxy.yml` appelle alors
   automatiquement `/api/cron/budget-alerts` toutes les 30 min pour évaluer les
   budgets et envoyer les alertes dues.

   ```env
   CRON_SECRET="un-secret-aléatoire"
   ```

3. **HTTPS** obligatoire (service worker). Une IP locale en HTTP ne marche pas.

> **Sur iPhone/iPad** : iOS n'autorise le push que si l'app est **installée sur
> l'écran d'accueil** (Safari → Partager → « Sur l'écran d'accueil ») et ouverte
> depuis cette icône, avec **iOS 16.4+**. Dans un onglet Safari classique, le
> push est indisponible. Sur Android (Chrome), ça marche directement.
>
> Les alertes de budget (80 % / 100 %) sont réservées au plan **Premium**.

---

## 🛠️ Développement en local

Prérequis : **Node.js 22+** et une base **PostgreSQL** accessible.

```bash
# 1. Dépendances
npm install

# 2. Configure la base : copie .env.example en .env et adapte DATABASE_URL
cp .env.example .env

# 3. (option simple) Lance juste Postgres via Docker :
docker compose up -d db

# 4. Crée les tables
npm run db:push

# 5. Démarre le serveur de dev
npm run dev
```

L'app tourne sur http://localhost:3000.

### Scripts utiles

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run db:push` | Synchronise le schéma Prisma avec la base |
| `npm run db:studio` | Interface visuelle de la base (Prisma Studio) |

---

## Structure

```
prisma/schema.prisma     Modèle de données (User, Category, Expense)
src/auth.ts              Configuration Auth.js
src/lib/actions/         Server actions (auth, dépenses, catégories)
src/components/          Composants UI (saisie, graphiques, navigation…)
src/app/                 Pages (dashboard, login, register, depenses, categories)
Dockerfile               Image de production
docker-compose.yml       App + PostgreSQL
```

## ⚠️ Note sur les migrations

Au démarrage, le conteneur exécute `prisma db push` pour aligner la base sur le
schéma. C'est idéal pour un usage simple. Si tu modifies le schéma de façon
destructive (suppression de colonne…), fais-le avec précaution : `db push` peut
supprimer des données. Pour un historique de migrations formel, on pourra passer
à `prisma migrate` plus tard.
