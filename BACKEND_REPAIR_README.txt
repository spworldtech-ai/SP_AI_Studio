Extract directly into the existing SP_AI_Studio project root, replacing the five included files. No private .env files or Git history are included or changed.
Restores the missing backend bridge media and database modules from the worker implementation; refreshes clean sample templates.
All four automation flags remain true in the backend and worker templates.
Tested full backend suite: 113 passed, 0 failed on Node.js v22.16.0 (Linux, private .env files excluded). Earlier targeted environment tests also passed with the archived private files present. Actual GPU inference, live API credentials, payments and publishing not tested.
After extracting, run npm.cmd --prefix backend test from the Windows project root using Node.js 22.x.
Rotate exposed credentials, especially Azure Translator, before deployment. Never commit .env files.
