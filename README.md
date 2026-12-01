# Adentra

Painel demonstrativo de recrutamento e seleção com perfis de acesso, pipeline de candidaturas, critérios explícitos e revisão humana.

## Requisitos

- Node.js 22.13 ou superior
- Um banco Cloudflare D1 e um bucket Cloudflare R2
- Um Worker Cloudflare para o gateway privado de dados
- Variáveis de ambiente configuradas no Netlify

## Desenvolvimento e build

```bash
npm install
npm run dev
npm run lint
npx tsc --noEmit
NITRO_PRESET=netlify npm run build
```

O build gera os arquivos estáticos em `dist` e a função SSR em `.netlify/v1/functions`. O projeto usa Vinext com Nitro no preset Netlify.

## Cloudflare

O gateway em `cloudflare/worker.mjs` usa os bindings `DB` (D1), `RESUMES` (R2) e o segredo `ADENTRA_GATEWAY_SECRET`. O arquivo `wrangler.toml` aponta para os recursos de produção do Adentra. O D1 desta conta já recebeu a migração `cloudflare/migrations/0001_init.sql`.

```bash
npx wrangler secret put ADENTRA_GATEWAY_SECRET
npx wrangler deploy
```

O bucket guarda PDFs de currículo enviados durante a demonstração. Não publique o Worker antes de definir o segredo acima. O deploy do Worker e do site fica para a próxima etapa; hoje o código será apenas versionado no GitHub.

Configure no Netlify, com escopo de Functions e Builds:

| Variável | Uso |
| --- | --- |
| `ADENTRA_LOGIN_PASSWORD` | Senha comum aos perfis de demonstração |
| `ADENTRA_SESSION_SECRET` | Chave aleatória com pelo menos 32 caracteres para assinar sessões |
| `ADENTRA_GATEWAY_URL` | URL pública do Worker de dados, sem barra final |
| `ADENTRA_GATEWAY_SECRET` | Mesmo segredo privado configurado no Worker |

Não grave valores reais dessas variáveis no GitHub. Use `.env.example` apenas como referência local.

## Perfis demonstrativos

Na tela de entrada, selecione Camila Duarte (administradora), Marina Lopes (recrutadora) ou Paula Nascimento (gestora). Cada perfil preenche um e-mail fictício e a senha fica mascarada. Os dados do ambiente são fictícios.

## Segurança e publicação

- Senhas e segredos ficam em variáveis privadas do Netlify e do Cloudflare.
- Rotas internas exigem sessão assinada; a página pública de candidatura recebe somente os dados publicados da vaga.
- O gateway de dados exige segredo e limita operações e tamanho de payload.
- O plugin `@netlify/plugin-csp-nonce` aplica uma CSP por requisição e bloqueia o selo injetado sem nonce.
- A publicação deve ocorrer somente depois de configurar D1/R2, segredos e a conexão do repositório.

Desenvolvido por LMX Soluções Digitais/Segundo Almeida.
