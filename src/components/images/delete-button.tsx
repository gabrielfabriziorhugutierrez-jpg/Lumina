"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteImageAction } from "@/features/images/actions";

export function DeleteImageButton({ imageId }: { imageId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="destructive" disabled={pending}
      onClick={() => { if (confirm("¿Eliminar esta imagen definitivamente?")) start(async () => { await deleteImageAction(imageId); }); }}
    >
      <Trash2 aria-hidden /> Eliminar
    </Button>
  );
}
