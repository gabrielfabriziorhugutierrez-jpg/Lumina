"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormMessage } from "@/components/ui/field";
import type { ActionState } from "@/lib/action-state";
import { addCommentAction } from "./actions";

export function CommentForm({ imageId }: { imageId: string }) {
  const [body, setBody] = useState("");
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => { const r = await addCommentAction(imageId, body); setState(r); if (r.ok) setBody(""); });
      }}
    >
      <label htmlFor="comment" className="sr-only">Escribe un comentario</label>
      <Textarea id="comment" rows={2} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escribe un comentario…" />
      <FormMessage state={state && !state.ok ? state : null} />
      <Button type="submit" size="sm" disabled={pending || !body.trim()}>Comentar</Button>
    </form>
  );
}
