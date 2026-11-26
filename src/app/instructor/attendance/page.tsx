import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CURRENT_TERM } from "@/lib/config";
import { markAttendance } from "@/lib/actions/attendance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATUSES = [
  { v: "PRESENT", label: "Present", on: "bg-forest text-white" },
  { v: "ABSENT", label: "Absent", on: "bg-rose text-white" },
  { v: "LATE", label: "Late", on: "bg-leaf text-white" },
  { v: "EXCUSED", label: "Excused", on: "bg-straw text-forest" },
] as const;

export default async function AttendancePage({ searchParams }: { searchParams: { classId?: string; date?: string } }) {
  const profile = await requireProfile(["INSTRUCTOR"]);
  const supabase = createClient();
  const date = searchParams.date ?? new Date().toISOString().slice(0, 10); // automated date stamp

  const { data: cls } = await supabase.from("classes").select("id, courses(code, title)")
    .eq("instructor_id", profile.id).eq("school_year", CURRENT_TERM.schoolYear).eq("semester", CURRENT_TERM.semester);
  const classes = (cls ?? []) as unknown as { id: string; courses: { code: string; title: string } }[];
  const classId = searchParams.classId ?? classes[0]?.id;

  let roster: { student_id: string; profiles: { full_name: string; id_number: string | null } }[] = [];
  const today = new Map<string, string>();
  const totals = new Map<string, { attended: number; all: number }>();
  if (classId) {
    const [{ data: r }, { data: logs }] = await Promise.all([
      supabase.from("enrollments").select("student_id, profiles(full_name, id_number)").eq("class_id", classId).eq("status", "ENROLLED"),
      supabase.from("attendance_logs").select("student_id, status, date").eq("class_id", classId),
    ]);
    roster = ((r ?? []) as unknown as typeof roster).sort((a, b) => a.profiles.full_name.localeCompare(b.profiles.full_name));
    for (const l of logs ?? []) {
      if (l.date === date) today.set(l.student_id, l.status);
      const t = totals.get(l.student_id) ?? { attended: 0, all: 0 };
      t.all++; if (l.status !== "ABSENT") t.attended++; // PRESENT, LATE, EXCUSED count as attended
      totals.set(l.student_id, t);
    }
  }
  const pct = (id: string) => { const t = totals.get(id); return t && t.all ? Math.round((t.attended / t.all) * 100) : null; };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Attendance sheet</h1>
      <form className="flex flex-wrap items-end gap-4" method="get">
        <label className="text-sm">Class
          <select name="classId" defaultValue={classId} className="mt-1 block h-10 rounded-md border border-forest/30 bg-white px-3">
            {classes.map((c) => <option key={c.id} value={c.id}>{c.courses.code} · {c.courses.title}</option>)}
          </select></label>
        <label className="text-sm">Date
          <input type="date" name="date" defaultValue={date} className="mt-1 block h-10 rounded-md border border-forest/30 bg-white px-3" /></label>
        <button className="h-10 rounded-md bg-forest px-4 text-sm text-white">Open sheet</button>
      </form>

      {classId && (
        <Card>
          <CardHeader><CardTitle>{roster.length} students · {date}</CardTitle></CardHeader>
          <CardContent>
            {roster.length === 0 ? <p>No students are enrolled in this class yet.</p> : (
              <table className="w-full text-sm">
                <thead><tr className="text-left"><th className="py-2">Student</th><th>Mark today</th><th className="text-right">Attendance rate</th></tr></thead>
                <tbody>{roster.map((s) => (
                  <tr key={s.student_id} className="border-t border-forest/10">
                    <td className="py-2">{s.profiles.full_name}<span className="block text-xs">{s.profiles.id_number}</span></td>
                    <td>
                      <form action={markAttendance} className="flex gap-1">
                        <input type="hidden" name="classId" value={classId} />
                        <input type="hidden" name="studentId" value={s.student_id} />
                        <input type="hidden" name="date" value={date} />
                        {STATUSES.map((st) => (
                          <button key={st.v} name="status" value={st.v}
                            className={`rounded px-3 py-1 ${today.get(s.student_id) === st.v ? st.on : "border border-forest/25 hover:bg-straw/60"}`}>{st.label}</button>))}
                      </form>
                    </td>
                    <td className={`text-right ${(pct(s.student_id) ?? 100) < 80 ? "text-rose" : ""}`}>{pct(s.student_id) === null ? "—" : `${pct(s.student_id)}%`}</td>
                  </tr>))}</tbody>
              </table>)}
          </CardContent>
        </Card>)}
    </div>
  );
}
