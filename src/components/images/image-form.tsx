"use client";
import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field, FormMessage } from "@/components/ui/field";
import { compressImage } from "@/lib/client-image";
import { imageMetaSchema, DOWNLOAD_PERMISSION_LABEL, type ImageMetaValues } from "@/features/images/schemas";
import { updateImageAction } from "@/features/images/actions";
import type { Category } from "@/types";

const MAX_RAW_MB = 25;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

interface Props {
  categories: Category[];
  /** Si se pasa, el formulario edita metadatos; si no, sube una imagen nueva. */
  imageId?: string;
  defaults?: ImageMetaValues;
  previewSrc?: string;
}

export function ImageForm({ categories, imageId, defaults, previewSrc }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(previewSrc ?? null);
  const [state, setState] = useState<{ ok: boolean; error?: string; message?: string } | null>(null);
  const [pending, start] = useTransition();
  const editing = !!imageId;

  const { register, handleSubmit, formState: { errors } } = useForm<ImageMetaValues>({
    resolver: zodResolver(imageMetaSchema),
    defaultValues: defaults ?? { title: "", description: "", categoryId: "", tags: "", downloadPermission: "authenticated" },
  });

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)) return setState({ ok: false, error: "Formato no permitido. Usa JPG, PNG, WebP, GIF o AVIF." });
    if (f.size > MAX_RAW_MB * 1024 * 1024) return setState({ ok: false, error: `El archivo supera ${MAX_RAW_MB} MB.` });
    setState(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  const onSubmit = handleSubmit((values) =>
    start(async () => {
      setState(null);
      if (editing) {
        const r = await updateImageAction(imageId!, values);
        if (r && !r.ok) setState(r);
        return;
      }
      if (!file) return setState({ ok: false, error: "Selecciona una imagen." });
      try {
        const body = new FormData();
        body.set("file", await compressImage(file, MAX_UPLOAD_BYTES));
        Object.entries(values).forEach(([k, v]) => body.set(k, v));
        const res = await fetch("/api/images", { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) return setState({ ok: false, error: json.error ?? "No pudimos publicar la imagen." });
        router.push(`/images/${json.id}`);
      } catch (e) {
        setState({ ok: false, error: e instanceof Error ? e.message : "Error inesperado." });
      }
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 md:grid-cols-2">
      <div>
        {!editing && (
          <input ref={fileRef} id="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={onFile} />
        )}
        <button
          type="button" disabled={editing}
          onClick={() => fileRef.current?.click()}
          className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted text-muted-foreground hover:bg-accent disabled:cursor-default"
          aria-label={editing ? "Vista previa" : "Seleccionar imagen"}
        >
          {preview ? (
            <Image src={preview} alt="Vista previa de la imagen" fill unoptimized className="object-contain" />
          ) : (
            <span className="flex flex-col items-center gap-2 text-sm"><ImagePlus className="size-8" aria-hidden />Elige una imagen (JPG, PNG, WebP, GIF, AVIF)</span>
          )}
        </button>
      </div>

      <div className="space-y-4">
        <Field id="title" label="Título" error={errors.title?.message}>
          <Input id="title" aria-invalid={!!errors.title} {...register("title")} />
        </Field>
        <Field id="description" label="Descripción" error={errors.description?.message}>
          <Textarea id="description" rows={4} aria-invalid={!!errors.description} {...register("description")} />
        </Field>
        <Field id="categoryId" label="Categoría" error={errors.categoryId?.message}>
          <Select id="categoryId" {...register("categoryId")}>
            <option value="">Sin categoría</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field id="tags" label="Etiquetas" hint="Separadas por comas (máx. 10)" error={errors.tags?.message}>
          <Input id="tags" placeholder="paisaje, montaña, amanecer" {...register("tags")} />
        </Field>
        <Field id="downloadPermission" label="¿Quién puede descargar el original?">
          <Select id="downloadPermission" {...register("downloadPermission")}>
            {Object.entries(DOWNLOAD_PERMISSION_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <FormMessage state={state} />
        <Button type="submit" disabled={pending}>{pending ? "Guardando…" : editing ? "Guardar cambios" : "Publicar imagen"}</Button>
      </div>
    </form>
  );
}
