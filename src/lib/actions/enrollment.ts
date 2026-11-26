"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { enrollSchema } from "@/lib/validation";

export async function enrollInClasses(formData: FormData) {
  const parsed = enrollSchema.safeParse({ classIds: formData.getAll("classId") });
  if (!parsed.success) redirect(`/student/enroll?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid selection.")}`);

  const supabase = createClient();
  const failures: string[] = [];
  let ok = 0;
  for (const id of parsed.data.classIds) {
    // enroll_student() is atomic: prerequisites, slot lock, subsidy tagging.
    const { data, error } = await supabase.rpc("enroll_student", { p_class: id });
    if (error) failures.push(error.message);
    else if (data !== "OK") failures.push(String(data));
    else ok++;
  }
  revalidatePath("/student", "layout");
  const q = new URLSearchParams({ ok: String(ok) });
  if (failures.length) q.set("error", failures.join(" | "));
  redirect(`/student/enroll?${q}`);
}

export async function cancelEnrollment(formData: FormData) {
  const id = String(formData.get("enrollmentId") ?? "");
  await createClient().rpc("cancel_enrollment", { p_enrollment: id });
  revalidatePath("/student", "layout");
}
