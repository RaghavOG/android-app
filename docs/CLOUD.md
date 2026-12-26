# Cloud, API and push setup

## What lives where

| Path | What it is |
| --- | --- |
| `src/app/api/*+api.ts` | Server endpoints (Expo Router API routes) |
| `src/server/` | Server-only code: storage, auth, push sending |
| `src/lib/api.ts` | How the app calls the server |

| Endpoint | Does |
| --- | --- |
| `GET /api/health` | Says whether a database is connected |
| `PUT` / `GET /api/backup` | Save or load your data |
| `POST` / `GET` / `DELETE /api/files` | Upload, download or delete an attachment (max 4 MB) |
| `POST /api/push/register` | Remember a phone's push token |
| `POST /api/push/send` | Send a push notification |

Your backup code is the password for your data. Anyone who has it can read it.
There is no rate limiting, so treat this as a personal server, not a public product.

## 1. Local development

Run the app as usual. The API runs inside the dev server and keeps data in memory,
so it is lost when the server stops. No account is needed.

To keep the data, create a free Redis database at upstash.com and copy `.env.example`
to `.env.local` (not `.env`, which git would commit).

## 2. Deploy the server

```sh
npx eas-cli@latest env:create --environment production   # once per variable
npx expo export --platform web --no-ssg
npx eas-cli@latest deploy --prod --environment production
```

Variables: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `PUSH_ADMIN_SECRET`.
Open `https://<your-app>.expo.app/api/health`. It should report `"storage":"database"`.

## 3. Point the APK at the server

In `eas.json`, add the address to the `preview` profile, then build:

```json
"preview": {
  "distribution": "internal",
  "env": { "EXPO_PUBLIC_API_URL": "https://<your-app>.expo.app" }
}
```

Without it, the APK hides cloud backup, upload and push.

## 4. Push notifications (Android)

Needs an APK on a real phone. It does not work in Expo Go or on the emulator.

1. The package name is `expo.android.package` in `app.json`. Forks should change it.
2. At console.firebase.google.com, create a project and add an Android app with that package name.
3. Download `google-services.json` into the project folder and set
   `expo.android.googleServicesFile` to `"./google-services.json"`.
4. In Firebase, Project settings > Service accounts, generate a new private key.
   Upload it with `npx eas-cli@latest credentials` (Android > FCM V1). **Never commit this key.**
5. Build the APK, then tap **Profile > Send me a test push**.

Guide: https://docs.expo.dev/push-notifications/push-notifications-setup/

## 5. Trigger a notification from the server

```sh
curl -X POST https://<your-app>.expo.app/api/push/send \
  -H "x-admin-secret: $PUSH_ADMIN_SECRET" \
  -d '{"title":"Stand up","body":"Time to stretch","url":"/focus"}'
```

This reaches every registered phone. To send on a schedule, run the same command from
a cron job, such as a scheduled GitHub Actions workflow with the secret stored in GitHub.
