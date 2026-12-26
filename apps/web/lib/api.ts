/** The NestJS API on the private network. Only the server gets here. */
export const API = `${process.env.API_URL ?? 'http://localhost:4000'}/api/v1`;

/** The last address is the one our own proxy added; earlier ones can be made up by the caller. */
export const visitorOf = (headers: Headers) => headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
export const adminCookie = (headers: Headers) => headers.get('cookie')?.split(/; */).find((part) => part.startsWith('admin='));
