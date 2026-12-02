import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth/auth-forms";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function ResetPasswordPage() {
  await requireUser("/reset-password");
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="mb-6 text-2xl font-semibold">Crea una nueva contraseña</h1>
        <ResetPasswordForm />
      </Card>
    </div>
  );
}
