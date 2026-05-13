const CSRF_TOKEN_TTL_MS = 60 * 60 * 1000;
const PASSWORD_ITERATIONS = 100_000;
const PASSWORD_SALT_BYTES = 16;
const SESSION_TOKEN_BYTES = 32;
const AES_GCM_IV_BYTES = 12;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

type EncryptableValue =
  | string
  | number
  | boolean
  | null
  | Record<string, unknown>
  | unknown[];

type EncryptedPiiEnvelope = {
  iv: string;
  ciphertext: string;
};

type SerializedPiiPayload<T> = {
  format: "text" | "json";
  value: T;
};

type RateLimitState = {
  count: number;
  resetAt: number;
};

function getWebCrypto() {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto API non disponibile");
  }

  return globalThis.crypto;
}

function getRequiredSecret(name: "SESSION_SECRET" | "ENCRYPTION_KEY", fallback: string) {
  const value = process.env[name];
  if (value) {
    return value;
  }

  if (process.env.NODE_ENV !== "production") {
    return fallback;
  }

  throw new Error(`${name} non configurata`);
}

function getOriginFromRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    return origin;
  }

  const referer = request.headers.get("referer");
  if (!referer) {
    return null;
  }

  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

function getRandomBytes(length: number) {
  const bytes = new Uint8Array(length);
  getWebCrypto().getRandomValues(bytes);
  return bytes;
}

function toBase64Url(value: ArrayBuffer | Uint8Array | string) {
  if (typeof value === "string") {
    return Buffer.from(value, "utf8").toString("base64url");
  }

  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  return Buffer.from(bytes).toString("base64url");
}

