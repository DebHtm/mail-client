export interface AppEnvironment {
  PORT: number;
  CORS_ORIGIN: string;
  NODE_ENV: 'development' | 'test' | 'production';
  DATABASE_URL?: string;
}

export function validateEnvironment(
  values: Record<string, unknown>,
): AppEnvironment {
  const rawPort = values.PORT ?? 3001;
  const port = Number(rawPort);
  if (
    (typeof rawPort !== 'number' && typeof rawPort !== 'string') ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const nodeEnv = values.NODE_ENV ?? 'development';
  if (
    nodeEnv !== 'development' &&
    nodeEnv !== 'test' &&
    nodeEnv !== 'production'
  ) {
    throw new Error('NODE_ENV must be development, test or production');
  }

  const rawOrigin =
    values.CORS_ORIGIN ?? values.RENDER_EXTERNAL_URL ?? 'http://localhost:4200';
  if (typeof rawOrigin !== 'string') {
    throw new Error('CORS_ORIGIN must be an HTTP or HTTPS origin');
  }
  let origin: URL;
  try {
    origin = new URL(rawOrigin);
  } catch {
    throw new Error('CORS_ORIGIN must be an HTTP or HTTPS origin');
  }
  if (
    !['http:', 'https:'].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  ) {
    throw new Error(
      'CORS_ORIGIN must contain only protocol, hostname and port',
    );
  }

  return {
    PORT: port,
    CORS_ORIGIN: origin.origin,
    NODE_ENV: nodeEnv,
    DATABASE_URL: parseDatabaseUrl(values.DATABASE_URL),
  };
}

function parseDatabaseUrl(value: unknown): string | undefined {
  if (value === undefined || (typeof value === 'string' && !value.trim())) {
    return undefined;
  }

  const url = typeof value === 'string' ? URL.parse(value.trim()) : null;
  if (
    !url ||
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.hostname ||
    url.pathname.length < 2
  ) {
    throw new Error(
      'DATABASE_URL must be a PostgreSQL URL with a database name',
    );
  }
  return url.href;
}
