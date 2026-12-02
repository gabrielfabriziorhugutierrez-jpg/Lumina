import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/auth-forms";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="mb-6 text-2xl font-semibold">Crea tu cuenta</h1>
        <RegisterForm />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta? <Link href="/login" className="text-primary hover:underline">Inicia sesión</Link>
        </p>
      </Card>
    </div>
  );
}
