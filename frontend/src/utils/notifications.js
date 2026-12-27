import { sileo } from 'sileo';

export const showSuccess = (message, title = 'Success') =>
    sileo.success({ title, description: message || 'Your request completed successfully.' });

export const showError = (message, title = 'Something went wrong') =>
    sileo.error({ title, description: message || 'Please try again.' });

export async function readServerResponse(response, fallback = 'The request could not be completed.') {
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        const detail = typeof body.details === 'string'
            ? body.details
            : Array.isArray(body.details)
                ? body.details.map((item) => item.message).filter(Boolean).join(', ')
                : '';
        throw new Error(body.message || body.error || detail || fallback);
    }
    return body;
}
