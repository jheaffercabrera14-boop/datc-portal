import { BookOpen, CalendarDays, CheckCircle2, BadgeCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CURRENT_TERM } from "@/lib/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Row = { id: string; subsidy_tagged: boolean; classes: { id: string; room: string | null; schedule_days: string | null; schedule_time: string | null; courses: { code: string; title: string; units: number } } };

export default async function StudentDashboard() {
  const profile = await requireProfile(["STUDENT"]);
  const supabase = createClient();
  const { data } = await supabase.from("enrollments")
    .select("id, subsidy_tagged, classes(id, room, schedule_days, schedule_time, courses(code, title, units))")
    .eq("student_id", profile.id).eq("status", "ENROLLED")
    .eq("school_year", CURRENT_TERM.schoolYear).eq("semester", CURRENT_TERM.semester);
  const rows = (data ?? []) as unknown as Row[];

  const { data: logs } = await supabase.from("attendance_logs").select("status").eq("student_id", profile.id);
  const total = logs?.length ?? 0;
  const attended = logs?.filter((l) => l.status !== "ABSENT").length ?? 0;
  const pct = total ? Math.round((attended / total) * 100) : null;
  const subsidized = rows.some((r) => r.subsidy_tagged);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Welcome, {profile.full_name}</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="flex items-center gap-4"><BookOpen className="h-8 w-8 text-leaf" aria-hidden />
          <div><p className="text-3xl font-semibold">{rows.length}</p><p className="text-sm">Enrolled subjects</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-4"><CheckCircle2 className="h-8 w-8 text-leaf" aria-hidden />
          <div><p className="text-3xl font-semibold">{pct === null ? "—" : `${pct}%`}</p><p className="text-sm">Attendance</p></div></CardContent></Card>
        <Card className={subsidized ? "bg-straw" : ""}><CardContent className="flex items-center gap-4"><BadgeCheck className="h-8 w-8 text-forest" aria-hidden />
          <div><p className="font-semibold">{subsidized ? "100% covered" : "No subsidy tagged"}</p><p className="text-sm">{profile.subsidy_program ?? "Regular enrollment"}</p></div></CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><CalendarDays className="h-5 w-5" aria-hidden /> Class schedule</CardTitle></CardHeader>
        <CardContent>
          {rows.length === 0 ? <p>You have no enrolled subjects this term. Open Enrollment to pick your classes.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left"><th className="py-2">Subject</th><th>Days</th><th>Time</th><th>Room</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id} className="border-t border-forest/10">
                  <td className="py-2">{r.classes.courses.code} · {r.classes.courses.title}</td>
                  <td>{r.classes.schedule_days}</td><td>{r.classes.schedule_time}</td><td>{r.classes.room}</td>
                </tr>))}</tbody>
            </table>)}
        </CardContent>
      </Card>
    </div>
  );
}
