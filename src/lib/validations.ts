import { z } from "zod"

export const loginSchema = z.object({
  username: z.string().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
  role: z.enum(["MAHASISWA", "EKSTERNAL", "STAFF"]).optional(),
})

export type LoginFormData = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    accountType: z.enum(["MAHASISWA", "EKSTERNAL"]),
    name: z.string().min(2, "Nama minimal 2 karakter"),
    username: z.string().min(1, "Username wajib diisi"),
    email: z.string().email("Format email tidak valid"),
    phone: z.string().min(10, "Nomor HP minimal 10 digit"),
    password: z.string().min(8, "Password minimal 8 karakter"),
    confirmPassword: z.string(),
    institution: z.string().min(1, "Asal institusi wajib diisi"),
    studyProgram: z.string().optional(),
    isFPK: z.boolean().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      if (data.accountType === "MAHASISWA" && !data.isFPK && !data.studyProgram) {
        return false
      }
      return true
    },
    {
      message: "Program studi wajib diisi untuk mahasiswa non-FPK",
      path: ["studyProgram"],
    }
  )

export type RegisterFormData = z.infer<typeof registerSchema>

export const staffLoginSchema = z.object({
  username: z.string().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
})

export type StaffLoginFormData = z.infer<typeof staffLoginSchema>