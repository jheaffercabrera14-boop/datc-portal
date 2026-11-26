import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile(["STUDENT"]);
  return <AppShell profile={profile} area="STUDENT">{children}</AppShell>;
}
