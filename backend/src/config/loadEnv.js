import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const configDirectory = dirname(fileURLToPath(import.meta.url));
const backendDirectory = resolve(configDirectory, '..', '..');

// Resolve the backend .env relative to this file, regardless of the shell's cwd.
dotenv.config({ path: resolve(backendDirectory, '.env') });
