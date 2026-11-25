# School Diary

Aplicação estática com API Node.js hospedada na Vercel e banco PostgreSQL no Supabase.

## Desenvolvimento local

1. Copie `.env.example` para `.env`.
2. Inicie o Supabase local ou configure `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
3. Execute `npm install`.
4. Execute `npm run dev`.

## Migrations

As migrations SQL ficam em `supabase/migrations`. Para aplicá-las em um projeto vinculado:

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

## Deploy

```bash
npx vercel --prod
```