# Deploying Greenline Ledger to Cloudflare Pages + D1

Greenline Ledger runs immediately in local fallback mode (`localStorage`) during preview and development. To share live data across all 3–5 sellers in production, deploy it on **Cloudflare Pages** with a **Cloudflare D1** SQLite database.

## 1. Install Wrangler and Log In

```bash
npm install
npx wrangler login
```

## 2. Create the D1 Database

```bash
npx wrangler d1 create greenline-ledger-db
```

Copy the `database_id` printed in the terminal and paste it into `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "greenline-ledger-db"
database_id = "YOUR_D1_DATABASE_ID"
```

## 3. Apply the Database Schema

```bash
# Apply locally for testing
npx wrangler d1 execute greenline-ledger-db --local --file=./schema.sql

# Apply to your live production D1 database
npx wrangler d1 execute greenline-ledger-db --remote --file=./schema.sql
```

## 4. Build and Deploy to Cloudflare Pages

```bash
npm run build
npx wrangler pages deploy dist --project-name=greenline-ledger
```

Cloudflare Pages automatically detects the `functions/api/` directory and deploys:
- `GET / POST / PUT / DELETE /api/sellers`
- `GET / POST / PUT / DELETE /api/sales`
- `GET / PUT /api/settings`

## 5. Bind D1 in the Cloudflare Dashboard (if deploying via Git)

If you connect your Git repo directly in Cloudflare Pages:
1. Build command: `npm run build`
2. Build output directory: `dist`
3. Go to **Settings -> Bindings -> Add -> D1 database**
4. Set **Variable name** to `DB` and select `greenline-ledger-db`
5. Redeploy. Once `/api/*` returns JSON, the app automatically switches from local preview mode to live shared D1 storage.
