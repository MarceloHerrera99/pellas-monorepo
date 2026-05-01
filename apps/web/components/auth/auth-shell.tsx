import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck, Sparkles, Waypoints } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  children: ReactNode;
  title: string;
  description: string;
};

const rails = [
  {
    icon: ShieldCheck,
    title: "Clerk-secured access",
    description: "Sesiones individuales y entrada protegida para el dashboard.",
  },
  {
    icon: Waypoints,
    title: "Convex-ready runtime",
    description: "El frontend queda listo para conectar queries, mutations y actions.",
  },
  {
    icon: Sparkles,
    title: "Cyber UX system",
    description: "Superficies oscuras, acentos neon y componentes Shadcn consistentes.",
  },
];

export function AuthShell({
  children,
  title,
  description,
}: AuthShellProps) {
  return (
    <main className="cyber-grid relative min-h-svh overflow-hidden bg-background px-4 py-8 text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(18,247,214,0.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(162,255,77,0.14),transparent_22%)]" />
      <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-6xl gap-8 lg:grid-cols-[minmax(0,1.1fr)_440px]">
        <section className="flex flex-col justify-between rounded-[2rem] border border-white/10 bg-black/20 p-6 shadow-2xl shadow-black/30 backdrop-blur xl:p-8">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <Badge className="border-primary/30 bg-primary/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-primary">
                Neural Access
              </Badge>
              <Link
                href="/"
                className="text-sm text-muted-foreground transition hover:text-foreground"
              >
                Volver
              </Link>
            </div>

            <div className="space-y-4">
              <p className="text-sm uppercase tracking-[0.35em] text-primary/80">
                Pellas knowledge cockpit
              </p>
              <h1 className="max-w-xl text-4xl font-semibold leading-tight text-white sm:text-5xl">
                {title}
              </h1>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                {description}
              </p>
            </div>
          </div>

          <div className="grid gap-3 pt-8">
            {rails.map(({ icon: Icon, title: railTitle, description: copy }) => (
              <div
                key={railTitle}
                className={cn(
                  "flex items-start gap-4 rounded-2xl border px-4 py-4",
                  "border-white/10 bg-white/5 backdrop-blur",
                )}
              >
                <div className="flex size-11 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">{railTitle}</p>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {copy}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-surface flex items-center justify-center rounded-[2rem] p-3 sm:p-6">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-black/35 p-2 backdrop-blur">
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
