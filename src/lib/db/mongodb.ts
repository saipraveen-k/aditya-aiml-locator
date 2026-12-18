import { ClientSession, Db, MongoClient } from 'mongodb';
import { EnvSchema } from '@/lib/validation/schemas';

export class DatabaseConfigError extends Error {
  readonly code = 'DB_CONFIG_ERROR';
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConfigError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class DatabaseUnavailableError extends Error {
  readonly code = 'DB_UNAVAILABLE';
  constructor(message: string, public readonly causeError?: unknown) {
    super(message);
    this.name = 'DatabaseUnavailableError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

interface MongoGlobalCache {
  client: MongoClient | null;
  clientPromise: Promise<MongoClient> | null;
  uri: string | null;
  indexesInitializedDb: string | null;
  supportsTransactions: boolean | null;
}

const globalForMongo = globalThis as unknown as {
  __adityaMongoCache?: MongoGlobalCache;
};

const mongoCache: MongoGlobalCache =
  globalForMongo.__adityaMongoCache ??
  (globalForMongo.__adityaMongoCache = {
    client: null,
    clientPromise: null,
    uri: null,
    indexesInitializedDb: null,
    supportsTransactions: null,
  });

export function isDatabaseConfigured(): boolean {
  const uri = (process.env.MONGODB_URI || '').trim();
  return uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://');
}

export function getValidatedDatabaseEnv(): {
  uri: string;
  dbName: string;
} {
  const parsed = EnvSchema.safeParse({
    MONGODB_URI: process.env.MONGODB_URI ?? '',
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME || 'aditya_aiml_institutional',
    INSTITUTIONAL_SESSION_SECRET: process.env.INSTITUTIONAL_SESSION_SECRET,
  });

  if (!parsed.success) {
    const issueMsg = parsed.error.issues.map((i) => i.message).join('; ');
    throw new DatabaseConfigError(
      `MongoDB environment configuration invalid: ${issueMsg}. Copy .env.example to .env.local and set MONGODB_URI.`
    );
  }

  return {
    uri: parsed.data.MONGODB_URI,
    dbName: parsed.data.MONGODB_DB_NAME,
  };
}

export async function getMongoClient(): Promise<MongoClient> {
  const { uri } = getValidatedDatabaseEnv();

  // If URI changed at runtime (e.g. test suite swapping in-memory URI), close stale connection safely
  if (mongoCache.client && mongoCache.uri && mongoCache.uri !== uri) {
    try {
      await mongoCache.client.close();
    } catch {
      // ignore close error on swap
    }
    mongoCache.client = null;
    mongoCache.clientPromise = null;
    mongoCache.indexesInitializedDb = null;
    mongoCache.supportsTransactions = null;
  }

  if (mongoCache.client) {
    return mongoCache.client;
  }

  if (!mongoCache.clientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 15000,
    });

    mongoCache.uri = uri;
    mongoCache.clientPromise = client
      .connect()
      .then((connected) => {
        mongoCache.client = connected;
        return connected;
      })
      .catch((err) => {
        mongoCache.clientPromise = null;
        mongoCache.client = null;
        throw new DatabaseUnavailableError(
          'Unable to connect to MongoDB server. Verify MONGODB_URI, network access, and cluster status.',
          err
        );
      });
  }

  return mongoCache.clientPromise;
}

export async function getDb(): Promise<Db> {
  const { dbName } = getValidatedDatabaseEnv();
  const client = await getMongoClient();
  return client.db(dbName);
}

export async function pingDatabase(): Promise<{
  connected: boolean;
  configured: boolean;
  dbName: string;
  latencyMs: number | null;
  error?: string;
}> {
  const configured = isDatabaseConfigured();
  const dbName = (process.env.MONGODB_DB_NAME || 'aditya_aiml_institutional').trim();

  if (!configured) {
    return {
      connected: false,
      configured: false,
      dbName,
      latencyMs: null,
      error: 'MONGODB_URI is not configured. Running in master-JSON read mode only.',
    };
  }

  const start = Date.now();
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return {
      connected: true,
      configured: true,
      dbName: db.databaseName,
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      connected: false,
      configured: true,
      dbName,
      latencyMs: null,
      error: err instanceof Error ? err.message : 'MongoDB ping failed.',
    };
  }
}

/**
 * Executes `work` inside a MongoDB multi-document ACID transaction when the topology supports
 * transactions (Atlas replica set / sharded cluster). On standalone servers where replica-set
 * transactions are unsupported (error code 20 / IllegalOperation), safely executes using ordered
 * conditional updates without hiding genuine write failures.
 */
export async function withTransactionSupport<T>(
  work: (session: ClientSession | undefined, transactional: boolean) => Promise<T>
): Promise<{ result: T; transactional: boolean }> {
  const client = await getMongoClient();
  const topologyType = (client as unknown as { topology?: { description?: { type?: string } } })
    .topology?.description?.type;

  // Standalone servers (`Single`) do not support multi-document replica-set transactions
  if (mongoCache.supportsTransactions === false || topologyType === 'Single') {
    mongoCache.supportsTransactions = false;
    const result = await work(undefined, false);
    return { result, transactional: false };
  }

  const session = client.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session, true);
    });
    mongoCache.supportsTransactions = true;
    return { result, transactional: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const errObj = err as { code?: number; originalError?: { code?: number } };
    const code = errObj?.code ?? errObj?.originalError?.code;
    const isUnsupportedTx =
      code === 20 ||
      message.includes('Transaction numbers are only allowed on a replica set') ||
      message.includes('does not support retryable writes') ||
      message.includes('sessions are not supported');

    if (isUnsupportedTx) {
      mongoCache.supportsTransactions = false;
      const result = await work(undefined, false);
      return { result, transactional: false };
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

/**
 * Re-runs an insert that derives its own sequential ID when a concurrent writer claimed that ID first.
 */
export async function withDuplicateKeyRetry<T>(work: () => Promise<T>, attempts = 8): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (err) {
      if ((err as { code?: number })?.code !== 11000 || attempt >= attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 25 * attempt));
    }
  }
}

export async function closeMongoConnection(): Promise<void> {
  if (mongoCache.client) {
    await mongoCache.client.close();
  }
  mongoCache.client = null;
  mongoCache.clientPromise = null;
  mongoCache.uri = null;
  mongoCache.indexesInitializedDb = null;
  mongoCache.supportsTransactions = null;
}
