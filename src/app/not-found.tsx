import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">No encontramos esa página</h1>
      <p className="mt-2 text-muted-foreground">Puede que se haya movido o eliminado.</p>
      <Button asChild className="mt-6"><Link href="/">Volver al inicio</Link></Button>
    </div>
  );
}
