import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const logCost = 15;
const blockSize = 8;
const parallelization = 3;
const saltLength = 16;
const keyLength = 64;
const prefix = `$scrypt$ln=${logCost},r=${blockSize},p=${parallelization}$`;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(saltLength);
  const key = await deriveKey(password, salt);
  return `${prefix}${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(
  password: string,
  storedHash?: string,
): Promise<boolean> {
  const [encodedSalt = '', encodedKey = '', extra] = storedHash?.startsWith(
    prefix,
  )
    ? storedHash.slice(prefix.length).split('$')
    : [];
  const salt = Buffer.from(encodedSalt, 'base64url');
  const storedKey = Buffer.from(encodedKey, 'base64url');
  const valid =
    salt.length === saltLength &&
    storedKey.length === keyLength &&
    extra === undefined;

  // Keep the password work factor for unknown accounts as well.
  const key = await deriveKey(
    password,
    valid ? salt : Buffer.alloc(saltLength),
  );
  return valid && timingSafeEqual(key, storedKey);
}

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  const options = {
    N: 2 ** logCost,
    r: blockSize,
    p: parallelization,
    maxmem: 64 * 1024 * 1024,
  };
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}
