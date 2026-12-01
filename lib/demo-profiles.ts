export type DemoRole = "admin" | "recruiter" | "manager";

export const DEMO_PROFILES = [
  {
    id: "admin",
    email: "camila@adentra.example",
    name: "Camila Duarte",
    role: "admin",
    title: "Administradora",
    description: "Gestão completa",
    initials: "CD",
  },
  {
    id: "recruiter",
    email: "marina@adentra.example",
    name: "Marina Lopes",
    role: "recruiter",
    title: "Recrutadora",
    description: "Vagas e candidaturas",
    initials: "ML",
  },
  {
    id: "manager",
    email: "paula@adentra.example",
    name: "Paula Nascimento",
    role: "manager",
    title: "Gestora da vaga",
    description: "Vagas atribuídas",
    initials: "PN",
  },
] as const satisfies ReadonlyArray<{
  id: string;
  email: string;
  name: string;
  role: DemoRole;
  title: string;
  description: string;
  initials: string;
}>;

export type DemoProfile = (typeof DEMO_PROFILES)[number];

export function demoProfileByEmail(email: string): DemoProfile | undefined {
  return DEMO_PROFILES.find((profile) => profile.email === email.trim().toLowerCase());
}
