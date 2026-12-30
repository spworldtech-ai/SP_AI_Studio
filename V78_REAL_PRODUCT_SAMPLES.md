# SP WorldTech AI Studio 7.8.0 — product sample and rendering update

Based on the complete fixed 7.7.0 project. All three services, existing payment rules, local environment files, authentication, publishing approval and revenue integrations retained. No deployment, GitHub push, or live API request was performed.

## Product samples
- All 38 old MP4 demo files replaced and checked with ffprobe. Three separate clips for each of 11 products plus five public category clips. All include an audio and video stream. All have a distinct SHA256 and a poster extracted from the video itself.
- Video samples use the real local service renderer with original, programmatically drawn illustration assets and actual local narration/audio. Long-form samples are 96-second videos. Music examples use original synthesized instrumental loops, not generated songs. Photo and drama examples use illustrations as source photos, not real actors. Voice examples use the existing speech engine and an audio-waveform video wrapper.
- Text/script previews show authored example text and synthesized speech; they are explicitly labeled as authored examples, not actual Gemini responses. Image previews show the local collage function; not live AI image generation. No real person acting, lip-sync or photorealistic text-to-video engine is implemented. The illustrative local engine is not equivalent to a cinematic generative model.
- The reproducible sample builder and original art are in scripts/demo-source. The builder requires Linux fonts, FFmpeg, eSpeak and Node 22; Python/Pillow is only needed to regenerate the included original JPEG art.
- The homepage hero now has a playable local output, not a pretend video thumbnail. Both dashboards use sample-specific titles, source disclosures, and posters. The public build allowlist includes the new posters.

## AI integration
- Explicit Gemini script requests no longer silently use local templates when VIDEO_GENERATION_MODE=independent. They use the configured provider or return a clear error. Ordinary local generation stays independent. Unknown local topics do not receive fabricated matching artwork; known topics can use the curated illustration library. Existing user photo identity is preserved by fit/pad instead of re-generating bodies or faces.
- Existing GEMINI_API_KEY, GEMINI_MODEL and GEMINI_IMAGE_MODEL settings are respected. Google recommends gemini-3.5-flash-lite as a replacement for deprecated gemini-2.5-flash. Google lists free-tier text access for eligible projects; verify quotas, terms and billing before enabling calls. Image and video models may require billing. A model listing is not proof of free quota or successful generation. No automatic upgrade to a paid provider. See https://aistudio.google.com/docs/deprecations and https://aistudio.google.com/docs/pricing.
- Actual .env files are unchanged from 7.7.0 (private fields empty); populate privately using newly rotated secrets. The .env.sample adds model guidance. Never commit .env or share keys. No Vercel settings were accessed.

## Validation
99 backend and 35 standalone worker tests passed under Node 22.16.0. Frontend production build passed. New provider test uses mocked HTTP responses including quota error; no external provider claims are verified. npm offline install was not possible because registry dependencies were not cached; the automated suites ran successfully without the install (MongoDB integration tests use mocks). Live MongoDB, payment, OAuth, rendering hosting, provider quota and production publishing are not validated here.
