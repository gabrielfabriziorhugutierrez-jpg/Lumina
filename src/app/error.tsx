"use client";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Algo salió mal</h1>
      <p className="mt-2 text-muted-foreground">Ocurrió un error inesperado. Vuelve a intentarlo.</p>
      <Button className="mt-6" onClick={reset}>Reintentar</Button>
    </div>
  );
}
