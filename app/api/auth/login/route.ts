import { env } from "cloudflare:workers";
import { createSession } from "../../../adentra-session";
import { getChatGPTUser } from "../../../chatgpt-auth";
import { demoProfileByEmail } from "../../../../lib/demo-profiles";

function constantTimeEqual(left: string, right: string) {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let difference = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return difference === 0;
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Acesse o Adentra para continuar." }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: "Solicitação inválida." }, { status: 403 });

  let body: { email?: unknown; password?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return Response.json({ error: "Informe e-mail e senha." }, { status: 400 }); }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 256) : "";
  const profile = demoProfileByEmail(email);
  const configuredPassword = env.ADENTRA_LOGIN_PASSWORD;
  if (!configuredPassword || !env.ADENTRA_SESSION_SECRET) {
    return Response.json({ error: "O acesso ao Adentra ainda não foi configurado." }, { status: 503 });
  }
  if (!profile || !password || !constantTimeEqual(password, configuredPassword)) {
    return Response.json({ error: "E-mail ou senha inválidos." }, { status: 401 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Set-Cookie": await createSession(user.userId, profile) },
  });
}
