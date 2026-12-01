# Adentra

Painel demonstrativo de recrutamento e seleção com perfis de acesso, pipeline de candidaturas, critérios explícitos e revisão humana. Os dados de demonstração são fictícios.

## Código e execução

Este repositório contém o código-fonte do Site Adentra na versão 18, baseado em Vinext, com armazenamento Cloudflare D1 (`DB`) e R2 (`BUCKET`). O identificador do Site e os bindings estão em `.openai/hosting.json`. A publicação é gerenciada pelo Sites; versionar este código no GitHub não altera o Site publicado.

Requer Node.js 22.13 ou superior. Para instalar e verificar localmente:

```bash
npm ci
npx tsc --noEmit
npm run build
```

O ambiente publicado precisa das variáveis privadas `ADENTRA_LOGIN_PASSWORD` e `ADENTRA_SESSION_SECRET`. A primeira define a senha de acesso aos perfis demonstrativos; a segunda assina os cookies de sessão. Configure os valores no ambiente do Site. Não grave senhas, tokens, segredos ou arquivos `.env` no repositório.

Na tela de entrada, selecione Camila Duarte (administradora), Marina Lopes (recrutadora) ou Paula Nascimento (gestora), e digite a senha. O servidor valida a senha com `ADENTRA_LOGIN_PASSWORD`; o navegador não recebe seu valor pelo código-fonte.

As instruções anteriores deste README descreviam uma migração planejada para Netlify e um Worker de dados separado. Esses componentes não fazem parte deste checkout do Sites e exigem trabalho próprio antes de uso.

Desenvolvido por LMX Soluções Digitais/Segundo Almeida.
