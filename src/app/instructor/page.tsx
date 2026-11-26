import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CURRENT_TERM } from "@/lib/config";
import { Card, CardContent } from "@/components/ui/card";

export default async function InstructorHome() {
  const profile = await requireProfile(["INSTRUCTOR"]);
  const { data } = await createClient().from("classes")
    .select("id, room, schedule_days, schedule_time, enrolled_slots, courses(code, title)")
    .eq("instructor_id", profile.id).eq("school_year", CURRENT_TERM.schoolYear).eq("semester", CURRENT_TERM.semester);
  const classes = (data ?? []) as unknown as { id: string; room: string | null; schedule_days: string | null; schedule_time: string | null; enrolled_slots: number; courses: { code: string; title: string } }[];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">My classes</h1>
      {classes.length === 0 && <p>No classes are assigned to you this term.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {classes.map((c) => (
          <Link key={c.id} href={`/instructor/attendance?classId=${c.id}`}>
            <Card className="hover:border-leaf"><CardContent>
              <p className="font-display text-lg text-forest">{c.courses.code} · {c.courses.title}</p>
              <p className="text-sm">{c.schedule_days} {c.schedule_time} · {c.room} · {c.enrolled_slots} students</p>
            </CardContent></Card>
          </Link>))}
      </div>
    </div>
  );
}
