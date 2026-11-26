import { createClient } from "@/lib/supabase/server";
import { CURRENT_TERM } from "@/lib/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminOverview() {
  const supabase = createClient();
  const { data } = await supabase.from("enrollments")
    .select("student_id, subsidy_tagged, classes(courses(code, title))")
    .eq("school_year", CURRENT_TERM.schoolYear).eq("semester", CURRENT_TERM.semester).eq("status", "ENROLLED");
  const rows = (data ?? []) as unknown as { student_id: string; subsidy_tagged: boolean; classes: { courses: { code: string; title: string } } }[];

  const students = new Set(rows.map((r) => r.student_id));
  const subsidized = new Set(rows.filter((r) => r.subsidy_tagged).map((r) => r.student_id));
  const byCourse = new Map<string, number>();
  for (const r of rows) { const k = `${r.classes.courses.code} · ${r.classes.courses.title}`; byCourse.set(k, (byCourse.get(k) ?? 0) + 1); }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Registrar overview · {CURRENT_TERM.schoolYear}, {CURRENT_TERM.semester} semester</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent><p className="text-3xl font-semibold">{students.size}</p><p className="text-sm">Enrolled students</p></CardContent></Card>
        <Card><CardContent><p className="text-3xl font-semibold">{subsidized.size}</p><p className="text-sm">Subsidy-tagged students</p></CardContent></Card>
        <Card><CardContent><p className="text-3xl font-semibold">{byCourse.size}</p><p className="text-sm">Active cohorts</p></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>Enrollment by course</CardTitle></CardHeader>
        <CardContent>
          {byCourse.size === 0 ? <p>No enrollments recorded for this term.</p> : (
            <ul className="space-y-2">{[...byCourse].sort((a, b) => b[1] - a[1]).map(([k, n]) => (
              <li key={k} className="flex items-center gap-3 text-sm"><span className="w-72 truncate">{k}</span>
                <span className="h-3 rounded bg-leaf" style={{ width: `${(n / Math.max(...byCourse.values())) * 240}px` }} /> {n}</li>))}</ul>)}
        </CardContent></Card>
    </div>
  );
}
