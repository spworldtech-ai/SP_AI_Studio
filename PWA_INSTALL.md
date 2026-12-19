# Install SP WorldTech AI Studio as a desktop web app

The frontend includes a web app manifest, 192px and 512px icons, a maskable icon, an Install App button on public and portal pages, and a network-only service worker. The application opens in standalone mode when installed. The browser determines whether the address-bar installation icon and native installation prompt are available.

## Local visual check (PowerShell)

```powershell
cd C:\Users\USER\SP_AI_Studio\frontend
npm.cmd run build
npx.cmd serve dist --listen 3000
```

Open http://localhost:3000/ in Chrome or Edge. Click Install App near the top of the page. A native installation prompt will appear if the browser makes one available; otherwise a dialog explains how to use the browser menu. Direct file previews show instructions instead of trying to install. Remove any local test installation before installing the production origin.

## Production

Deploy the canonical `frontend/` project on Vercel using `npm run build` and output directory `dist`. Use the HTTPS origin https://aistudio.spworldtech.com/. The existing separate backend and protected authentication flows are unchanged. No additional environment variables are required. The installed PWA is a web application, not an executable installer. Internet access and the backend remain required for authentication, translation, media generation and account services.

The service worker does not cache private pages, media or API responses. Only public document navigations without a query string receive a generic offline response when the network fails. No sensitive offline data is stored.

## Validation

40 backend tests and 15 root tests passed under Node 22. Both frontend builds passed. Three new tests cover manifest/build assets, mocked native prompt handling, and service-worker request isolation. 28 offline Chromium layout checks passed for seven pages at 320, 375, 768 and 1366 pixels, including the fallback install dialog. Full live browser navigation was blocked by the environment and native installation was not exercised on a real running website. Fresh dependency installation in offline mode was blocked by uncached packages; the existing test suites nevertheless passed. The original four environment files are byte-for-byte unchanged.
