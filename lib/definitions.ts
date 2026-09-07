import * as z from "zod";

export const RegisterFormSchema = z.object({
  name: z
    .string()
    .min(2, { message: "Tên ít nhất 2 ký tự." })
    .trim(),
  email: z.email({ message: "Email không hợp lệ." }).trim(),
  password: z
    .string()
    .min(8, { message: "Mật khẩu ít nhất 8 ký tự." })
    .regex(/[a-zA-Z]/, { message: "Chứa ít nhất 1 chữ cái." })
    .regex(/[0-9]/, { message: "Chứa ít nhất 1 chữ số." }),
});

export const LoginFormSchema = z.object({
  email: z.email({ message: "Email không hợp lệ." }).trim(),
  password: z.string().min(1, { message: "Vui lòng nhập mật khẩu." }),
});

export type AuthFormState =
  | {
      errors?: {
        name?: string[];
        email?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;