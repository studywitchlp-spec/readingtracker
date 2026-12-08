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

For continued maintenance, authorize the project in the Supabase connector for the Codex session, or sign in to the Supabase CLI on a trusted machine with project access. Keep future database changes in `supabase/migrations` so each change can be reviewed and applied in order. For this project, deploy from the repository root.

```sh
supabase login
supabase link --project-ref yaednlzclfopnocmtilk
supabase db push
```

After deployment, create an account in the app, confirm your email if required, and sign in. Add a book, then sign in on another device and check that the same book appears.
