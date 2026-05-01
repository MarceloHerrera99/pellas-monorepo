import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight, Bot, DatabaseZap, Files, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const pillars = [
  {
    title: "Chat workspace",
    description: "Consola para conversaciones, historial y respuesta guiada por producto.",
    icon: Bot,
  },
  {
    title: "RAG controls",
    description: "Recuperacion de contexto sobre archivos indexados con rechazo de alucinaciones.",
    icon: DatabaseZap,
  },
  {
    title: "Document coverage",
    description: "PDF, DOCX, TXT, Markdown y CSV preparados para el pipeline de embeddings.",
    icon: Files,
  },
  {
    title: "Secure access",
    description: "Cuentas individuales protegidas con Clerk y listas para trazabilidad en Convex.",
    icon: ShieldCheck,
  },
];

export default async function Home() {
  const { userId } = await auth();

  if (userId) {
    redirect("/dashboard");
  }

  return (
    <main className="cyber-grid relative min-h-svh overflow-hidden bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(18,247,214,0.18),transparent_28%),radial-gradient(circle_at_80%_10%,rgba(255,181,64,0.16),transparent_18%),radial-gradient(circle_at_bottom_right,rgba(162,255,77,0.12),transparent_24%)]" />

      <section className="relative mx-auto flex min-h-[calc(100svh-3rem)] w-full max-w-7xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-full border border-white/10 bg-black/20 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <DatabaseZap className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Pellas Dashboard</p>
              <p className="text-xs uppercase tracking-[0.24em] text-primary/80">
                Clerk + Convex + OpenAI
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SignInButton mode="modal">
              <Button variant="outline" className="border-white/10 bg-white/5">
                Entrar
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button>
                <span className="flex items-center gap-2">
                  Activar cabina
                  <ArrowRight className="size-4" />
                </span>
              </Button>
            </SignUpButton>
          </div>
        </header>

        <section className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_420px]">
          <div className="panel-surface flex flex-col justify-between rounded-[2rem] p-6 sm:p-8">
            <div className="space-y-6">
              <Badge className="w-fit border-primary/25 bg-primary/10 px-3 py-1 text-[0.72rem] uppercase tracking-[0.28em] text-primary">
                Anti-hallucination cockpit
              </Badge>

              <div className="space-y-4">
                <h1 className="max-w-4xl text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl">
                  Un dashboard cibernetico para conversar con tu conocimiento y
                  frenar respuestas sin evidencia.
                </h1>
                <p className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
                  La aplicacion ya refleja el PRD en el frontend: acceso por
                  Clerk, experiencia uniforme con Shadcn, panel de chat,
                  consola RAG y una linea clara cuando el contexto recuperado no
                  alcanza.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {pillars.map(({ title, description, icon: Icon }) => (
                  <div
                    key={title}
                    className="rounded-[1.6rem] border border-white/10 bg-white/5 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </div>
                      <p className="text-sm font-semibold text-white">{title}</p>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      {description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <SignInButton mode="modal">
                <Button size="lg" className="sm:min-w-44">
                  <span className="flex items-center gap-2">
                    Entrar al dashboard
                    <ArrowRight className="size-4" />
                  </span>
                </Button>
              </SignInButton>
              <Button asChild variant="outline" size="lg" className="border-white/10 bg-white/5">
                <Link href="/sign-in">Ir al sign in dedicado</Link>
              </Button>
            </div>
          </div>

          <div className="panel-surface flex flex-col rounded-[2rem] p-5">
            <div className="rounded-[1.7rem] border border-white/10 bg-black/25 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">Live stack</p>
                  <p className="text-sm text-muted-foreground">
                    Lo que ya aterrizamos en la interfaz.
                  </p>
                </div>
                <Badge className="border-lime-400/20 bg-lime-400/10 text-lime-200">
                  Ready
                </Badge>
              </div>

              <div className="mt-5 space-y-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
                    Auth model
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Cuentas individuales con Clerk
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
                    Data plane
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Convex provider montado y listo para queries/actions
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
                    RAG scope
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    PDFs, DOCX, TXT, Markdown y CSV pre cargados
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-300/20 bg-amber-300/8 p-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-amber-100/90">
                    UX rule
                  </p>
                  <p className="mt-2 text-sm leading-7 text-amber-50/90">
                    Si no hay contexto suficiente, la respuesta debe decirlo sin
                    inventar datos.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
