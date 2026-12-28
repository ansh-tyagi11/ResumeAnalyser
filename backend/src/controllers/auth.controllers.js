import { signUpSchema, loginSchema, changePasswordSchema, emailSchema, resetPasswordSchema } from "../validations/auth.validation.js";
import { formatValidationErrors } from "../utils/format.js";
import { createUser, authenticateUser, changeUserPassword, requestPasswordReset, resetUserPassword } from "../services/auth.services.js";
import { jwttoken } from "../utils/jwt.js";
import { cookie } from "../utils/cookies.js";

export const signUp = async (req, res, next) => {
    try {
        const validationResult = signUpSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                error: 'Validation failed',
                details: formatValidationErrors(validationResult.error)
            });
        }

        const { name, email, password } = validationResult.data;

        const user = await createUser({ name, email, password });

        const token = jwttoken.sign({
            id: user._id.toString(),
            email: user.email,
        });

        cookie.set(res, 'token', token);

        return res.status(201).json({
            message: 'User Registered',
            user: {
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        if (error.message === 'User with this email is already exist') {
            return res.status(409).json({ error: 'Email already exists' });
        }
        next(error);
    }
}

export const login = async (req, res, next) => {
    try {
        const validateResult = loginSchema.safeParse(req.body);

        if (!validateResult.success) {
            return res.status(400).json({
                error: 'Validation Failed',
                details: formatValidationErrors(validateResult.error)
            });
        }

        const user = await authenticateUser(validateResult.data);

        const token = jwttoken.sign({
            id: user.id,
            email: user.email
        });

        cookie.set(res, 'token', token);

        return res.status(200).json({
            message: 'User login successfully',
            user: {
                name: user.name,
                email: user.email
            }
        })

    } catch (error) {
        if (error.message === 'Invalid email or password') {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        return next(error);
    }
}

export const logOut = async (req, res,) => {
    cookie.clear(res, 'token');
    return res.status(200).json({ message: 'User signed out successfully' });
}

export const getSession = (req, res) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    try {
        const user = jwttoken.verify(token);
        return res.status(200).json({
            user: {
                name: user.name,
                email: user.email,
            },
        });
    } catch {
        cookie.clear(res, 'token');
        return res.status(401).json({ error: 'Not authenticated' });
    }
}

export const changePassword = async (req, res, next) => {
    const validation = changePasswordSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: formatValidationErrors(validation.error),
        });
    }

    try {
        await changeUserPassword({ userId: req.user.id, ...validation.data });
        return res.status(200).json({ message: 'Password updated successfully.' });
    } catch (error) {
        if (error.message === 'Current password is incorrect') {
            return res.status(401).json({ message: error.message });
        }
        if (error.message === 'New password must be different from your current password') {
            return res.status(400).json({ message: error.message });
        }
        if (error.message === 'User not found') {
            return res.status(404).json({ message: error.message });
        }
        return next(error);
    }
};

export const forgotPassword = async (req, res, next) => {
    const parsed = emailSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatValidationErrors(parsed.error) });
    try {
        await requestPasswordReset(parsed.data.email);
        return res.status(200).json({ message: 'If an account exists for that email, a reset link has been sent.' });
    } catch (error) {
        if (error.message === 'Password reset email is not configured') {
            return res.status(503).json({ error: 'Password reset is temporarily unavailable.' });
        }
        return next(error);
    }
};

export const resetPassword = async (req, res, next) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatValidationErrors(parsed.error) });
    try {
        await resetUserPassword(parsed.data);
        return res.status(200).json({ message: 'Password reset successfully. You can now log in.' });
    } catch (error) {
        if (error.message === 'Reset link is invalid or expired') return res.status(400).json({ error: error.message });
        return next(error);
    }
};
