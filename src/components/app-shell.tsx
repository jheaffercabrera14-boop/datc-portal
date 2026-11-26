import Link from "next/link";
import { BookOpenCheck, ClipboardList, FileText, GraduationCap, LayoutDashboard, LogOut, Landmark, Users } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import type { Profile } from "@/lib/auth";
import type { Role } from "@/lib/config";

const NAV: Record<Role, { href: string; label: string; icon: React.ElementType }[]> = {
  STUDENT: [
    { href: "/student", label: "Dashboard", icon: LayoutDashboard },
    { href: "/student/enroll", label: "Enrollment", icon: BookOpenCheck },
    { href: "/student/cor", label: "Registration form", icon: FileText },
  ],
  INSTRUCTOR: [
    { href: "/instructor", label: "My classes", icon: Users },
    { href: "/instructor/attendance", label: "Attendance sheet", icon: ClipboardList },
  ],
  ADMIN: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/billing", label: "Government billing", icon: Landmark },
  ],
};

export function AppShell({ profile, area, children }: { profile: Profile; area: Role; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col bg-forest text-straw">
        <div className="flex items-center gap-2 px-5 py-5">
          <GraduationCap className="h-6 w-6" aria-hidden />
          <div className="font-display leading-tight">Doña Amparo<br />Training Center</div>
        </div>

        {profile.role === "ADMIN" && (
          <div className="mx-4 mb-3 flex rounded-md bg-black/20 p-1 text-xs" role="group" aria-label="Switch portal view">
            {([["STUDENT", "/student"], ["INSTRUCTOR", "/instructor"], ["ADMIN", "/admin"]] as const).map(([r, href]) => (
              <Link key={r} href={href} aria-current={area === r} className={`flex-1 rounded px-2 py-1 text-center ${area === r ? "bg-straw text-forest" : "hover:bg-white/10"}`}>
                {r === "STUDENT" ? "Student" : r === "INSTRUCTOR" ? "Faculty" : "Registrar"}
              </Link>
            ))}
          </div>
        )}

        <nav className="flex-1 space-y-1 px-3">
          {NAV[area].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-white/10">
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 text-sm">
          <p className="font-medium">{profile.full_name}</p>
          <p className="text-straw/70">{profile.id_number ?? profile.email}</p>
          <form action={logout}>
            <button className="mt-3 flex items-center gap-2 text-straw/80 hover:text-white"><LogOut className="h-4 w-4" aria-hidden /> Sign out</button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
