/* eslint-disable @typescript-eslint/no-explicit-any -- Validação defensiva de payloads JSON recebidos na API. */
import { getAdentraSession } from "../../adentra-session";
import { database, type Database, type PreparedStatement } from "../../../lib/database";
import { deleteResume } from "../../../lib/resume-store";

type Role = "admin" | "recruiter" | "manager" | "candidate";
type Actor = { id: string; name: string; email: string; role: Role; previousRole: string | null };
type D1 = Database;
type Body = Record<string, unknown>;

const stageNames: Record<string, string> = {
  received: "Candidatura recebida", screening: "Triagem", interview: "Entrevista",
  assessment: "Avaliação", proposal: "Proposta", hired: "Admitido", closed: "Encerrado",
};

const demoVacancies = [
  {
    id: "v_people_ops", slug: "analista-operacoes-de-pessoas", title: "Analista de Operações de Pessoas", area: "Pessoas & Cultura", manager: "Paula Nascimento", description: "Organizar rotinas de pessoas com cuidado, clareza e dados. A pessoa vai conectar processos do time com uma experiência respeitosa para quem trabalha aqui.", location: "Brasil · remoto", workMode: "Remoto", contractType: "CLT", salaryMin: 5200, salaryMax: 6800, status: "open",
    requirements: [{id:"r1",label:"Experiência em rotinas de RH ou people ops",kind:"obrigatório",keywords:["people ops","recursos humanos","rh","admissão","onboarding"]},{id:"r2",label:"Organização de processos e documentação",kind:"obrigatório",keywords:["processos","documentação","organização"]},{id:"r3",label:"Comunicação escrita clara",kind:"obrigatório",keywords:["comunicação","escrita"]},{id:"r4",label:"Noções de indicadores de pessoas",kind:"desejável",keywords:["indicadores","analytics","people analytics"]},{id:"r5",label:"Conhecimento de ferramentas de RH",kind:"desejável",keywords:["sistema rh","hris","folha"]}],
    stages: [{key:"received",label:"Recebidas"},{key:"screening",label:"Triagem"},{key:"interview",label:"Entrevista"},{key:"assessment",label:"Avaliação"},{key:"proposal",label:"Proposta"},{key:"hired",label:"Admissão"},{key:"closed",label:"Encerradas"}], days: 0
  },
  {
    id: "v_product_design", slug: "product-designer", title: "Product Designer Pleno", area: "Produto & Design", manager: "Ricardo Amaral", description: "Transformar problemas de clientes em experiências digitais simples e inclusivas, trabalhando com produto e engenharia da descoberta à entrega.", location: "São Paulo · híbrido", workMode: "Híbrido", contractType: "CLT", salaryMin: 7800, salaryMax: 9800, status: "open",
    requirements: [{id:"r1",label:"Experiência com produto digital",kind:"obrigatório",keywords:["product design","produto digital","ux"]},{id:"r2",label:"Pesquisa e entrevistas com usuários",kind:"obrigatório",keywords:["pesquisa","entrevista","usuário"]},{id:"r3",label:"Prototipação e design system",kind:"obrigatório",keywords:["figma","prototipação","design system"]},{id:"r4",label:"Noções de acessibilidade",kind:"desejável",keywords:["acessibilidade","wcag"]}],
    stages: [{key:"received",label:"Recebidas"},{key:"screening",label:"Triagem"},{key:"interview",label:"Entrevista"},{key:"assessment",label:"Avaliação"},{key:"proposal",label:"Proposta"},{key:"hired",label:"Admissão"},{key:"closed",label:"Encerradas"}], days: 2
  },
  {
    id: "v_data_analyst", slug: "analista-de-dados", title: "Analista de Dados", area: "Estratégia & Dados", manager: "Aline Freire", description: "Ajudar times a tomar decisões melhores com análises confiáveis, dashboards acessíveis e uma narrativa clara dos dados.", location: "Recife · híbrido", workMode: "Híbrido", contractType: "CLT", salaryMin: 6500, salaryMax: 8500, status: "open",
    requirements: [{id:"r1",label:"SQL para análise de dados",kind:"obrigatório",keywords:["sql"]},{id:"r2",label:"Visualização e narrativa de dados",kind:"obrigatório",keywords:["dashboard","data storytelling","visualização"]},{id:"r3",label:"Planilhas e qualidade de dados",kind:"obrigatório",keywords:["planilha","qualidade de dados","excel"]},{id:"r4",label:"Python ou ferramenta de BI",kind:"desejável",keywords:["python","power bi","tableau","bi"]}],
    stages: [{key:"received",label:"Recebidas"},{key:"screening",label:"Triagem"},{key:"interview",label:"Entrevista"},{key:"assessment",label:"Avaliação"},{key:"proposal",label:"Proposta"},{key:"hired",label:"Admissão"},{key:"closed",label:"Encerradas"}], days: 4
  }
];

