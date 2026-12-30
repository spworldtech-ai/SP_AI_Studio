PRIVATE ARCHIVE - DO NOT SHARE OR COMMIT.
Each of frontend, backend and worker contains .env and .env.sample.
The private .env files preserve available values from the original uploaded project; the sample files contain no database connection string or private credentials.
Original database credentials were present in sample files; rotate the database password before reuse and update both private environments and hosted configuration.
Missing external credentials and existing deployment secrets remain blank. Recover them from their authorized sources; do not replace the existing connection encryption key for an existing database.
Hosted environments were not accessed or changed. See ENV_CONFIGURATION.md.
