# NEXUS: your personal command center

A dark-first productivity app for Android and iOS, built with Expo and React Native.

[**Download the latest APK**](https://github.com/RaghavOG/android-app/releases/latest)

## Features

- **Command Center:** clock, today's priorities, task timeline and completion stats
- **Tasks:** priorities, categories, tags, subtasks, due dates, search and filters
- **Focus mode:** Pomodoro timer with an animated ring and session history
- **Insights:** weekly charts, streaks and achievements
- **Reminders:** task, timer and morning notifications
- **Attachments:** camera, photos, files and location
- **Cloud (optional):** backup, file upload and server-sent push, using your own server

Your data stays on the phone unless you choose to back it up or upload it.

## Install on Android

1. On your phone, open the [latest release](https://github.com/RaghavOG/android-app/releases/latest).
2. Download the `.apk` file and open it.
3. If Android asks, allow your browser to install unknown apps.

The downloadable APK has no server address, so cloud backup, upload and push are hidden.
To use them, deploy your own server: see [docs/CLOUD.md](docs/CLOUD.md).

## Run from source

Needs Node 22 or newer.

```sh
npm install
npx expo start
```

Press `a` to open it on an Android emulator or scan the QR code with Expo Go.
Push notifications do not work in Expo Go.

## Build an APK

With [EAS Build](https://docs.expo.dev/build/introduction/): `npx eas-cli@latest build -p android --profile preview`. Forks should first change
`expo.android.package`, `expo.extra.eas` in `app.json`.

## Project layout

```
src/app/         screens and API routes (Expo Router)
src/features/    tasks, focus, stats, notifications, attachments, cloud, push
src/components/  shared UI
src/server/      server-only code
src/theme/       design tokens
```

To add a feature, put its logic in `src/features/<name>/`, its screen in `src/app/`,
and reuse the components in `src/components/ui/`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
