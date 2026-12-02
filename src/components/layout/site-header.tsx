import Link from "next/link";
import { Aperture, Bookmark, Heart, LogOut, Search, Shield, Upload, User } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth";
import { signOutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "./theme-toggle";
import { ROLE } from "@/types";

export async function SiteHeader() {
  const profile = await getCurrentProfile();
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4">
        <Link href="/" className="mr-2 flex items-center gap-2 text-lg font-semibold">
          <Aperture className="size-6 text-primary" aria-hidden /> Lumina
        </Link>
        <form action="/explore" role="search" className="hidden flex-1 md:block md:max-w-xl">
          <label htmlFor="header-q" className="sr-only">Buscar imágenes</label>
          <Input id="header-q" name="q" type="search" placeholder="Buscar imágenes, etiquetas…" className="rounded-full" />
        </form>
        <nav aria-label="Principal" className="ml-auto flex items-center gap-1">
          <Button asChild variant="ghost" size="icon" className="md:hidden"><Link href="/explore" aria-label="Buscar"><Search aria-hidden /></Link></Button>
          <Button asChild variant="ghost" className="hidden sm:inline-flex"><Link href="/explore">Explorar</Link></Button>
          {profile ? (
            <>
              <Button asChild size="sm" className="mx-1"><Link href="/upload"><Upload aria-hidden /> Subir</Link></Button>
              <Button asChild variant="ghost" size="icon"><Link href="/favorites" aria-label="Favoritos"><Heart aria-hidden /></Link></Button>
              <Button asChild variant="ghost" size="icon"><Link href="/collections" aria-label="Colecciones"><Bookmark aria-hidden /></Link></Button>
              {profile.role_id >= ROLE.moderator && (
                <Button asChild variant="ghost" size="icon"><Link href="/admin" aria-label="Administración"><Shield aria-hidden /></Link></Button>
              )}
              <Button asChild variant="ghost" size="icon"><Link href="/profile" aria-label="Mi perfil"><User aria-hidden /></Link></Button>
              <form action={signOutAction}>
                <Button variant="ghost" size="icon" type="submit" aria-label="Cerrar sesión"><LogOut aria-hidden /></Button>
              </form>
            </>
          ) : (
            <>
              <Button asChild variant="ghost"><Link href="/login">Iniciar sesión</Link></Button>
              <Button asChild><Link href="/register">Crear cuenta</Link></Button>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
