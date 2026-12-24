import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Good Health Medical Store";
  const ws = wb.addWorksheet("Medicine Inventory Template");

  ws.columns = [
    { header: "sku", key: "sku", width: 14 },
    { header: "name", key: "name", width: 28 },
    { header: "generic_name", key: "generic_name", width: 32 },
    { header: "manufacturer", key: "manufacturer", width: 26 },
    { header: "category", key: "category", width: 24 },
    { header: "pack_size", key: "pack_size", width: 20 },
    { header: "mrp", key: "mrp", width: 12 },
    { header: "ptr", key: "ptr", width: 12 },
    { header: "ptc", key: "ptc", width: 12 },
    { header: "quantity", key: "quantity", width: 12 },
    { header: "is_prescription_required", key: "is_prescription_required", width: 24 },
    { header: "is_featured", key: "is_featured", width: 14 },
    { header: "is_public", key: "is_public", width: 12 },
    { header: "description", key: "description", width: 34 },
  ];

  // Style header row
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF087F5B" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "center" };
  headerRow.height = 24;

  ws.addRow({
    sku: "GHM-101",
    name: "Crocin Advance 500",
    generic_name: "Paracetamol (500mg)",
    manufacturer: "GlaxoSmithKline",
    category: "Analgesics & Fever",
    pack_size: "Strip of 20 Tablets",
    mrp: 24.5,
    ptr: 17.5,
    ptc: 19.6,
    quantity: 60,
    is_prescription_required: "no",
    is_featured: "no",
    is_public: "yes",
    description: "Fast-release paracetamol tablet pack",
  });

  ws.addRow({
    sku: "GHM-102",
    name: "Pantocid 40 Tablet",
    generic_name: "Pantoprazole (40mg)",
    manufacturer: "Sun Pharmaceutical",
    category: "Gastrointestinal",
    pack_size: "Strip of 15 Tablets",
    mrp: 165.0,
    ptr: 117.8,
    ptc: 132.0,
    quantity: 8,
    is_prescription_required: "yes",
    is_featured: "no",
    is_public: "yes",
    description: "Prescription proton-pump inhibitor strip",
  });

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="good-health-medicine-template.xlsx"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
