import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies, headers } from "next/headers";
import { UserProfile, UserRole } from "@/lib/domain/types";
import { SESSION_COOKIE_NAME } from "./constants";

export { SESSION_COOKIE_NAME };

interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
}

let cachedLocalSecret: string | null = null;

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return crypto
      .createHash("sha256")
      .update(`session:${process.env.SUPABASE_SERVICE_ROLE_KEY}`)
      .digest("hex");
  }

  if (cachedLocalSecret) return cachedLocalSecret;

  // Generate & persist a workspace-unique cryptographic secret for local/dev evaluation
  const secretDir = process.env.LOCAL_DATA_DIR
    ? path.resolve(process.env.LOCAL_DATA_DIR)
    : path.join(process.cwd(), ".local-data");
  const secretFile = path.join(secretDir, ".session-secret");
  try {
    if (fs.existsSync(secretFile)) {
      cachedLocalSecret = fs.readFileSync(secretFile, "utf8").trim();
      if (cachedLocalSecret.length >= 32) return cachedLocalSecret;
    }
    fs.mkdirSync(secretDir, { recursive: true });
    cachedLocalSecret = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretFile, cachedLocalSecret, { encoding: "utf8", mode: 0o600 });
    return cachedLocalSecret;
  } catch {
    if (!cachedLocalSecret) {
      cachedLocalSecret = crypto.randomBytes(32).toString("hex");
    }
    return cachedLocalSecret;
  }
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.userId || !parsed.role || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: Pick<UserProfile, "id" | "email" | "role">) {
  const token = signSessionToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });
  const hdrs = await headers();
  const forwardedProto = hdrs.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" ||
    (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function readSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
