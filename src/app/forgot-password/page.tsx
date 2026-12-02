import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/auth-forms";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="mb-2 text-2xl font-semibold">Recupera tu contraseña</h1>
        <p className="mb-6 text-sm text-muted-foreground">Te enviaremos un enlace para crear una nueva.</p>
        <ForgotPasswordForm />
      </Card>
    </div>
  );
}
