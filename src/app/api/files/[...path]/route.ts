import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getMimeFromFilename, resolveSafeUploadPath } from "@/lib/storage";
import { ensureSamplesOnce } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  await ensureSamplesOnce();
  const { path: segments } = await context.params;
  const resolved = resolveSafeUploadPath(segments || []);
  if (!resolved) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const fileBuffer = fs.readFileSync(resolved);
  const filename = path.basename(resolved);
  const mime = getMimeFromFilename(filename);
  const url = new URL(req.url);
  const isDownload = url.searchParams.get("download") === "1";

  const requestedName = url.searchParams.get("name");
  const safeName = (requestedName ? path.basename(requestedName) : filename)
    .replace(/[^\w.\- ()]/g, "_")
    .slice(0, 120);

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
}
