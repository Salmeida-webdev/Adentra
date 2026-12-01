import { env } from "cloudflare:workers";
import { hasAdentraSession } from "../../adentra-session";
import { getChatGPTUser } from "../../chatgpt-auth";

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !(await hasAdentraSession(user.userId))) return Response.json({error:"Entre no Adentra para enviar um currículo de demonstração."},{status:401});
  if (!env.BUCKET) return Response.json({error:"O armazenamento Cloudflare R2 ainda não está conectado."},{status:503});
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({error:"Selecione um arquivo PDF fictício."},{status:400});
  if (file.type !== "application/pdf" || file.size < 100 || file.size > 3 * 1024 * 1024) {
    return Response.json({error:"Envie somente PDF de demonstração com até 3 MB."},{status:400});
  }
  const key = `demo-resumes/${crypto.randomUUID()}.pdf`;
  await env.BUCKET.put(key, await file.arrayBuffer(), {
    httpMetadata:{contentType:"application/pdf",cacheControl:"private, max-age=0, no-store"},
    customMetadata:{source:"Adentra demo",owner:user.userId.slice(0,12)}
  });
  return Response.json({key,name:"curriculo-demonstrativo.pdf",size:file.size},{status:201});
}

export async function GET(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !(await hasAdentraSession(user.userId))) return new Response("Acesso restrito.",{status:401});
  const appId = new URL(request.url).searchParams.get("applicationId")?.slice(0,80) ?? "";
  if (!appId || !env.DB || !env.BUCKET) return new Response("Currículo não encontrado.",{status:404});
  const profile = await env.DB.prepare("SELECT role FROM users WHERE chatgpt_id = ?").bind(user.userId).first<{role:string}>();
  if (!profile || !["admin","recruiter"].includes(profile.role)) return new Response("Seu perfil não pode acessar currículos anexados.",{status:403});
  const row = await env.DB.prepare("SELECT candidates.resume_key, candidates.resume_name FROM candidates JOIN applications ON candidates.id = applications.candidate_id WHERE applications.id = ?").bind(appId).first<{resume_key:string|null;resume_name:string|null}>();
  if (!row?.resume_key) return new Response("Este perfil não possui arquivo anexado.",{status:404});
  const object = await env.BUCKET.get(row.resume_key);
  if (!object) return new Response("Arquivo removido ou indisponível.",{status:404});
  const safeName = (row.resume_name || "curriculo-demonstrativo.pdf").replace(/[\r\n"\\]/g,"").slice(0,100);
  return new Response(object.body,{headers:{"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="${safeName}"`,"Cache-Control":"private, no-store"}});
}
