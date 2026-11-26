"use client";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { GraduationCap, ShieldCheck, UserRound } from "lucide-react";
import { login, type LoginState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TYPES = [
  { value: "STUDENT", label: "Student", icon: GraduationCap },
  { value: "INSTRUCTOR", label: "Faculty", icon: UserRound },
  { value: "ADMIN", label: "Registrar", icon: ShieldCheck },
] as const;

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>;
}

export default function LoginPage() {
  const [userType, setUserType] = useState<(typeof TYPES)[number]["value"]>("STUDENT");
  const [state, action] = useFormState<LoginState, FormData>(login, {});
  const input = "mt-1 h-10 w-full rounded-md border border-forest/30 bg-white px-3 focus:border-leaf";

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_480px]">
      <section className="hidden bg-forest p-12 text-straw lg:flex lg:flex-col lg:justify-end">
        <h1 className="max-w-md font-display text-4xl leading-tight !text-straw">Enroll, attend and track your subsidy in one place.</h1>
        <p className="mt-4 max-w-md text-straw/80">Doña Amparo Training Center Inc. student portal.</p>
      </section>
      <section className="flex items-center justify-center p-8">
        <form action={action} className="w-full max-w-sm space-y-5">
          <h2 className="text-2xl">Sign in</h2>
          <input type="hidden" name="userType" value={userType} />
          <div role="radiogroup" aria-label="User type" className="grid grid-cols-3 gap-2">
            {TYPES.map(({ value, label, icon: Icon }) => (
              <button key={value} type="button" role="radio" aria-checked={userType === value} onClick={() => setUserType(value)}
                className={cn("flex flex-col items-center gap-1 rounded-md border p-3 text-sm", userType === value ? "border-forest bg-forest text-white" : "border-forest/20 hover:bg-straw/50")}>
                <Icon className="h-5 w-5" aria-hidden /> {label}
              </button>
            ))}
          </div>
          <label className="block text-sm">Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
          <label className="block text-sm">Password<input name="password" type="password" required minLength={8} autoComplete="current-password" className={input} /></label>
          {state.error && <p role="alert" className="rounded-md bg-rose/10 p-3 text-sm text-rose">{state.error}</p>}
          <Submit />
        </form>
      </section>
    </div>
  );
}
