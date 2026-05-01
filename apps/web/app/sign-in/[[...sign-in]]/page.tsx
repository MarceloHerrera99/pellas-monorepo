import { SignIn } from "@clerk/nextjs";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell
      title="Accede a la cabina de conocimiento."
      description="Inicia sesion para entrar al dashboard protegido y continuar la integracion de chat y RAG sobre Convex."
    >
      <SignIn />
    </AuthShell>
  );
}
