import {applyBackendEnv} from '../shared/local-env.js';
applyBackendEnv();
await import(process.argv.includes('--check-db')?'../worker/db-check.js':'../worker/server.js');