const demoCandidates = [
  {id:"c_maira",name:"Maira Siqueira",email:"maira.siqueira@example.test",phone:"+55 11 90000-1101",city:"São Paulo, SP",role:"Analista de Pessoas",years:5,skills:["People Ops","Onboarding","Documentação","Comunicação escrita","People Analytics"],experience:[{title:"Analista de Pessoas",company:"Canto Norte Studio",period:"2022 — atual",description:"Estruturou onboarding e centralizou documentação de 84 pessoas."},{title:"Assistente de RH",company:"Ramo Vivo",period:"2020 — 2022",description:"Apoiou admissão, benefícios e calendário de desenvolvimento."}],education:"Administração · Universidade Metropolitana",summary:"Gosta de transformar rotinas confusas em jornadas claras e acolhedoras.",avatar:"/images/candidates/maira.webp",days:1},
  {id:"c_kenji",name:"Kenji Matsuda",email:"kenji.matsuda@example.test",phone:"+55 21 90000-1102",city:"Rio de Janeiro, RJ",role:"Designer de Produto",years:4,skills:["Product Design","Pesquisa com usuários","Figma","Prototipação","Design System","Acessibilidade"],experience:[{title:"Product Designer",company:"Ponte Clara",period:"2022 — atual",description:"Conduziu descoberta e evolução de jornadas de atendimento."},{title:"UX Designer",company:"Estúdio Manacá",period:"2020 — 2022",description:"Criou protótipos e componentes acessíveis para web."}],education:"Design · Escola de Artes Aplicadas",summary:"Une pesquisa cuidadosa, protótipos rápidos e colaboração próxima com engenharia.",avatar:"/images/candidates/kenji.webp",days:2},
  {id:"c_celia",name:"Célia Aruá",email:"celia.arua@example.test",phone:"+55 31 90000-1103",city:"Belo Horizonte, MG",role:"Generalista de RH",years:7,skills:["Recursos Humanos","Admissão","Processos","Documentação","Comunicação","HRIS"],experience:[{title:"Generalista de RH",company:"Semente Urbana",period:"2021 — atual",description:"Acompanha ciclos de entrada, movimentação e desenvolvimento."},{title:"Analista de RH",company:"Horizonte das Águas",period:"2018 — 2021",description:"Documentou processos e indicadores para lideranças."}],education:"Psicologia · Faculdade do Cerrado",summary:"Experiência em operações de pessoas, comunicação e melhoria de processos.",avatar:"/images/candidates/celia.webp",days:3},
  {id:"c_andre",name:"André Vasconcelos",email:"andre.vasconcelos@example.test",phone:"+55 41 90000-1104",city:"Curitiba, PR",role:"Analista de Dados",years:6,skills:["SQL","Excel","Power BI","Qualidade de dados","Data storytelling","Python"],experience:[{title:"Analista de Dados",company:"Nuvem do Sul",period:"2021 — atual",description:"Montou painéis de operação e rotinas de qualidade de dados."},{title:"Assistente de Planejamento",company:"Casa do Ipê",period:"2018 — 2021",description:"Automatizou relatórios e acompanhou indicadores comerciais."}],education:"Estatística · Instituto Novo Horizonte",summary:"Traduz perguntas de negócio em análises simples e decisões verificáveis.",avatar:"/images/candidates/andre.webp",days:5},
  {id:"c_luana",name:"Luana Batista",email:"luana.batista@example.test",phone:"+55 81 90000-1105",city:"Recife, PE",role:"Coordenadora de Operações",years:8,skills:["Operações","Gestão de processos","Facilitação","Indicadores","Liderança","Melhoria contínua"],experience:[{title:"Coordenadora de Operações",company:"Raiz Comum",period:"2020 — atual",description:"Lidera operações e projetos de melhoria com times multidisciplinares."},{title:"Analista de Processos",company:"Rede Solar",period:"2016 — 2020",description:"Mapeou fluxos internos e apoiou implantação de indicadores."}],education:"Engenharia de Produção · Centro Universitário da Mata",summary:"Facilita acordos entre áreas e transforma indicadores em ações de equipe.",avatar:"/images/candidates/luana.webp",days:7},
  {id:"c_jonas",name:"Jonas Almeida",email:"jonas.almeida@example.test",phone:"+55 85 90000-1106",city:"Fortaleza, CE",role:"Analista de Experiência",years:3,skills:["Pesquisa com usuários","Entrevistas","Comunicação escrita","Figma","Facilitação"],experience:[{title:"UX Researcher Jr.",company:"Vento Leste Digital",period:"2023 — atual",description:"Planeja entrevistas e organiza aprendizados para squads de produto."},{title:"Assistente de Atendimento",company:"Ponto de Encontro",period:"2021 — 2023",description:"Apoiou clientes e consolidou dúvidas frequentes para o time."}],education:"Comunicação Social · Universidade do Litoral",summary:"Curioso sobre comportamento e cuidadoso para transformar escuta em evidência.",avatar:"/images/candidates/jonas.webp",days:9},
  {id:"c_taina",name:"Taína Moura",email:"taina.moura@example.test",phone:"+55 71 90000-1107",city:"Salvador, BA",role:"Assistente de Pessoas",years:2,skills:["Onboarding","Comunicação","Organização","Planilhas"],experience:[{title:"Assistente de Pessoas",company:"Mosaico Baiano",period:"2024 — atual",description:"Organiza integração, documentação e comunicação de equipe."}],education:"Gestão de Recursos Humanos · Instituto da Baía",summary:"Atenção aos detalhes e vontade de aprender em operações de pessoas.",avatar:"",days:11},
  {id:"c_rafael",name:"Rafael Monteiro",email:"rafael.monteiro@example.test",phone:"+55 61 90000-1108",city:"Brasília, DF",role:"Analista Financeiro",years:4,skills:["Excel","SQL","Organização","Power BI"],experience:[{title:"Analista Financeiro",company:"Arco de Brasília",period:"2022 — atual",description:"Acompanha orçamento, relatórios e controles de rotina."}],education:"Ciências Contábeis · Universidade Planalto",summary:"Perfil analítico, organizado e interessado em ampliar atuação em dados.",avatar:"",days:14}
];