function toBufferSource(value: Uint8Array | ArrayBuffer) {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function fromBase64Url(value: string) {
  return new Uint8Array(Buffer.from(value, "base64url"));
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array) {
  if (left.byteLength !== right.byteLength) {
    return false;
  }

  let difference = 0;
  for (let index = 0; index < left.byteLength; index += 1) {
    difference |= left[index] ^ right[index];
  }

  return difference === 0;
}

async function importHmacKey(secret: string) {
  return getWebCrypto().subtle.importKey(
    "raw",
    toBufferSource(encoder.encode(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

async function signValue(value: string, secret: string) {
  const signature = await getWebCrypto().subtle.sign(
    "HMAC",
    await importHmacKey(secret),
    toBufferSource(encoder.encode(value))
  );

  return toBase64Url(signature);
}

async function derivePasswordBits(password: string, salt: Uint8Array, iterations: number) {
  const keyMaterial = await getWebCrypto().subtle.importKey(
    "raw",
    toBufferSource(encoder.encode(password)),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await getWebCrypto().subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: toBufferSource(salt),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return new Uint8Array(bits);
}

async function importEncryptionKey(secret: string) {
  const digest = await getWebCrypto().subtle.digest(
    "SHA-256",
    toBufferSource(encoder.encode(secret))
  );
  return getWebCrypto().subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function generateCsrfToken() {
  const payload = {
    nonce: toBase64Url(getRandomBytes(16)),
    expiresAt: Date.now() + CSRF_TOKEN_TTL_MS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = await signValue(
    encodedPayload,
    getRequiredSecret("SESSION_SECRET", "ospite-facile-dev-session-secret")
  );

  return `${encodedPayload}.${signature}`;
}

export async function validateCsrfToken(token: string) {
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) {
    return false;
  }

  const expectedSignature = await signValue(
    encodedPayload,
    getRequiredSecret("SESSION_SECRET", "ospite-facile-dev-session-secret")
  );

  if (!constantTimeEqual(fromBase64Url(signature), fromBase64Url(expectedSignature))) {
    return false;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as { nonce?: string; expiresAt?: number };

    return typeof payload.nonce === "string" && typeof payload.expiresAt === "number" && payload.expiresAt > Date.now();
  } catch {
    return false;
  }
}

export async function verifyStateChangingRequest(request: Request) {
  const requestOrigin = getOriginFromRequest(request);
  const targetOrigin = new URL(request.url).origin;

  if (requestOrigin && requestOrigin === targetOrigin) {
    return true;
  }

  const csrfToken = request.headers.get("x-csrf-token");
  if (!csrfToken) {
    return false;
  }

  return validateCsrfToken(csrfToken);
}

export function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}

export function createRateLimiter(windowMs: number, maxRequests: number) {
  const entries = new Map<string, RateLimitState>();
  const effectiveWindowMs = Math.max(1, windowMs);
  const effectiveMaxRequests = Math.max(1, maxRequests);

  const cleanup = (now: number) => {
    for (const [key, entry] of entries) {
      if (entry.resetAt <= now) {
        entries.delete(key);
      }
    }
  };

  return {
    check(key: string) {
      const now = Date.now();
      if (entries.size > 5_000) {
        cleanup(now);
      }

      const current = entries.get(key);
      const entry = !current || current.resetAt <= now
        ? { count: 0, resetAt: now + effectiveWindowMs }
        : current;

      entry.count += 1;
      entries.set(key, entry);

      return {
        allowed: entry.count <= effectiveMaxRequests,
        remaining: Math.max(0, effectiveMaxRequests - entry.count),
        resetAt: new Date(entry.resetAt),
      };
    },
  };
}

export async function hashPassword(password: string) {
  if (!password) {
    throw new Error("Password obbligatoria");
  }

  const salt = getRandomBytes(PASSWORD_SALT_BYTES);
  const derivedKey = await derivePasswordBits(password, salt, PASSWORD_ITERATIONS);

  return `pbkdf2$sha256$${PASSWORD_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(derivedKey)}`;
}

export async function verifyPassword(password: string, hash: string) {
  const [scheme, algorithm, iterationsText, saltText, hashText] = hash.split("$");
  if (scheme !== "pbkdf2" || algorithm !== "sha256") {
    return false;
  }

  const iterations = Number.parseInt(iterationsText ?? "", 10);
  if (!Number.isFinite(iterations) || iterations <= 0 || !saltText || !hashText) {
    return false;
  }

  const derivedKey = await derivePasswordBits(password, fromBase64Url(saltText), iterations);
  return constantTimeEqual(derivedKey, fromBase64Url(hashText));
}

export function rotateSessionToken() {
  return toBase64Url(getRandomBytes(SESSION_TOKEN_BYTES));
}

export function sanitizeHtml(input: string) {
  return input.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export async function encryptPii(data: EncryptableValue, key?: string) {
  const iv = getRandomBytes(AES_GCM_IV_BYTES);
  const payload: SerializedPiiPayload<EncryptableValue> =
    typeof data === "string"
      ? { format: "text", value: data }
      : { format: "json", value: data };
  const cryptoKey = await importEncryptionKey(
    key ?? getRequiredSecret("ENCRYPTION_KEY", "ospite-facile-dev-encryption-key")
  );
  const ciphertext = await getWebCrypto().subtle.encrypt(
    { name: "AES-GCM", iv: toBufferSource(iv) },
    cryptoKey,
    toBufferSource(encoder.encode(JSON.stringify(payload)))
  );

  return JSON.stringify({
    iv: toBase64Url(iv),
    ciphertext: toBase64Url(ciphertext),
  } satisfies EncryptedPiiEnvelope);
}

export async function decryptPii<T = unknown>(encrypted: string, key?: string): Promise<T | string> {
  const { iv, ciphertext } = JSON.parse(encrypted) as EncryptedPiiEnvelope;
  const cryptoKey = await importEncryptionKey(
    key ?? getRequiredSecret("ENCRYPTION_KEY", "ospite-facile-dev-encryption-key")
  );
  const plaintext = await getWebCrypto().subtle.decrypt(
    { name: "AES-GCM", iv: toBufferSource(fromBase64Url(iv)) },
    cryptoKey,
    toBufferSource(fromBase64Url(ciphertext))
  );
  const payload = JSON.parse(decoder.decode(plaintext)) as SerializedPiiPayload<T | string>;

  return payload.value;
}

export function getSecurityHeaders() {
  return {
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
    "Content-Security-Policy": "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "X-DNS-Prefetch-Control": "off",
    "X-Frame-Options": "DENY",
  };
}
