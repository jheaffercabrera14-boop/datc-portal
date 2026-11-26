import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile(["INSTRUCTOR"]);
  return <AppShell profile={profile} area="INSTRUCTOR">{children}</AppShell>;
}
