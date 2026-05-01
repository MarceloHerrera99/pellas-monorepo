import { SignUp } from "@clerk/nextjs";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell
      title="Activa una cuenta individual."
      description="Crea acceso para entrar a la experiencia cibernetica de chat y RAG con seguridad basada en Clerk."
    >
      <SignUp />
    </AuthShell>
  );
}
