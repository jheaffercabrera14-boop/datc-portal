import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CURRENT_TERM } from "@/lib/config";
import { enrollInClasses, cancelEnrollment } from "@/lib/actions/enrollment";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ClassRow = { id: string; room: string | null; schedule_days: string | null; schedule_time: string | null; max_slots: number; enrolled_slots: number; courses: { id: string; code: string; title: string; units: number } };

export default async function EnrollPage({ searchParams }: { searchParams: { ok?: string; error?: string } }) {
  const profile = await requireProfile(["STUDENT"]);
  const supabase = createClient();

  const [{ data: classes }, { data: mine }, { data: done }, { data: prereqs }] = await Promise.all([
    supabase.from("classes").select("id, room, schedule_days, schedule_time, max_slots, enrolled_slots, courses(id, code, title, units)")
      .eq("school_year", CURRENT_TERM.schoolYear).eq("semester", CURRENT_TERM.semester).order("id"),
    supabase.from("enrollments").select("id, class_id").eq("student_id", profile.id).eq("status", "ENROLLED"),
    supabase.from("course_completions").select("course_id").eq("student_id", profile.id),
    supabase.from("course_prerequisites").select("course_id, courses!course_prerequisites_prerequisite_id_fkey(id, code)"),
  ]);

  const enrolled = new Map((mine ?? []).map((e) => [e.class_id, e.id]));
  const completed = new Set((done ?? []).map((d) => d.course_id));
  const missing = new Map<string, string[]>();
  for (const p of (prereqs ?? []) as unknown as { course_id: string; courses: { id: string; code: string } }[]) {
    if (!completed.has(p.courses.id)) missing.set(p.course_id, [...(missing.get(p.course_id) ?? []), p.courses.code]);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Enrollment · {CURRENT_TERM.schoolYear}, {CURRENT_TERM.semester} semester</h1>
      {searchParams.ok && <p role="status" className="rounded-md bg-leaf/15 p-3 text-sm">Enrolled in {searchParams.ok} class(es).{profile.subsidy_program ? " Government subsidy applied at 100%." : ""}</p>}
      {searchParams.error && <p role="alert" className="rounded-md bg-rose/10 p-3 text-sm text-rose">{searchParams.error}</p>}

      <form action={enrollInClasses}>
        <Card>
          <CardHeader><CardTitle>Available classes</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {((classes ?? []) as unknown as ClassRow[]).map((c) => {
              const left = c.max_slots - c.enrolled_slots;
              const need = missing.get(c.courses.id);
              const enrolledId = enrolled.get(c.id);
              const blocked = !!enrolledId || left <= 0 || !!need;
              return (
                <label key={c.id} className={`flex items-center gap-4 rounded-md border border-forest/15 p-3 ${blocked ? "bg-paper opacity-70" : "hover:bg-straw/40"}`}>
                  <input type="checkbox" name="classId" value={c.id} disabled={blocked} className="h-4 w-4 accent-forest" />
                  <div className="flex-1">
                    <p className="font-medium">{c.courses.code} · {c.courses.title} <span className="text-sm font-normal">({c.courses.units} units)</span></p>
                    <p className="text-sm">{c.schedule_days} {c.schedule_time} · {c.room}</p>
                    {need && <p className="text-sm text-rose">Requires {need.join(", ")} first.</p>}
                  </div>
                  <span className={`text-sm ${left <= 3 ? "text-rose" : ""}`}>{enrolledId ? "Enrolled" : left <= 0 ? "Full" : `${left} slots left`}</span>
                </label>
              );
            })}
            <Button type="submit" className="mt-3">Enroll in selected classes</Button>
          </CardContent>
        </Card>
      </form>

      {enrolled.size > 0 && (
        <Card><CardHeader><CardTitle>Drop a class</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {[...enrolled.values()].map((id) => (
              <form key={id} action={cancelEnrollment}><input type="hidden" name="enrollmentId" value={id} />
                <Button variant="outline" size="sm">Cancel enrollment {id.slice(0, 6)}</Button></form>))}
          </CardContent></Card>)}
    </div>
  );
}
