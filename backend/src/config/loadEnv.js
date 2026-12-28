import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const configDirectory = dirname(fileURLToPath(import.meta.url));
const backendDirectory = resolve(configDirectory, '..', '..');

// Load an existing local .env only during development. Production runtimes
// use dashboard-provided variables and must never depend on a local file.
const isProductionRuntime = process.env.NODE_ENV === 'production'
    || Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const localEnvPath = resolve(backendDirectory, '.env');

if (!isProductionRuntime && existsSync(localEnvPath)) {
    dotenv.config({
        path: localEnvPath,
        override: false,
        quiet: true,
    });
}
