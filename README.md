# Reading Tracker

Reading Tracker is an Expo app for iOS, Android, and desktop browsers. Add books, track progress, rate finished books, and write notes. Guest libraries are saved on the current device. Sign in to use a separate Supabase-backed library across devices.

## Run the app

Install Node.js 20.19 or later and run these commands in the repository.

```sh
npm ci
npm run web
```

For a phone, run `npm start` and open the project in a compatible Expo Go client, or use an Expo development build. Run `npm run typecheck` for TypeScript validation and `npm run build` to export the desktop web app to `dist/`.

## Connect the app to Supabase

In the Supabase project, open **Connect** and copy the project URL and publishable key. Copy `.env.example` to `.env.local`, set both values, then restart Expo. These values identify the project for the app. Keep project admin credentials and service role keys out of Expo, source control, and chat.

## Deploy database changes

Commit database changes as SQL migrations in `supabase/migrations` and open a pull request. When the changes land on `main`, the **Deploy Supabase migrations** workflow applies pending migrations to project `yaednlzclfopnocmtilk`. You can also rerun deployment from **Actions** by selecting the workflow and running it on `main`.

Before the first deployment, add these repository secrets in GitHub under **Settings → Secrets and variables → Actions**.

- `SUPABASE_ACCESS_TOKEN` holds a Supabase personal access token for an account with access to the project.
- `SUPABASE_DB_PASSWORD` holds that project's database password.

After deployment, create an account in the app, confirm your email if required, and sign in. Add a book, then sign in on another device and check that the same book appears.
