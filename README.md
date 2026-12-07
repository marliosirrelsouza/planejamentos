# Movimento na Infância

Planejamento de Educação Física na Educação Infantil, alinhado à BNCC. React + TypeScript + Supabase, instalável como app (PWA) no celular e no Mac.

## Funcionalidades
Dashboard, banco de atividades com busca inteligente e filtros, objetivos da BNCC vinculados às atividades, planejamento diário/semanal/mensal-quinzenal, relatórios e pareceres, registro quinzenal, calendário, favoritos, turmas e configurações. Exporta PDF e Word (.docx) no formato da rede. Login por e-mail e senha; os dados ficam na conta e sincronizam entre aparelhos.

## Começando
```bash
npm install
cp .env.example .env     # preencha com a URL e a chave anon do Supabase
npm run dev              # http://localhost:5173
```
Antes: execute `supabase/migrations/0001_schema.sql` no seu projeto (veja `supabase/README.md`).

No primeiro acesso, escolha **Carregar dados iniciais** (277 objetivos, 44 atividades, planejamentos quinzenais, registro e relatório de importação vindos das suas planilhas e documentos) ou **Começar do zero**. Backups do app antigo (.json) também podem ser importados em Configurações.

## Scripts
- `npm run typecheck`, `npm test` (vitest), `npm run build`, `npm run preview`
- `npm run e2e`: teste no navegador com Supabase simulado (precisa de `npm run preview` rodando e Playwright; veja `e2e/`)

## Publicar
`npm run build` gera `dist/`. Hospede em Netlify, Vercel ou GitHub Pages (as rotas usam `#`, então não precisa de configuração extra). Defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no serviço de hospedagem. O endereço precisa ser https para instalar como app: iPhone (Safari, Compartilhar, Adicionar à Tela de Início), Android (Chrome, Instalar aplicativo), Mac (Safari 17, Arquivo, Adicionar ao Dock).

## Estrutura
- `src/lib`: tipos, regras de domínio, busca, conversão de dados antigos (`legacy.ts`), autenticação e camada de dados (`store.tsx`)
- `src/pages`, `src/components`: telas
- `src/export`: geração de PDF e Word
- `supabase/migrations`: schema, índices e RLS

## Regras de dados
Códigos BNCC nunca são inventados: o campo fica vazio até você preencher. O texto original das planilhas é preservado em cada objetivo. Planejamentos guardam uma cópia das atividades usadas, então editar o banco não altera planos antigos.
