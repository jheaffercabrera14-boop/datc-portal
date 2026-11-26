import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { billingSchema } from "@/lib/validation";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET(req: NextRequest) {
  await requireProfile(["ADMIN"]);
  const q = req.nextUrl.searchParams;
  const parsed = billingSchema.safeParse({ schoolYear: q.get("sy"), semester: q.get("sem") });
  if (!parsed.success) return NextResponse.json({ error: "Invalid period." }, { status: 400 });

  const { data } = await createClient().from("enrollments")
    .select("profiles(full_name, id_number, subsidy_program), classes(courses(code, title, units, tuition_fee))")
    .eq("school_year", parsed.data.schoolYear).eq("semester", parsed.data.semester)
    .eq("status", "ENROLLED").eq("subsidy_tagged", true);
  const rows = (data ?? []) as unknown as { profiles: { full_name: string; id_number: string | null; subsidy_program: string | null }; classes: { courses: { code: string; title: string; units: number; tuition_fee: number } } }[];

  const header = ["ID Number", "Student Name", "Program", "Course Code", "Course Title", "Units", "Subsidy Amount (PHP)"];
  const lines = rows.map((r) => [r.profiles.id_number, r.profiles.full_name, r.profiles.subsidy_program, r.classes.courses.code, r.classes.courses.title, r.classes.courses.units, r.classes.courses.tuition_fee].map(esc).join(","));
  const total = rows.reduce((n, r) => n + Number(r.classes.courses.tuition_fee), 0);
  const csv = [header.map(esc).join(","), ...lines, `"","","","","","TOTAL",${total.toFixed(2)}`].join("\r\n");

  return new NextResponse("\uFEFF" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="DATC-liquidation-${parsed.data.schoolYear}-${parsed.data.semester}.csv"` },
  });
}
