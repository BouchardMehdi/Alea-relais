import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from 'pg';

@Injectable()
export class Database implements OnApplicationShutdown {
    readonly pool = new Pool({ connectionTimeoutMillis: 4000, statement_timeout: 6000 });

    async migrate(directory: string) {
        const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query("SELECT pg_advisory_xact_lock(hashtext('alea-relais-migrations'))");
            await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY)');
            const applied = await client.query<{ filename: string }>('SELECT filename FROM schema_migrations');
            const completed = new Set(applied.rows.map(({ filename }) => filename));
            for (const file of files) {
                if (completed.has(file)) continue;

                await client.query(await readFile(join(directory, file), 'utf8'));
                await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
            }
            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    async onApplicationShutdown() {
        await this.pool.end();
    }
}
