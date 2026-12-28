import argon2 from 'argon2'
import User from '../models/user.model.js';
import { createHash, randomBytes } from 'node:crypto';
import nodemailer from 'nodemailer';

export const hashPassword = async (password) => {
    try {
        const hashedPassword = await argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 2 ** 16,
            timeCost: 3,
            parallelism: 1
        });
        return hashedPassword;
    } catch (error) {
        console.error('Actual Argon2 error:', error);
        throw new Error('Error hashing Password', { cause: error });
    }
}

export const createUser = async ({ name, email, password }) => {
    try {
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            throw new Error('User with this email is already exist');
        }

        const hashedPassword = await hashPassword(password);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        })

        return user;
    } catch (error) {
        throw error;
    }
}

export const authenticateUser = async ({ email, password }) => {
    const user = await User.findOne({ email });

    if (!user || !(await argon2.verify(user.password, password))) {
        throw new Error('Invalid email or password');
    }

    return { id: user._id.toString(), name: user.name, email: user.email };
}

export const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');
    if (!(await argon2.verify(user.password, currentPassword))) {
        throw new Error('Current password is incorrect');
    }
    if (await argon2.verify(user.password, newPassword)) {
        throw new Error('New password must be different from your current password');
    }

    user.password = await hashPassword(newPassword);
    await user.save();
};

export const requestPasswordReset = async (email) => {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM, FRONTEND_URL } = process.env;
    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !EMAIL_FROM || !FRONTEND_URL) {
        throw new Error('Password reset email is not configured');
    }
    const user = await User.findOne({ email });
    if (!user) return;
    const token = randomBytes(32).toString('hex');
    user.passwordResetTokenHash = createHash('sha256').update(token).digest('hex');
    user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    const resetUrl = new URL('/reset-password', FRONTEND_URL.split(',')[0].trim());
    resetUrl.searchParams.set('token', token);
    const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    try {
        await transporter.sendMail({
            from: EMAIL_FROM,
            to: user.email,
            subject: 'Reset Your CareerAI Password',

            text: `
Hello,

We received a request to reset the password associated with your CareerAI account.

Click the link below to create a new password:

${resetUrl}

This password reset link will expire in 1 hour.

If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.

Best regards,
CareerAI Team
    `,

            html: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password - CareerAI</title>
</head>

<body style="
    margin: 0;
    padding: 0;
    background-color: #F5F7FB;
    font-family: Arial, Helvetica, sans-serif;
    color: #25283B;
">

    <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background-color: #F5F7FB; padding: 40px 15px;">

        <tr>
            <td align="center">

                <table width="100%" cellpadding="0" cellspacing="0"
                    border="0"
                    style="
                        max-width: 520px;
                        background-color: #FFFFFF;
                        border-radius: 16px;
                        overflow: hidden;
                    ">

                    <!-- Header -->
                    <tr>
                        <td align="center"
                            style="padding: 32px 30px 20px;">

                            <h1 style="
                                margin: 0;
                                font-size: 28px;
                                font-weight: 700;
                                letter-spacing: -1px;
                                color: #7C87FB;
                            ">
                                CareerAI
                            </h1>

                        </td>
                    </tr>

                    <!-- Main Content -->
                    <tr>
                        <td style="padding: 15px 35px 35px;">

                            <h2 style="
                                margin: 0 0 16px;
                                font-size: 24px;
                                line-height: 1.4;
                                color: #25283B;
                            ">
                                Reset your password
                            </h2>

                            <p style="
                                margin: 0 0 16px;
                                font-size: 15px;
                                line-height: 1.7;
                                color: #606579;
                            ">
                                Hello,
                            </p>

                            <p style="
                                margin: 0 0 24px;
                                font-size: 15px;
                                line-height: 1.7;
                                color: #606579;
                            ">
                                We received a request to reset the password
                                associated with your CareerAI account.
                                Click the button below to create a new password.
                            </p>

                            <!-- CTA Button -->
                            <table width="100%" cellpadding="0"
                                cellspacing="0" border="0">

                                <tr>
                                    <td align="center"
                                        style="padding: 8px 0 28px;">

                                        <a href="${resetUrl}"
                                            target="_blank"
                                            style="
                                                display: inline-block;
                                                padding: 15px 32px;
                                                background-color: #7C87FB;
                                                color: #FFFFFF;
                                                text-decoration: none;
                                                font-size: 15px;
                                                font-weight: 600;
                                                border-radius: 8px;
                                            ">
                                            Reset My Password
                                        </a>

                                    </td>
                                </tr>

                            </table>

                            <!-- Expiry Notice -->
                            <p style="
                                margin: 0 0 18px;
                                font-size: 13px;
                                line-height: 1.6;
                                color: #85899A;
                            ">
                                <strong style="color: #55596B;">
                                    Important:
                                </strong>
                                This link will expire in 1 hour for your
                                account's security.
                            </p>

                            <!-- Security Notice -->
                            <div style="
                                padding: 16px;
                                background-color: #F5F6FA;
                                border-radius: 8px;
                            ">
                                <p style="
                                    margin: 0;
                                    font-size: 13px;
                                    line-height: 1.7;
                                    color: #73778A;
                                ">
                                    Didn't request a password reset?
                                    No worries! You can safely ignore this
                                    email. Your password will remain unchanged.
                                </p>
                            </div>

                            <p style="
                                margin: 25px 0 0;
                                font-size: 14px;
                                line-height: 1.7;
                                color: #606579;
                            ">
                                Best regards,<br/>
                                <strong style="color: #25283B;">
                                    CareerAI Team
                                </strong>
                            </p>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td align="center"
                            style="
                                padding: 20px;
                                border-top: 1px solid #EEF0F5;
                            ">

                            <p style="
                                margin: 0;
                                font-size: 12px;
                                line-height: 1.6;
                                color: #A0A3B1;
                            ">
                                © ${new Date().getFullYear()} CareerAI.
                                All rights reserved.
                            </p>

                            <p style="
                                margin: 6px 0 0;
                                font-size: 12px;
                                color: #A0A3B1;
                            ">
                                This is an automated email.
                                Please do not reply.
                            </p>

                        </td>
                    </tr>

                </table>

            </td>
        </tr>

    </table>

</body>
</html>
    `,
        });
    } catch (error) {
        user.passwordResetTokenHash = undefined;
        user.passwordResetExpiresAt = undefined;
        await user.save();
        throw error;
    }
};

export const resetUserPassword = async ({ token, password }) => {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpiresAt');
    if (!user) throw new Error('Reset link is invalid or expired');
    user.password = await hashPassword(password);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
};
