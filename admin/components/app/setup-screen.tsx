import { NumlMark } from "@/components/app/logo";

export function SetupScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-lg">
        <NumlMark />
        <h1 className="mt-3 text-2xl font-medium tracking-tight">Connect Supabase to continue.</h1>
        <p className="mt-2 text-[14px] leading-6 text-muted-foreground">
          This application stores all academic data in Supabase PostgreSQL. Run the schema-only
          <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-[12px]">supabase/asmp.sql</code>
          in the SQL editor (once per project), then add your project URL and anon key to
          <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-[12px]">.env.local</code>.
        </p>
        <ol className="mt-6 grid gap-2 text-[13px] text-muted-foreground">
          <li>1. Create a Supabase project.</li>
          <li>2. Run supabase/asmp.sql in the SQL editor.</li>
          <li>3. Copy .env.example to .env.local and fill in the keys.</li>
          <li>4. Restart the development server.</li>
        </ol>
      </div>
    </div>
  );
}
