import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** POST /api/images/:id/view — incrementa visualizaciones (RPC security definer). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  const supabase = await createClient();
  await supabase.rpc("register_view", { p_image_id: id });
  return new NextResponse(null, { status: 204 });
}
