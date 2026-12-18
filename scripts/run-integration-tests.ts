/**
 * Runs every integration suite against a throwaway in-memory MongoDB and a production build.
 * Never touches MONGODB_URI from your environment. Run `npm run build` first.
 */

import { ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:net';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const NEXT_BIN = require.resolve('next/dist/bin/next');

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

// Must stay async: blocking this process would stop it draining mongod's log pipe, which stalls the database
function runScript(args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Failed: ${args.join(' ')}`))));
  });
}

async function withServer(env: NodeJS.ProcessEnv, work: (baseUrl: string) => Promise<void>) {
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const server: ChildProcess = spawn(process.execPath, [NEXT_BIN, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  try {
    for (let attempt = 0; ; attempt++) {
      if (server.exitCode !== null) throw new Error('Next.js server exited before it was ready.');
      const ready = await fetch(`${baseUrl}/api/auth/session`).then((r) => r.ok, () => false);
      if (ready) break;
      if (attempt > 60) throw new Error('Next.js server did not start within 60 seconds.');
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    await work(baseUrl);
  } finally {
    server.kill();
  }
}

async function main() {
  if (!fs.existsSync('.next/BUILD_ID')) throw new Error('No production build found. Run `npm run build` first.');

  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const baseEnv = { ...process.env, INSTITUTIONAL_PASSCODE: '', INSTITUTIONAL_SESSION_SECRET: 'integration-test-only' };
  const dbEnv = { ...baseEnv, MONGODB_URI: mongo.getUri(), MONGODB_DB_NAME: 'aditya_aiml_test' };
  const tsx = require.resolve('tsx/cli');

  try {
    await runScript([tsx, 'scripts/verify-mongodb-integration.ts'], dbEnv);

    await withServer({ ...baseEnv, MONGODB_URI: '' }, (url) =>
      runScript(['scripts/verify-api-and-security.mjs'], { ...baseEnv, TEST_BASE_URL: url })
    );

    await runScript([tsx, 'scripts/migrate-institutional-data.ts', '--scope=ALL'], dbEnv);
    await withServer(dbEnv, async (url) => {
      await runScript([tsx, 'scripts/verify-mongodb-integration.ts', 'api'], { ...dbEnv, TEST_BASE_URL: url });
      const { runAccessControlTests } = await import('./verify-access-control');
      await runAccessControlTests(url, { uri: mongo.getUri(), dbName: 'aditya_aiml_test' });
    });
    console.log('\nALL INTEGRATION SUITES PASSED!');
  } finally {
    await mongo.stop();
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error('\nINTEGRATION SUITE FAILED:', err);
    process.exit(1);
  }
);
