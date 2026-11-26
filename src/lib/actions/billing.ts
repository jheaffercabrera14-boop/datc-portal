"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { billingSchema } from "@/lib/validation";

export async function generateBillingReport(formData: FormData) {
  const admin = await requireProfile(["ADMIN"]);
  const parsed = billingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { schoolYear, semester } = parsed.data;

  const supabase = createClient();
  const { data } = await supabase
    .from("enrollments")
    .select("student_id, classes(courses(tuition_fee))")
    .eq("school_year", schoolYear).eq("semester", semester)
    .eq("status", "ENROLLED").eq("subsidy_tagged", true);

  const rows = (data ?? []) as unknown as { student_id: string; classes: { courses: { tuition_fee: number } } }[];
  const students = new Set(rows.map((r) => r.student_id));
  const total = rows.reduce((sum, r) => sum + Number(r.classes?.courses?.tuition_fee ?? 0), 0);

  await supabase.from("government_billing_reports").insert({
    report_period: `${schoolYear} ${semester} Sem`,
    total_students: students.size,
    total_subsidy_claimed: total,
    generated_by: admin.id,
    pdf_url: `/admin/billing/export?sy=${schoolYear}&sem=${semester}&format=csv`,
  });
  revalidatePath("/admin/billing");
}
