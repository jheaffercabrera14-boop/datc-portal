"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation";
import { ROLE_HOME, type Role } from "@/lib/config";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) return { error: "Incorrect email or password." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  const role = profile?.role as Role | undefined;
  // The selected user type must match the account's real role (admins may sign in as any type).
  if (!role || (role !== "ADMIN" && role !== parsed.data.userType)) {
    await supabase.auth.signOut();
    return { error: `This account is not registered as ${parsed.data.userType.toLowerCase()}.` };
  }
  redirect(ROLE_HOME[role === "ADMIN" ? parsed.data.userType : role]);
}

export async function logout() {
  await createClient().auth.signOut();
  redirect("/login");
}
