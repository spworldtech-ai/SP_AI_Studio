# Private environment merge

The supplied configuration values are retained in backend/.env and worker/.env. Frontend/.env contains only public configuration, including the public payment key. All .env.sample files are credential-free. No credentials have been contacted, validated, rotated or deployed.

- The duplicate VIDEO_GENERATION_MODE assignment was consolidated. VIDEO_AI_PROVIDER was changed from disabled to local to preserve the four-model router. VIDEO_AI_ALLOW_PAID remains false. The supplied 90-second limit is retained. The model router order and default model root remain as before. LOCAL_MODEL_ROOT and LOCAL_VIDEO_PYTHON must be configured after actual installation; the supplied legacy Wan paths are retained without asserting they exist.
- The pasted multiline Meta page token was joined into a single line; verify its validity in the issuing account. META_CONFIG_ID remains blank as supplied.
- Windows font and legacy model paths are retained; a Linux GPU host or Vercel may require different paths. Verify on the target service.
- All automatic generation/publishing switches remain false as supplied. Personal generation remains enabled. Actual GPU inference has not been verified. Existing three-day trial and administrator access code are unchanged.
- Live payment settings are retained, not tested or activated here. Verify credentials, merchant authorization and the exchange-rate fallback before deployment. Use a test environment for testing payments.
- The archive contains sensitive credentials shared in chat. Rotate/revoke exposed API keys, tokens, database password and internal secrets before deployment. Coordinate encryption-key rotation with migration of stored data and session/token rotation across services. Never commit private .env files. Only configure the appropriate environment variables in each hosted service.
