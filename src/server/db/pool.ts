import 'server-only';
import { createDatabaseConnector } from '@aws-amplifygen3/db-js';
import pg from 'pg';
import { log } from '@/server/log.ts';

/*
 * The connection pool for the Amplify backend's Postgres. @aws-amplifygen3/db-js finds the database
 * from the environment Amplify sets: on a deployment, the branch (AMPLIFY_BACKEND_BRANCH_ARN and the
 * AMPLIFY_DATABASE_* relay), signing in with a short-lived token minted from the app's AWS role; under
 * `aws amplifygen3 local run`, the local stack (AMPLIFY_BACKEND_URL). There is no connection string or
 * password to configure.
 *
 * It connects as the tables' owner, which row level security doesn't filter: keep it in server code.
 */

let pool: Promise<pg.Pool> | undefined;

/** The pool, created on first use, so building the app (which loads this module) needs no database. */
export function getPool(): Promise<pg.Pool> {
  pool ??= createDatabaseConnector()
    .pgConfig()
    .then((config) => {
      const created = new pg.Pool(config);
      // An idle connection the relay closes emits here; without a listener it would crash the process.
      created.on('error', (error) => log('warn', 'database connection error', { error: error.message }));
      return created;
    })
    .catch((error: unknown) => {
      // Don't cache a failure (no backend variables yet, a paused backend): the next request tries again.
      pool = undefined;
      throw error;
    });
  return pool;
}
