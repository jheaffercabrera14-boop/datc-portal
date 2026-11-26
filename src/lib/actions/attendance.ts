"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { attendanceSchema } from "@/lib/validation";

/** Single-click tagging; upsert keeps one record per student/class/day. RLS limits to the instructor's own classes. */
export async function markAttendance(formData: FormData) {
  const parsed = attendanceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { classId, studentId, status, date } = parsed.data;
  const supabase = createClient();
  await supabase.from("attendance_logs").upsert(
    { class_id: classId, student_id: studentId, status, date },
    { onConflict: "class_id,student_id,date" },
  );
  revalidatePath("/instructor/attendance");
}
