# Adentra

Painel demonstrativo de recrutamento e seleção, com vagas públicas, formulário de candidatura, perfis internos, avaliações e histórico. Os dados iniciais são fictícios.

## Execução e deploy

O aplicativo usa Next.js 16, Netlify Database (Postgres) e Netlify Blobs. Requer Node.js 22.13 ou superior.

```bash
npm ci
npx tsc --noEmit
npm run build
```

O deploy na Netlify usa `netlify.toml`. As migrações em `netlify/database/migrations` criam as tabelas e restauram os registros demonstrativos do Site anterior. A identidade pessoal do proprietário foi removida do snapshot versionado; o login da Netlify cria o usuário interno quando ele acessa o painel. O snapshot não inclui currículos porque nenhum registro antigo possui anexo.

Configure na Netlify as variáveis privadas `ADENTRA_LOGIN_PASSWORD` e `ADENTRA_SESSION_SECRET` (segredo aleatório com ao menos 32 caracteres). A senha nunca deve estar no repositório. O painel permite os perfis demonstrativos exibidos na tela de entrada; o cookie de sessão é assinado no servidor. A página de cada vaga e a candidatura são públicas.

Para trabalhar localmente com o banco, use `netlify dev` e aplique as migrações com `netlify database migrations apply`.

Desenvolvido por LMX Soluções Digitais/Segundo Almeida.