const demoApplications = [
  {id:"a_maira",vacancyId:"v_people_ops",candidateId:"c_maira",stage:"proposal",days:1},
  {id:"a_celia",vacancyId:"v_people_ops",candidateId:"c_celia",stage:"interview",days:3},
  {id:"a_taina",vacancyId:"v_people_ops",candidateId:"c_taina",stage:"screening",days:5},
  {id:"a_kenji",vacancyId:"v_product_design",candidateId:"c_kenji",stage:"assessment",days:2},
  {id:"a_jonas",vacancyId:"v_product_design",candidateId:"c_jonas",stage:"screening",days:9},
  {id:"a_andre",vacancyId:"v_data_analyst",candidateId:"c_andre",stage:"interview",days:5},
  {id:"a_rafael",vacancyId:"v_data_analyst",candidateId:"c_rafael",stage:"closed",days:14,reason:"Experiência específica exigida ainda não evidenciada; perfil pode ser revisto em futuras vagas."},
  {id:"a_luana",vacancyId:"v_data_analyst",candidateId:"c_luana",stage:"received",days:7}
];

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

function dateAgo(days: number) { return new Date(Date.now() - days * 86400000).toISOString(); }
function json(value: unknown, status = 200) { return Response.json(value, { status }); }
function text(value: unknown, max = 2000) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }

async function actorFor(db: D1): Promise<Actor> {
  const session = await getAdentraSession();
  if (!session) throw new Response("Entre com seu e-mail e senha do Adentra para continuar.", { status: 401 });
  await db.prepare("INSERT OR IGNORE INTO users (id, chatgpt_id, email, name, role) VALUES (?, ?, ?, ?, ?)")
    .bind(session.userId, session.userId, session.email, session.name, session.role).run();
  await db.prepare("UPDATE users SET email = ?, name = ?, updated_at = CURRENT_TIMESTAMP WHERE chatgpt_id = ?")
    .bind(session.email, session.name, session.userId).run();
  const profile = await db.prepare("SELECT id FROM users WHERE chatgpt_id = ?")
    .bind(session.userId).first<{id:string}>();
  if (!profile) throw new Response("Perfil de acesso inválido.", { status: 403 });
  return { id: profile.id, email: session.email, name: session.name, role: session.role, previousRole: null };
}

