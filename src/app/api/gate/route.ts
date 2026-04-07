import { z } from "zod";
import { computeGateToken, GATE_COOKIE_NAME } from "@/lib/gate-crypto";
import { verifyPlainPassword } from "@/lib/gate-password";

const bodySchema = z.object({
  password: z.string(),
});

const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

export async function POST(request: Request) {
  const expected = process.env.APP_GATE_PASSWORD;
  if (!expected) {
    return Response.json(
      { error: "Pålogging er ikke konfigurert (APP_GATE_PASSWORD)." },
      { status: 503 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: "Ugyldig forespørsel." }, { status: 400 });
  }

  const { password } = parsed.data;
  if (!verifyPlainPassword(password, expected)) {
    return Response.json({ error: "Feil passord." }, { status: 401 });
  }

  const token = await computeGateToken(expected);
  const secure = process.env.NODE_ENV === "production";
  const cookie = [
    `${GATE_COOKIE_NAME}=${token}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE_SEC}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");

  return Response.json({ ok: true }, { status: 200, headers: { "Set-Cookie": cookie } });
}
