import { copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve } from 'node:path';

export async function initEnv(dir = process.cwd()) {
  try {
    await copyFile(resolve(dir, '.env.sample'), resolve(dir, '.env'), constants.COPYFILE_EXCL);
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  try {
    const root = resolve(import.meta.dirname, '..');
    for (const name of ['frontend', 'backend', 'worker']) {
      console.log(name + ': ' + (await initEnv(resolve(root, name)) ? 'Created .env from .env.sample.' : 'Existing .env preserved unchanged.'));
    }
  } catch {
    console.error('Environment initialization failed. Check .env.sample and directory permissions.');
    process.exitCode = 1;
  }
}
