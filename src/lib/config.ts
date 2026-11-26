export const CURRENT_TERM = { schoolYear: "2026-2027", semester: "1st" } as const;
export type Role = "STUDENT" | "INSTRUCTOR" | "ADMIN";
export const ROLE_HOME: Record<Role, string> = { STUDENT: "/student", INSTRUCTOR: "/instructor", ADMIN: "/admin" };
export const ROLE_PREFIX: Record<Role, string> = { STUDENT: "/student", INSTRUCTOR: "/instructor", ADMIN: "/admin" };
