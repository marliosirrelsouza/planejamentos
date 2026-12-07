# Supabase

1. Crie um projeto em https://supabase.com (plano gratuito basta).
2. Em **SQL Editor**, cole e execute `migrations/0001_schema.sql`. Ele cria as tabelas e ativa a segurança por linha (RLS): cada professor só enxerga e altera os próprios dados.
3. Em **Authentication > Providers**, deixe "Email" ativo. Se quiser entrar logo após criar a conta, desative "Confirm email"; senão o app pede a confirmação pelo e-mail.
4. Em **Authentication > URL Configuration**, coloque o endereço onde o app ficará publicado em "Site URL" (usado na recuperação de senha).
5. Em **Project Settings > API**, copie a *Project URL* e a chave *anon public* para o arquivo `.env` (veja `.env.example`). Nunca use a chave `service_role` no app.
