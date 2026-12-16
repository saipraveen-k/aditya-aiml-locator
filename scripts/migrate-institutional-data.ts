/**
 * Idempotent Institutional Data Migration Script for MongoDB Atlas / MongoDB Server
 *
 * Usage:
 *   node <compiled>/migrate-institutional-data.js --dry-run
 *   node <compiled>/migrate-institutional-data.js --scope=ALL --batch-size=200
 *
 * Never prints private phone numbers, emails, or student PII into logs.
 */

import fs from 'fs';
import path from 'path';
import { closeMongoConnection, getValidatedDatabaseEnv } from '../src/lib/db/mongodb';
import { runInstitutionalMigration } from '../src/lib/services/institutionalSyncService';

function loadLocalEnvFile(filename: string) {
  const full = path.join(process.cwd(), filename);
  if (!fs.existsSync(full)) return;
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const eqIdx = trimmed.indexOf('=');
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

export async function main() {
  loadLocalEnvFile('.env');
  loadLocalEnvFile('.env.local');

  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const scopeArg = args.find((a) => a.startsWith('--scope='))?.split('=')[1]?.toUpperCase() || 'ALL';
  const validScopes = ['ALL', 'USERS', 'STAFF', 'STUDENTS', 'TIMETABLES'] as const;
  const scope = (validScopes.includes(scopeArg as (typeof validScopes)[number])
    ? scopeArg
    : 'ALL') as (typeof validScopes)[number];
  const batchArg = parseInt(args.find((a) => a.startsWith('--batch-size='))?.split('=')[1] || '200', 10);
  const batchSize = Number.isFinite(batchArg) && batchArg >= 10 && batchArg <= 1000 ? batchArg : 200;

  if (!dryRun) {
    // Fail early with actionable error if MONGODB_URI is missing/invalid before attempting live writes
    const env = getValidatedDatabaseEnv();
    console.log(`[MIGRATION] Connecting to MongoDB database "${env.dbName}" (batchSize=${batchSize}, scope=${scope})...`);
  } else {
    console.log(`[MIGRATION] Running in DRY-RUN mode (scope=${scope}, batchSize=${batchSize})...`);
  }

  const report = await runInstitutionalMigration({
    dryRun,
    scope,
    batchSize,
    actor: {
      userId: 'cli_migration_runner',
      name: 'CLI Institutional Migration',
      role: 'SYSTEM',
    },
  });

  // Output machine-readable summary (zero PII: counts & hashes only)
  console.log('\n=== INSTITUTIONAL MONGODB MIGRATION REPORT ===');
  console.log(JSON.stringify(report, null, 2));

  await closeMongoConnection();
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('[MIGRATION FAILED]:', err instanceof Error ? err.message : err);
    try {
      await closeMongoConnection();
    } catch {
      // ignore
    }
    process.exit(1);
  });
}
