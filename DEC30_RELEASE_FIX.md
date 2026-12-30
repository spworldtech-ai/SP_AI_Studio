# December 30 release correction

- The previous archive already contains the complete private configuration and clean samples. Windows logs show different active configuration files. Install this archive into a clean directory, not over a mixture of earlier versions. Back up the prior project and preserve Git history. Keep any newly rotated secrets in private .env files only.
- Music/drama mock tests now return distinct moving fixtures per scene. Production duplicate rejection is unchanged.
- Secret sample tests now report field names without printing credential values.
- Node 22.16.0 on Linux: 9/9 focused configuration/readiness checks passed; corrected music/drama test passed (one test). Local production configuration checker: zero outstanding fields. This only checks presence, format and matching, not validity. Frontend build checked separately.
- Full backend/worker suites could not be rerun because the npm registry DNS lookup failed. Windows testing, actual model inference, live payments, and publishing are not verified.
- Automation flags remain true. GPU smoke verification and authorization requirements remain active. Rotate previously exposed credentials before deploying; do not commit private environment files or upload this archive publicly.
