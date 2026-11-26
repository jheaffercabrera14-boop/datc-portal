import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  userType: z.enum(["STUDENT", "INSTRUCTOR", "ADMIN"]),
});
export const attendanceSchema = z.object({
  classId: z.string().uuid(),
  studentId: z.string().uuid(),
  status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export const enrollSchema = z.object({ classIds: z.array(z.string().uuid()).min(1, "Select at least one class.") });
export const billingSchema = z.object({
  schoolYear: z.string().regex(/^\d{4}-\d{4}$/),
  semester: z.enum(["1st", "2nd", "Summer"]),
});
