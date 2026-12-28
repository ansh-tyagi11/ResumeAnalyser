import { z } from 'zod';

export const signUpSchema = z.object({
    name: z.string().min(1).max(255).trim(),
    email: z.string().min(1).max(255).trim(),
    password: z.string().min(8).max(12).trim(),
    confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
    message: "Password don't match",
    path: ['confirmPassword']
})

export const loginSchema = z.object({
    email: z.string().min(1).max(255).trim(),
    password: z.string().min(8).max(12).trim(),
})

export const emailSchema = z.object({ email: z.string().email().max(255).trim().toLowerCase() });

export const securePassword = z.string()
    .min(8, 'Password must be at least 8 characters.')
    .max(12, 'Password max is 12 characters.')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+-])[A-Za-z\d@$!%*?&#^()_+-]{8,12}$/, 'Password must contain uppercase and lowercase letters, a number, and a symbol, with no spaces.');

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: securePassword,
    confirmNewPassword: z.string().min(1, 'Please confirm your new password.'),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Passwords do not match.",
    path: ['confirmNewPassword'],
}).refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your current password.",
    path: ['newPassword'],
});

export const resetPasswordSchema = z.object({
    token: z.string().min(32).max(256),
    password: securePassword,
    confirmPassword: z.string().min(1),
}).refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
});
