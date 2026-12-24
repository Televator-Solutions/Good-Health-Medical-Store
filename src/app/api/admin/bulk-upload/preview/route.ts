import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export const runtime = "nodejs";

const REQUIRED_COLUMNS = [
  "name",
  "generic_name",
  "manufacturer",
  "mrp",
  "quantity",
] as const;

export interface ParsedBulkRow {
  rowNumber: number;
  status: "valid" | "duplicate" | "invalid";
  errors: string[];
  existingId?: number;
  data: {
    sku: string | null;
    name: string;
    generic_name: string;
    manufacturer: string;
    category: string;
    pack_size: string | null;
    mrp: number;
    ptr: number | null;
    ptc: number | null;
    quantity: number;
    is_prescription_required: boolean;
    is_featured: boolean;
    is_public: boolean;
    description: string | null;
  };
}

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s\-/]+/g, "_");
}

function parseBool(value: unknown, fallback = false): boolean {
  const s = String(value ?? "").trim().toLowerCase();
  if (!s) return fallback;
  return ["1", "true", "yes", "y"].includes(s);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function extractRawRowsFromCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const clean = text.replace(/^\uFEFF/, "");
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = parseCsvLine(lines[0]!).map(normalizeHeader);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]!);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? "";
    });
    rows.push(obj);
  }
  return { headers, rows };
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && "text" in val && typeof (val as { text: unknown }).text === "string") {
    return (val as { text: string }).text.trim();
  }
  if (typeof val === "object" && "result" in val) {
    return String((val as { result: unknown }).result ?? "").trim();
  }
  return String(val).trim();
}

