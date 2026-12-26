# Contributing

1. For anything large, open an issue first.
2. Fork, create a branch, and make a focused change.
3. Before opening a pull request, run:

```sh
npx tsc --noEmit
npm run lint
```

Keep logic in `src/features/`, screens in `src/app/`, and use the tokens in `src/theme/`.
Install packages with `npx expo install`. Say in the pull request which device you tested on.
