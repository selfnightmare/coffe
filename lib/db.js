import { neon } from '@neondatabase/serverless';
import { ConfigurationError } from './http.js';

let sql;

export function getSql() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
        throw new ConfigurationError('DATABASE_URL is not configured.');
    }

    if (!sql) {
        sql = neon(databaseUrl);
    }

    return sql;
}
