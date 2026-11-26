import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/config";

export type Profile = {
  id: string; full_name: string; email: string; role: Role;
  id_number: string | null; subsidy_program: string | null;
};

/** Server-side guard. Middleware is the first gate; this is the defense in depth. */
export async function requireProfile(allowed: Role[]): Promise<Profile> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile || (profile.role !== "ADMIN" && !allowed.includes(profile.role))) redirect("/login");
  return profile;
}