export async function POST(req: Request) {
  const auth = await requireApiAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please upload an .xlsx or .csv file." }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File exceeds 5 MB limit." }, { status: 400 });
    }

    const lower = file.name.toLowerCase();
    let headers: string[] = [];
    let rawRows: Record<string, string>[] = [];

    const buffer = Buffer.from(await file.arrayBuffer());
    if (lower.endsWith(".csv")) {
      const parsed = extractRawRowsFromCsv(buffer.toString("utf8"));
      headers = parsed.headers;
      rawRows = parsed.rows;
    } else if (lower.endsWith(".xlsx")) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buffer as unknown as ArrayBuffer);
      const ws = wb.worksheets[0];
      if (!ws) {
        return NextResponse.json({ error: "Workbook contains no sheets." }, { status: 400 });
      }
      const headerRow = ws.getRow(1);
      const headerMap = new Map<number, string>();
      headerRow.eachCell((cell, colNumber) => {
        const h = normalizeHeader(cellToString(cell.value));
        if (h) {
          headerMap.set(colNumber, h);
          headers.push(h);
        }
      });

      ws.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const obj: Record<string, string> = {};
        let hasAnyValue = false;
        headerMap.forEach((h, colNumber) => {
          const val = cellToString(row.getCell(colNumber).value);
          obj[h] = val;
          if (val) hasAnyValue = true;
        });
        if (hasAnyValue) rawRows.push(obj);
      });
    } else {
      return NextResponse.json(
        { error: "Only .xlsx and .csv files are supported." },
        { status: 400 }
      );
    }

    const missingCols = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
    if (missingCols.length > 0) {
      return NextResponse.json(
        {
          error: `Missing required column(s): ${missingCols.join(", ")}. Download the sample template to verify column names.`,
        },
        { status: 400 }
      );
    }

    if (rawRows.length === 0) {
      return NextResponse.json({ error: "The uploaded file has no data rows." }, { status: 400 });
    }
    if (rawRows.length > 1000) {
      return NextResponse.json({ error: "Maximum 1,000 rows per import batch." }, { status: 400 });
    }

    const { rows: existingList } = await dbQuery<{
      id: number;
      sku: string | null;
      name: string;
      manufacturer: string;
    }>("SELECT id, sku, name, manufacturer FROM medicines");

    const bySku = new Map<string, number>();
    const byNameMfg = new Map<string, number>();
    for (const ex of existingList) {
      if (ex.sku) bySku.set(ex.sku.toLowerCase(), Number(ex.id));
      byNameMfg.set(`${ex.name.toLowerCase()}||${ex.manufacturer.toLowerCase()}`, Number(ex.id));
    }

    const seenSkusInFile = new Set<string>();
    const seenNamesInFile = new Set<string>();

    const preview: ParsedBulkRow[] = rawRows.map((row, idx) => {
      const rowNumber = idx + 2;
      const errors: string[] = [];
      const sku = row.sku?.trim() || null;
      const name = row.name?.trim() || "";
      const generic_name = row.generic_name?.trim() || "";
      const manufacturer = row.manufacturer?.trim() || "";
      const category = row.category?.trim() || "Vitamins & Supplements";
      const pack_size = row.pack_size?.trim() || null;
      const mrp = Number(row.mrp);
      const ptr = row.ptr?.trim() ? Number(row.ptr) : null;
      const ptc = row.ptc?.trim() ? Number(row.ptc) : null;
      const quantity = Number(row.quantity);

      if (!name || name.length < 2) errors.push("Name is required (min 2 chars).");
      if (!generic_name || generic_name.length < 2) errors.push("Salt / Generic name is required.");
      if (!manufacturer || manufacturer.length < 2) errors.push("Manufacturer is required.");
      if (!Number.isFinite(mrp) || mrp < 0) errors.push("MRP must be a valid non-negative number.");
      if (ptr !== null && (!Number.isFinite(ptr) || ptr < 0)) errors.push("PTR must be a non-negative number.");
      if (ptc !== null && (!Number.isFinite(ptc) || ptc < 0)) errors.push("PTC must be a non-negative number.");
      if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity < 0) {
        errors.push("Quantity must be a whole number >= 0.");
      }

      if (sku) {
        if (seenSkusInFile.has(sku.toLowerCase())) {
          errors.push(`Duplicate SKU "${sku}" inside this file.`);
        }
        seenSkusInFile.add(sku.toLowerCase());
      }
      const key = `${name.toLowerCase()}||${manufacturer.toLowerCase()}`;
      if (name && manufacturer) {
        if (seenNamesInFile.has(key)) {
          errors.push("Duplicate medicine name + manufacturer inside this file.");
        }
        seenNamesInFile.add(key);
      }

      let existingId: number | undefined;
      if (sku && bySku.has(sku.toLowerCase())) {
        existingId = bySku.get(sku.toLowerCase());
      } else if (name && manufacturer && byNameMfg.has(key)) {
        existingId = byNameMfg.get(key);
      }

      const status: ParsedBulkRow["status"] =
        errors.length > 0 ? "invalid" : existingId ? "duplicate" : "valid";

      return {
        rowNumber,
        status,
        errors,
        existingId,
        data: {
          sku,
          name,
          generic_name,
          manufacturer,
          category,
          pack_size,
          mrp: Number.isFinite(mrp) ? mrp : 0,
          ptr: ptr !== null && Number.isFinite(ptr) ? ptr : null,
          ptc: ptc !== null && Number.isFinite(ptc) ? ptc : null,
          quantity: Number.isFinite(quantity) ? Math.max(0, Math.round(quantity)) : 0,
          is_prescription_required: parseBool(row.is_prescription_required, false),
          is_featured: parseBool(row.is_featured, false),
          is_public: parseBool(row.is_public, true),
          description: row.description?.trim() || null,
        },
      };
    });

    return NextResponse.json({
      filename: file.name,
      summary: {
        total: preview.length,
        valid: preview.filter((r) => r.status === "valid").length,
        duplicates: preview.filter((r) => r.status === "duplicate").length,
        invalid: preview.filter((r) => r.status === "invalid").length,
      },
      rows: preview,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to parse uploaded file. Ensure it is a valid .xlsx or .csv file." },
      { status: 400 }
    );
  }
}
