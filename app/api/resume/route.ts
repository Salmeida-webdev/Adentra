import { getAdentraSession } from "../../adentra-session";
import { database } from "../../../lib/database";
import { loadResume, saveResume } from "../../../lib/resume-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return Response.json({error:"Solicitação inválida."},{status:403});
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({error:"Selecione um arquivo PDF fictício."},{status:400});
  if (file.type !== "application/pdf" || file.size < 100 || file.size > 3 * 1024 * 1024) {
    return Response.json({error:"Envie somente PDF de demonstração com até 3 MB."},{status:400});
  }
  const key = `demo-resumes/${crypto.randomUUID()}.pdf`;
  await saveResume(key, file);
  return Response.json({key,name:"curriculo-demonstrativo.pdf",size:file.size},{status:201});
}

export async function GET(request: Request) {
  const session = await getAdentraSession();
  if (!session) return new Response("Acesso restrito.",{status:401});
  if (session.role === "manager") return new Response("Seu perfil não pode acessar currículos anexados.",{status:403});
  const appId = new URL(request.url).searchParams.get("applicationId")?.slice(0,80) ?? "";
  if (!appId) return new Response("Currículo não encontrado.",{status:404});
  const row = await database().prepare("SELECT candidates.resume_key, candidates.resume_name FROM candidates JOIN applications ON candidates.id = applications.candidate_id WHERE applications.id = ?")
    .bind(appId).first<{resume_key:string|null;resume_name:string|null}>();
  if (!row?.resume_key) return new Response("Este perfil não possui arquivo anexado.",{status:404});
  const object = await loadResume(row.resume_key);
  if (!object) return new Response("Arquivo removido ou indisponível.",{status:404});
  const safeName = (row.resume_name || "curriculo-demonstrativo.pdf").replace(/[\r\n"\\]/g,"").slice(0,100);
  return new Response(object,{headers:{"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="${safeName}"`,"Cache-Control":"private, no-store"}});
}
