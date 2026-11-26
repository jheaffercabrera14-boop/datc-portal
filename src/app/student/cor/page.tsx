import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CURRENT_TERM } from "@/lib/config";
import { Card, CardContent } from "@/components/ui/card";
import CorClient from "./cor-client";

type Row = { subsidy_tagged: boolean; classes: { room: string | null; schedule_days: string | null; schedule_time: string | null; courses: { code: string; title: string; units: number } } };

export default async function CorPage() {
  const profile = await requireProfile(["STUDENT"]);
  const { data } = await createClient().from("enrollments")
    .select("subsidy_tagged, classes(room, schedule_days, schedule_time, courses(code, title, units))")
    .eq("student_id", profile.id).eq("status", "ENROLLED")
    .eq("school_year", CURRENT_TERM.schoolYear).eq("semester", CURRENT_TERM.semester);
  const rows = (data ?? []) as unknown as Row[];

  const cor = {
    student: { name: profile.full_name, idNumber: profile.id_number ?? "—", program: profile.subsidy_program },
    term: `${CURRENT_TERM.schoolYear}, ${CURRENT_TERM.semester} Semester`,
    subsidized: rows.some((r) => r.subsidy_tagged),
    lines: rows.map((r) => ({ code: r.classes.courses.code, title: r.classes.courses.title, units: Number(r.classes.courses.units),
      days: r.classes.schedule_days ?? "", time: r.classes.schedule_time ?? "", room: r.classes.room ?? "" })),
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Certificate of Registration</h1>
      {rows.length === 0 ? <p>Enroll in at least one class to generate your registration form.</p> : (
        <Card><CardContent className="space-y-4">
          <p>{cor.lines.length} subject(s) · {cor.lines.reduce((n, l) => n + l.units, 0)} units · {cor.subsidized ? `100% subsidy (${profile.subsidy_program})` : "Self-paid"}</p>
          <CorClient data={cor} />
        </CardContent></Card>)}
    </div>
  );
}
