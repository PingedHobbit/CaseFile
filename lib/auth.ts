import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const isProd = process.env.NODE_ENV === "production";

// Read lazily so `next build` works without secrets; fail closed at runtime.
function secret() {
  const value = process.env.JWT_SECRET ?? (isProd ? undefined : "dev-only-secret");
  if (!value) throw new Error("JWT_SECRET must be set in production.");
  return new TextEncoder().encode(value);
}

const COOKIE_NAME = "casefile_admin";
const EXPIRY = "24h";

export async function signToken(payload: Record<string, unknown>) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(EXPIRY)
    .sign(secret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function validateAdminCredentials(
  username: string,
  password: string
): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? (isProd ? undefined : "changeme123");
  if (!expected) return false; // no default password in production
  return username === (process.env.ADMIN_USERNAME ?? "admin") && password === expected;
}

export { COOKIE_NAME };
