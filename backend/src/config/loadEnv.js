import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const configDirectory = dirname(fileURLToPath(import.meta.url));
const backendDirectory = resolve(configDirectory, '..', '..');

// Load local environment variables only during development.
if (!process.env.VERCEL) {
    dotenv.config({
        path: resolve(backendDirectory, '.env'),
    });
}