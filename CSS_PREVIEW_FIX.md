# CSS and direct-file preview fix

All public frontend HTML pages now use relative local stylesheet, icon and image paths. The build includes page-bootstrap.js, which starts the existing ES modules over HTTP(S), and shows a clearly labeled offline design preview when opened using file://. No protected dashboard is unlocked in offline preview; the Google sign-in links target the production HTTPS OAuth route. The offline clock works locally; translation and currency rates require the deployed API. The frontend and backend environment files and all backend implementation files remain unchanged.

## Run

From frontend: `npm.cmd run build` then `npx.cmd serve dist --listen 3000`. Open http://localhost:3000/admin.html. You may also double-click frontend/admin.html for the offline design preview. Real authentication needs the deployed frontend and backend.

## Verification

Backend: 37 tests passed (includes new asset path/build regression test). Root: 15 tests passed. Frontend build passed. Chromium offline markup/CSS rendering checks passed for admin, login, registration and user dashboard guest shells at 320, 375, 768 and 1366 px with no horizontal page overflow. The Chromium environment blocks actual file:// and HTTPS navigations; the offline rendering check used inline equivalents of the real assets and exercised the preview branch. Actual direct-file browser navigation and live Google sign-in require verification on the target computer.
