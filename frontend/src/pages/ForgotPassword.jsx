import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { API_URL } from '../utils/api';
import { readServerResponse, showError, showSuccess } from '../utils/notifications';

export default function ForgotPassword() {
    const [params] = useSearchParams();
    const token = params.get('token');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [busy, setBusy] = useState(false);

    const onSubmit = async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
            const response = await fetch(`${API_URL}/api/auth/${token ? 'reset-password' : 'forgot-password'}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(token ? { token, password, confirmPassword } : { email }),
            });
            const result = await readServerResponse(response, 'Could not process the password request.');
            showSuccess(result.message, token ? 'Password updated' : 'Check your inbox');
            if (token) window.location.assign('/login');
        } catch (error) {
            showError(error.message, 'Password request failed');
        } finally {
            setBusy(false);
        }
    };

    return (
        <main className="min-h-screen w-full p-6 sm:p-10 md:p-16 bg-[#f8f9ff] bg-[radial-gradient(at_40%_20%,hsla(235,100%,88%,1)_0px,transparent_50%),radial-gradient(at_80%_0%,hsla(220,100%,94%,1)_0px,transparent_50%),radial-gradient(at_0%_50%,hsla(240,100%,96%,1)_0px,transparent_50%)]">
            <section className="flex flex-col gap-8 w-full max-w-xl items-center justify-center mx-auto">
                <h1 className="text-3xl font-bold text-[#4752c3]">CareerAI</h1>
                <form onSubmit={onSubmit} className="p-8 sm:p-10 w-full flex flex-col gap-7 rounded-3xl bg-white/80 shadow-lg">
                    <div className="flex flex-col gap-2">
                        <h2 className="font-semibold text-3xl text-[#101C2C]">{token ? 'Choose a new password' : 'Forgot your password?'}</h2>
                        <p className="leading-6 text-[#454653]">{token ? 'Use 8–12 characters with uppercase and lowercase letters, a number, and a symbol.' : "Enter your email address and we'll send a reset link if an account matches."}</p>
                    </div>
                    {token ? (
                        <>
                            <label className="flex flex-col gap-2 text-sm font-medium text-[#454653]">New password<input className="rounded-xl border p-3" type="password" required minLength="8" maxLength="12" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
                            <label className="flex flex-col gap-2 text-sm font-medium text-[#454653]">Confirm new password<input className="rounded-xl border p-3" type="password" required minLength="8" maxLength="12" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></label>
                        </>
                    ) : (
                        <label className="flex flex-col gap-2 text-sm font-medium text-[#454653]">Email address<input className="rounded-xl border p-3" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                    )}
                    <button disabled={busy} type="submit" className="rounded-full bg-linear-to-r from-[#4752C3] to-[#7C87FB] px-6 py-4 text-white disabled:opacity-60">{busy ? 'Please wait…' : token ? 'Reset password' : 'Send reset link'}</button>
                    <Link to="/login" className="text-center text-[#4752c3]">Back to log in</Link>
                </form>
            </section>
        </main>
    );
}