async function audit(db: D1, actor: Actor, action: string, entity: string, entityId: string, details: unknown = {}) {
  await db.prepare("INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity, entity_id, details_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), actor.id, actor.name, actor.role, action, entity, entityId, JSON.stringify(details)).run();
}

async function seed(db: D1, actor: Actor) {
  const existing = await db.prepare("SELECT COUNT(*) AS total FROM vacancies").first<{total:number}>();
  if ((existing?.total ?? 0) > 0) return;
  const work: PreparedStatement[] = [];
  for (const v of demoVacancies) {
    work.push(db.prepare(`INSERT OR IGNORE INTO vacancies (id, slug, title, area, manager, description, location, work_mode, contract_type, salary_min, salary_max, status, requirements_json, stages_json, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(v.id, v.slug, v.title, v.area, v.manager, v.description, v.location, v.workMode, v.contractType, v.salaryMin, v.salaryMax, v.status, JSON.stringify(v.requirements), JSON.stringify(v.stages), "demo-seed", dateAgo(v.days)));
  }
  for (const c of demoCandidates) {
    work.push(db.prepare(`INSERT OR IGNORE INTO candidates (id, full_name, email, phone, city, current_role, experience_years, skills_json, experience_json, education, summary, avatar, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(c.id, c.name, c.email, c.phone, c.city, c.role, c.years, JSON.stringify(c.skills), JSON.stringify(c.experience), c.education, c.summary, c.avatar, dateAgo(c.days)));
  }
  for (const a of demoApplications) {
    const status = a.stage === "closed" ? "closed" : "active";
    work.push(db.prepare(`INSERT OR IGNORE INTO applications (id, vacancy_id, candidate_id, stage, status, suggestion_json, assigned_to, submitted_at, stage_since, updated_at, closure_reason, closed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(a.id, a.vacancyId, a.candidateId, a.stage, status, JSON.stringify({basis:"Regras locais, comparadas às exigências publicadas; revisão humana pendente."}), "Equipe de recrutamento", dateAgo(a.days + 2), dateAgo(a.days), dateAgo(a.days), a.reason ?? null, a.stage === "closed" ? dateAgo(a.days) : null));
    const progression = ["received","screening","interview","assessment","proposal","closed"];
    const destination = progression.indexOf(a.stage);
    if (destination > 0) {
      for (let index = 0; index <= destination; index++) {
        const to = progression[index];
        const from = index === 0 ? "" : progression[index - 1];
        work.push(db.prepare("INSERT OR IGNORE INTO stage_history (id, application_id, from_stage, to_stage, changed_by, changed_by_name, reason, entered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(`sh_${a.id}_${index}`,a.id,from,to,"demo-seed","Equipe de recrutamento",index===destination?(a.reason??"Etapa registrada na demonstração."):"Etapa concluída no roteiro demonstrativo.",dateAgo(a.days+destination-index)));
      }
    } else {
      work.push(db.prepare("INSERT OR IGNORE INTO stage_history (id, application_id, from_stage, to_stage, changed_by, changed_by_name, reason, entered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(`sh_${a.id}_0`,a.id,"","received","demo-seed","Equipe de recrutamento","Candidatura recebida.",dateAgo(a.days)));
    }
  }
  const seedEvaluator = "Equipe de recrutamento";
  work.push(db.prepare("INSERT OR IGNORE INTO evaluations (id, application_id, evaluator_id, evaluator_name, kind, rating, rubric_json, comments, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind("ev_maira", "a_maira", "demo-recruiter", seedEvaluator, "Triagem", 4, JSON.stringify([{label:"Organização de processos",score:4},{label:"Comunicação",score:5},{label:"Experiência relacionada",score:4}]), "Relato consistente de onboarding e documentação; validar indicadores de pessoas na conversa.", dateAgo(1)));
  work.push(db.prepare("INSERT OR IGNORE INTO evaluations (id, application_id, evaluator_id, evaluator_name, kind, rating, rubric_json, comments, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind("ev_kenji", "a_kenji", "demo-manager", "Ricardo Amaral", "Avaliação de portfólio", 5, JSON.stringify([{label:"Clareza do problema",score:5},{label:"Pesquisa",score:4},{label:"Acessibilidade",score:5}]), "Portfólio mostra boas decisões de acessibilidade e colaboração com engenharia.", dateAgo(2)));
  work.push(db.prepare("INSERT OR IGNORE INTO interviews (id, application_id, scheduled_at, duration_minutes, format, participants_json, agenda_json, outcome, feedback, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind("in_celia", "a_celia", new Date(Date.now() + 86400000).toISOString(), 45, "Videochamada", JSON.stringify(["Paula Nascimento","Célia Aruá"]), JSON.stringify(["Trajetória e contexto","Rotinas de RH","Dúvidas da candidata"]), "Agendada", "", "demo-recruiter", dateAgo(1)));
  work.push(db.prepare("INSERT OR IGNORE INTO interviews (id, application_id, scheduled_at, duration_minutes, format, participants_json, agenda_json, outcome, feedback, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind("in_andre", "a_andre", new Date(Date.now() + 172800000).toISOString(), 60, "Presencial", JSON.stringify(["Aline Freire","André Vasconcelos"]), JSON.stringify(["Apresentação de análise","Qualidade de dados","Perguntas abertas"]), "Agendada", "", "demo-recruiter", dateAgo(1)));
  work.push(db.prepare("INSERT OR IGNORE INTO proposals (id, application_id, salary, response_deadline, status, benefits_json, approver, notes, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind("pr_maira", "a_maira", 6200, new Date(Date.now() + 5 * 86400000).toISOString(), "Em aprovação", JSON.stringify(["Plano de saúde","Auxílio home office","Desenvolvimento profissional"]), "Paula Nascimento", "Condições demonstrativas dentro da faixa publicada.", "demo-recruiter", dateAgo(1)));
  work.push(db.prepare("INSERT OR IGNORE INTO communications (id, application_id, template, body, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind("cm_maira", "a_maira", "Atualização de etapa", "Olá, Maira! Queremos compartilhar uma atualização sobre sua candidatura. Nossa equipe seguirá em contato com os próximos passos.", "demo-recruiter", dateAgo(1)));
  work.push(db.prepare("INSERT OR IGNORE INTO settings (id, retention_days, updated_by) VALUES ('main', 90, 'demo-seed')"));
  await db.batch(work);
  await audit(db, actor, "carga demonstrativa", "sistema", "seed", { registros: "dados inteiramente fictícios" });
}

async function rows<T>(db: D1, query: string, ...bindings: unknown[]) {
  const result = await db.prepare(query).bind(...bindings).all<T>();
  return result.results ?? [];
}

async function bootstrap(db: D1, actor: Actor) {
  await seed(db, actor);
  await audit(db, actor, "consulta", "painel", "inicio", { perfil: actor.role });
  const allVacancies = await rows<Record<string, unknown>>(db, "SELECT * FROM vacancies ORDER BY created_at DESC");
  const vacanciesForRole = actor.role === "manager" ? allVacancies.filter(v => v.manager === "Paula Nascimento") : allVacancies;
  const vacancyIds = new Set(vacanciesForRole.map(v => String(v.id)));
  const allApps = await rows<Record<string, unknown>>(db, "SELECT * FROM applications ORDER BY submitted_at DESC");
  const appsForRole = actor.role === "manager" ? allApps.filter(a => vacancyIds.has(String(a.vacancy_id))) : allApps;
  const appIds = new Set(appsForRole.map(a => String(a.id)));
  const candidateIds = new Set(appsForRole.map(a => String(a.candidate_id)));
  const candidateList = await rows<Record<string, unknown>>(db, "SELECT * FROM candidates ORDER BY created_at DESC");
  const candidateRows = candidateList.filter(c => candidateIds.has(String(c.id))).map(c => actor.role === "manager" ? {...c, email:"", phone:""} : c);
  const readForApps = async (table: string) => {
    if (!appIds.size) return [];
    const orderColumn = table === "stage_history" ? "entered_at" : "created_at";
    const data = await rows<Record<string, unknown>>(db, `SELECT * FROM ${table} ORDER BY ${orderColumn} DESC`);
    return data.filter(item => appIds.has(String(item.application_id)));
  };
  const [evaluationRows, interviewRows, proposalRows, communicationRows] = await Promise.all([
    readForApps("evaluations"), readForApps("interviews"), readForApps("proposals"), readForApps("communications")
  ]);
  const [auditRows, setting] = await Promise.all([
    actor.role === "admin" ? rows<Record<string, unknown>>(db, "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 80") : Promise.resolve([]),
    actor.role === "admin" ? db.prepare("SELECT * FROM settings WHERE id = 'main'").first<Record<string, unknown>>() : Promise.resolve(null)
  ]);
  const stageRows = await readForApps("stage_history");
  const normalize = (items: Record<string, unknown>[], fields: Record<string,string>) => items.map(item => {
    const out: Record<string, unknown> = {};
    for (const [source,target] of Object.entries(fields)) out[target] = item[source];
    return out;
  });
  const vacancyData = vacanciesForRole.map(v => ({...v, requirements: parseJson(v.requirements_json, []), stages: parseJson(v.stages_json, [])}));
  const candidateData = candidateRows.map(c => ({...c, skills: parseJson(c.skills_json, []), experience: parseJson(c.experience_json, [])}));
  const appData = appsForRole.map(a => ({...a, suggestion: parseJson(a.suggestion_json, {})}));
  return {
    actor,
    vacancies: vacancyData,
    candidates: candidateData,
    applications: appData,
    stageHistory: normalize(stageRows,{id:"id",application_id:"applicationId",from_stage:"fromStage",to_stage:"toStage",changed_by:"changedBy",changed_by_name:"changedByName",reason:"reason",entered_at:"enteredAt"}),
    evaluations: normalize(evaluationRows, {id:"id",application_id:"applicationId",evaluator_id:"evaluatorId",evaluator_name:"evaluatorName",kind:"kind",rating:"rating",rubric_json:"rubricJson",comments:"comments",created_at:"createdAt"}).map(e=>({...e,rubric:parseJson(e.rubricJson,[])})),
    interviews: normalize(interviewRows, {id:"id",application_id:"applicationId",scheduled_at:"scheduledAt",duration_minutes:"durationMinutes",format:"format",participants_json:"participantsJson",agenda_json:"agendaJson",outcome:"outcome",feedback:"feedback",created_by:"createdBy",created_at:"createdAt"}).map(i=>({...i,participants:parseJson(i.participantsJson,[]),agenda:parseJson(i.agendaJson,[])})),
    proposals: normalize(proposalRows, {id:"id",application_id:"applicationId",salary:"salary",response_deadline:"responseDeadline",status:"status",benefits_json:"benefitsJson",approver:"approver",notes:"notes",created_by:"createdBy",created_at:"createdAt"}).map(p=>({...p,benefits:parseJson(p.benefitsJson,[])})),
    communications: normalize(communicationRows, {id:"id",application_id:"applicationId",template:"template",body:"body",channel:"channel",created_by:"createdBy",created_at:"createdAt"}),
    audit: auditRows.map(a=>({...a,details:parseJson(a.details_json,{})})),
    settings: setting ? {retentionDays: setting.retention_days, updatedAt: setting.updated_at, updatedBy: setting.updated_by} : null,
    stages: stageNames
  };
}

async function applicationContext(db: D1, applicationId: string, actor: Actor) {
  const result = await db.prepare(`SELECT applications.*, vacancies.manager FROM applications JOIN vacancies ON vacancies.id = applications.vacancy_id WHERE applications.id = ?`)
    .bind(applicationId).first<Record<string, unknown>>();
  if (!result) throw new Response("Candidatura não encontrada.", {status:404});
  if (actor.role === "manager" && result.manager !== "Paula Nascimento") throw new Response("Este perfil não tem acesso a esta candidatura.", {status:403});
  return result;
}

function requireRole(actor: Actor, allowed: Role[]) {
  if (!allowed.includes(actor.role)) throw new Response("Seu perfil não permite esta ação.", {status:403});
}

export async function GET(request: Request) {
  try {
    const db = database();
    const publicSlug = new URL(request.url).searchParams.get("vacancy")?.slice(0, 120);
    if (publicSlug) {
      const vacancy = await db.prepare("SELECT id, slug, title, area, manager, description, location, work_mode, contract_type, salary_min, salary_max, status, requirements_json, stages_json FROM vacancies WHERE slug = ? AND status = 'open'")
        .bind(publicSlug).first<Record<string, unknown>>();
      if (!vacancy) return json({ error: "Vaga não encontrada." }, 404);
      return json({ vacancies: [{ ...vacancy, requirements: parseJson(vacancy.requirements_json, []), stages: parseJson(vacancy.stages_json, []) }] });
    }
    const actor = await actorFor(db);
    return json(await bootstrap(db, actor));
  } catch (error) {
    if (error instanceof Response) return json({error: await error.text()}, error.status);
    return json({error: error instanceof Error ? error.message : "Não foi possível abrir o painel."}, 500);
  }
}

export async function POST(request: Request) {
  let body: Body = {};
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return json({error:"Solicitação inválida."},403);
    body = await request.json() as Body;
    const db = database();
    const action = text(body.action, 50);
    const actor = action === "apply"
      ? { id: "public-application", name: "Candidato", email: "", role: "candidate" as const, previousRole: null }
      : await actorFor(db);

    if (action === "set-role") {
      return json({error:"Para trocar de perfil, saia e selecione outro acesso na tela inicial."},403);
    }

    if (action === "access-view") {
      const section=text(body.section,60);
      await audit(db,actor,"consultou área do sistema","área",section,{perfil:actor.role});
      return json({ok:true});
    }

    if (action === "view-candidate") {
      const appId=text(body.applicationId,80), app=await applicationContext(db,appId,actor);
      await audit(db,actor,"consultou perfil de candidatura","candidato",String(app.candidate_id),{vaga:String(app.vacancy_id),perfil:actor.role});
      return json({ok:true});
    }

    if (action === "apply") {
      const vacancyId = text(body.vacancyId, 80);
      const vacancy = await db.prepare("SELECT * FROM vacancies WHERE id = ? AND status = 'open'").bind(vacancyId).first<Record<string,unknown>>();
      if (!vacancy) return json({error:"Esta vaga não está recebendo candidaturas."},404);
      const name = text(body.name,120), email = text(body.email,180).toLowerCase(), phone = text(body.phone,40);
      const role = text(body.role,120), city = text(body.city,100), summary = text(body.summary,1000);
      const years = Number(body.years);
      const skills = Array.isArray(body.skills) ? body.skills.map(x=>text(x,60)).filter(Boolean).slice(0,24) : text(body.skills,500).split(",").map(x=>x.trim()).filter(Boolean).slice(0,24);
      const education = text(body.education,180), resumeKey = text(body.resumeKey,160), resumeName = text(body.resumeName,140);
      if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || role.length < 2 || !Number.isFinite(years) || years < 0 || years > 60 || skills.length < 1) return json({error:"Revise nome, e-mail, experiência e habilidades. Use somente dados fictícios."},400);
      const candidate = await db.prepare("SELECT id FROM candidates WHERE email = ?").bind(email).first<{id:string}>();
      let candidateId = candidate?.id;
      if (candidateId) {
        await db.prepare("UPDATE candidates SET full_name = ?, phone = ?, city = ?, current_role = ?, experience_years = ?, skills_json = ?, education = ?, summary = ?, resume_key = COALESCE(?, resume_key), resume_name = COALESCE(?, resume_name), updated_at = CURRENT_TIMESTAMP WHERE id = ?")
          .bind(name,phone,city,role,years,JSON.stringify(skills),education,summary,resumeKey || null,resumeName || null,candidateId).run();
      } else {
        candidateId = crypto.randomUUID();
        await db.prepare("INSERT INTO candidates (id, full_name, email, phone, city, current_role, experience_years, skills_json, experience_json, education, summary, avatar, resume_key, resume_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, '', ?, ?)")
          .bind(candidateId,name,email,phone,city,role,years,JSON.stringify(skills),education,summary,resumeKey||null,resumeName||null).run();
      }
      const applicationId = crypto.randomUUID();
      await db.prepare("INSERT INTO applications (id, vacancy_id, candidate_id, stage, status, assigned_to) VALUES (?, ?, ?, 'received', 'active', ?)")
        .bind(applicationId,vacancyId,candidateId,String(vacancy.manager)).run();
      await audit(db, actor, "candidatura recebida", "candidatura", applicationId, {vaga:vacancyId, origem:"formulário de demonstração"});
      return json({ok:true,applicationId,message:"Candidatura demonstrativa recebida. Você pode acompanhar o fluxo no painel."},201);
    }

    if (action === "create-vacancy") {
      requireRole(actor,["admin","recruiter"]);
      const title=text(body.title,140), area=text(body.area,100), manager=text(body.manager,120), description=text(body.description,1400);
      const min=Number(body.salaryMin), max=Number(body.salaryMax);
      if(title.length<3||area.length<2||manager.length<2||description.length<20||!Number.isFinite(min)||!Number.isFinite(max)||min<0||max<min) return json({error:"Preencha cargo, área, gestor, descrição e faixa salarial válida."},400);
      const id=crypto.randomUUID(), slug=title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+id.slice(0,6);
      const defaultStages=demoVacancies[0].stages;
      const requirements=Array.isArray(body.requirements)?body.requirements.slice(0,12):[];
      const stages=Array.isArray(body.stages)?body.stages.slice(0,8):defaultStages;
      if(!requirements.length||!requirements.some((r:any)=>r?.kind==="obrigatório")) return json({error:"Inclua ao menos um critério obrigatório observável para publicar a vaga."},400);
      if(!stages.some((s:any)=>s?.key==="received")||!stages.some((s:any)=>s?.key==="closed")) return json({error:"As etapas precisam incluir candidatura recebida e encerramento."},400);
      await db.prepare("INSERT INTO vacancies (id, slug, title, area, manager, description, location, work_mode, contract_type, salary_min, salary_max, requirements_json, stages_json, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id,slug,title,area,manager,description,text(body.location,120)||"Brasil · remoto",text(body.workMode,50)||"Remoto",text(body.contractType,50)||"CLT",min,max,JSON.stringify(requirements),JSON.stringify(stages),actor.id).run();
      await audit(db,actor,"criou vaga","vaga",id,{cargo:title,area});
      return json({ok:true,id,slug},201);
    }

    if (action === "move-stage") {
      requireRole(actor,["admin","recruiter"]);
      const appId=text(body.applicationId,80), next=text(body.stage,40), reason=text(body.reason,1000);
      if(!stageNames[next]) return json({error:"Etapa inválida."},400);
      const app=await applicationContext(db,appId,actor);
      if(reason.length<12) return json({error:"Toda mudança de etapa exige justificativa profissional registrada."},400);
      const status=next==="closed"?"closed":next==="hired"?"hired":"active";
      await db.prepare("UPDATE applications SET stage = ?, status = ?, stage_since = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP, closure_reason = ?, closed_at = ? WHERE id = ?")
        .bind(next,status,(next==="closed"||next==="hired")?reason:null,(next==="closed"||next==="hired")?new Date().toISOString():null,appId).run();
      await db.prepare("INSERT INTO stage_history (id, application_id, from_stage, to_stage, changed_by, changed_by_name, reason) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(),appId,String(app.stage),next,actor.id,actor.name,reason).run();
      await audit(db,actor,"moveu candidatura de etapa","candidatura",appId,{de:app.stage,para:next,justificativa:reason||""});
      return json({ok:true});
    }

    if (action === "triage") {
      requireRole(actor,["admin","recruiter"]);
      const appId=text(body.applicationId,80), comments=text(body.comments,1200);
      const rubric=Array.isArray(body.rubric)?body.rubric.slice(0,16):[];
      if(comments.length<12||rubric.length<1||rubric.some((r:any)=>!r?.decision||text(r.justification,400).length<5)) return json({error:"Avalie cada critério e justifique a análise para registrar a triagem."},400);
      await applicationContext(db,appId,actor);
      await db.prepare("INSERT INTO evaluations (id, application_id, evaluator_id, evaluator_name, kind, rating, rubric_json, comments) VALUES (?, ?, ?, ?, 'Triagem por critérios', ?, ?, ?)")
        .bind(crypto.randomUUID(),appId,actor.id,actor.name,Number(body.rating)||0,JSON.stringify(rubric),comments).run();
      await db.prepare("UPDATE applications SET suggestion_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .bind(JSON.stringify({basis:"Comparação local por palavras-chave; revisada por pessoa",reviewedBy:actor.name,reviewedAt:new Date().toISOString(),score:Number(body.suggestionScore)||0}),appId).run();
      await audit(db,actor,"registrou triagem justificada","candidatura",appId,{rubrica:rubric.length,criterios:"revisão humana obrigatória"});
      return json({ok:true});
    }

    if (action === "interview") {
      requireRole(actor,["admin","recruiter"]);
      const appId=text(body.applicationId,80), scheduled=text(body.scheduledAt,80), participants=Array.isArray(body.participants)?body.participants.map(x=>text(x,120)).filter(Boolean).slice(0,8):[];
      if(!scheduled||participants.length<1) return json({error:"Informe data, horário e ao menos uma pessoa participante."},400);
      await applicationContext(db,appId,actor);
      await db.prepare("INSERT INTO interviews (id, application_id, scheduled_at, duration_minutes, format, participants_json, agenda_json, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(),appId,scheduled,Math.max(15,Math.min(180,Number(body.duration)||45)),text(body.format,40)||"Videochamada",JSON.stringify(participants),JSON.stringify(Array.isArray(body.agenda)?body.agenda.map(x=>text(x,160)).filter(Boolean).slice(0,10):[]),actor.id).run();
      await audit(db,actor,"agendou entrevista manual","entrevista",appId,{formato:text(body.format,40),participantes:participants.length});
      return json({ok:true},201);
    }

    if (action === "evaluation") {
      requireRole(actor,["admin","recruiter","manager"]);
      const appId=text(body.applicationId,80), comments=text(body.comments,1200), rubric=Array.isArray(body.rubric)?body.rubric.slice(0,12):[];
      await applicationContext(db,appId,actor);
      if(comments.length<12||rubric.length<3||rubric.some((r:any)=>Number(r.score)<1||Number(r.score)>5)) return json({error:"Preencha os critérios comuns da rubrica e uma justificativa profissional."},400);
      const rating=Math.round(rubric.reduce((n:number,r:any)=>n+Number(r.score),0)/rubric.length);
      await db.prepare("INSERT INTO evaluations (id, application_id, evaluator_id, evaluator_name, kind, rating, rubric_json, comments) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(),appId,actor.id,actor.name,text(body.kind,80)||"Entrevista estruturada",rating,JSON.stringify(rubric),comments).run();
      await audit(db,actor,"registrou avaliação estruturada","avaliação",appId,{tipo:text(body.kind,80),nota:rating,criterios:rubric.length});
      return json({ok:true},201);
    }

    if (action === "proposal") {
      requireRole(actor,["admin","recruiter"]);
      const appId=text(body.applicationId,80), salary=Number(body.salary), deadline=text(body.deadline,80), approver=text(body.approver,120);
      if(!Number.isFinite(salary)||salary<1||!deadline||approver.length<2) return json({error:"Informe valor demonstrativo, prazo de resposta e responsável pela aprovação."},400);
      await applicationContext(db,appId,actor);
      await db.prepare("INSERT INTO proposals (id, application_id, salary, response_deadline, status, benefits_json, approver, notes, created_by) VALUES (?, ?, ?, ?, 'Em aprovação', ?, ?, ?, ?)")
        .bind(crypto.randomUUID(),appId,salary,deadline,JSON.stringify(Array.isArray(body.benefits)?body.benefits.map(x=>text(x,100)).filter(Boolean).slice(0,10):[]),approver,text(body.notes,800),actor.id).run();
      await audit(db,actor,"preparou proposta para aprovação","proposta",appId,{aprovador:approver});
      return json({ok:true},201);
    }

    if (action === "proposal-status") {
      requireRole(actor,["admin","manager"]);
      const appId=text(body.applicationId,80), status=text(body.status,40), justification=text(body.justification,1000);
      if(!["Aprovada","Ajustar condições","Recusada"].includes(status)||justification.length<10) return json({error:"Selecione o resultado e registre a justificativa da aprovação interna."},400);
      await applicationContext(db,appId,actor);
      await db.prepare("UPDATE proposals SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = (SELECT id FROM proposals WHERE application_id = ? ORDER BY created_at DESC LIMIT 1)")
        .bind(status,justification,appId).run();
      await audit(db,actor,"decidiu aprovação interna de proposta","proposta",appId,{status,justificativa:justification});
      return json({ok:true});
    }

    if (action === "communication") {
      requireRole(actor,["admin","recruiter"]);
      const appId=text(body.applicationId,80), template=text(body.template,80), bodyText=text(body.body,1800);
      if(!bodyText||!template) return json({error:"Escolha um modelo e revise o texto antes de registrar."},400);
      await applicationContext(db,appId,actor);
      await db.prepare("INSERT INTO communications (id, application_id, template, body, created_by) VALUES (?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(),appId,template,bodyText,actor.id).run();
      await audit(db,actor,"registrou modelo de comunicação sem envio","comunicação",appId,{modelo:template,canal:"cópia manual"});
      return json({ok:true});
    }

    if (action === "convert") {
      requireRole(actor,["admin","recruiter"]);
      const appId=text(body.applicationId,80), app=await applicationContext(db,appId,actor);
      if(app.stage!=="hired") return json({error:"A candidatura precisa estar na etapa de admissão para gerar o encaminhamento."},400);
      const candidate=await db.prepare("SELECT * FROM candidates WHERE id = ?").bind(app.candidate_id).first<Record<string,unknown>>();
      const vacancy=await db.prepare("SELECT title, area, manager FROM vacancies WHERE id = ?").bind(app.vacancy_id).first<Record<string,unknown>>();
      if(!candidate||!vacancy) return json({error:"Não foi possível montar o resumo profissional."},404);
      await audit(db,actor,"gerou resumo demonstrativo para admissão","admissão",appId,{destino:"Dintre; exportação manual; sem sincronização"});
      return json({summary:{system:"Adentra",handoffTarget:"Dintre",integration:"Exportação manual; sem sincronização automática",candidate:{name:candidate.full_name,email:candidate.email,phone:candidate.phone,city:candidate.city,currentRole:candidate.current_role,experienceYears:candidate.experience_years,skills:parseJson(candidate.skills_json,[]),experience:parseJson(candidate.experience_json,[]),education:candidate.education},vacancy,application:{id:appId,status:app.status,stage:app.stage,decisionReason:app.closure_reason},generatedAt:new Date().toISOString()}});
    }

    if (action === "retention") {
      requireRole(actor,["admin"]);
      const days=Math.max(30,Math.min(365,Number(body.days)||90));
      await db.prepare("INSERT INTO settings (id, retention_days, updated_by, updated_at) VALUES ('main', ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET retention_days = excluded.retention_days, updated_by = excluded.updated_by, updated_at = CURRENT_TIMESTAMP")
        .bind(days,actor.id).run();
      await audit(db,actor,"atualizou política demonstrativa de retenção","configuração","retention",{dias:days});
      return json({ok:true,days});
    }

    if (action === "delete-retained") {
      requireRole(actor,["admin"]);
      const appId=text(body.applicationId,80), reason=text(body.reason,400);
      if(reason.length<8) return json({error:"Informe o motivo da remoção administrativa."},400);
      const app=await db.prepare("SELECT * FROM applications WHERE id = ? AND status = 'closed'").bind(appId).first<Record<string,unknown>>();
      if(!app) return json({error:"Somente candidaturas encerradas podem ser removidas por retenção."},400);
      const set=await db.prepare("SELECT retention_days FROM settings WHERE id = 'main'").first<{retention_days:number}>();
      const older=Date.now()-new Date(String(app.closed_at ?? app.updated_at)).getTime();
      if(older<(set?.retention_days??90)*86400000) return json({error:"O prazo demonstrativo de retenção ainda não foi atingido."},400);
      const candidateId=String(app.candidate_id);
      const candidate=await db.prepare("SELECT resume_key FROM candidates WHERE id = ?").bind(candidateId).first<{resume_key:string|null}>();
      await audit(db,actor,"removeu candidatura conforme retenção","candidatura",appId,{motivo:reason,dadosPessoais:"removidos conforme fluxo demonstrativo"});
      await db.prepare("DELETE FROM applications WHERE id = ?").bind(appId).run();
      const remaining=await db.prepare("SELECT COUNT(*) AS total FROM applications WHERE candidate_id = ?").bind(candidateId).first<{total:number}>();
      if((remaining?.total??0)===0) {
        if(candidate?.resume_key) await deleteResume(candidate.resume_key);
        await db.prepare("DELETE FROM candidates WHERE id = ?").bind(candidateId).run();
      }
      return json({ok:true});
    }

    return json({error:"Ação não reconhecida."},400);
  } catch (error) {
    if (error instanceof Response) return json({error:await error.text()},error.status);
    const message=error instanceof Error?error.message:"Não foi possível concluir esta ação.";
    return json({error:message},500);
  }
}
