# Random String Generator

A client-side React app for creating random passwords and strings.

## Features

- Uses the browser Web Crypto API with rejection sampling to avoid modulo bias.
- Configure character types, custom characters, length, quantity, and similar-character exclusion.
- Estimate password strength from the selected pool and length. This is an estimate, not a security guarantee.
- Copy, reveal, favorite, review during the current tab session, and download the current batch as TXT.
- Save reusable generation presets and switch between light and dark themes.
- Keyboard shortcuts: `G` generate, `C` copy the first result, `D` download the current batch, and `V` toggle visibility.

## Privacy and security

Password generation happens in the browser. Generated passwords are not sent to a server. History and favorites exist only in page memory and are cleared when the page is reloaded or closed; they are not stored in browser storage. On startup, the app removes history and favorite password data saved by older versions. Theme and custom preset settings are stored in local storage. A TXT download contains only the currently displayed generated batch.

Use the app in a modern browser. Web Crypto requires a secure context (HTTPS, or localhost for development). If secure randomness is unavailable or fails, generation stops with an error instead of falling back to `Math.random()`.

## Development

```sh
npm install
npm run dev
```

Create a production build with `npm run build`; run lint with `npm run lint`.
