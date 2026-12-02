import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/features/auth/auth-forms";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="mb-6 text-2xl font-semibold">Bienvenido de nuevo</h1>
        <LoginForm next={next} />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          ¿No tienes cuenta? <Link href="/register" className="text-primary hover:underline">Regístrate</Link>
        </p>
      </Card>
    </div>
  );
}
