import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Routes that need a signed-in user. Edit this list to match your app.
// Anything not listed stays public (the matcher below only decides where
// this proxy runs, e.g. where the CSP header is added).
const PROTECTED_PREFIXES = [
    '/ai-assistant',
    '/broker',
    '/my-watchlist',
    '/settings',
    '/protected',
];

const isProtected = (pathname: string) =>
    PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));

// Only same-site relative paths are accepted as a post-login destination.
const safePath = (raw: string | null) =>
    raw && raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\') ? raw : '/dashboard';

export async function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;

    // Real IP, when available (present in prod behind Vercel/proxy; often absent in local dev)
    const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();

    let response = NextResponse.next();

    // Add CSP headers
    const cspHeader = `
        default-src 'self';
        script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.googleapis.com https://*.gstatic.com https://*.firebaseio.com https://*.tawk.to https://va.vercel-scripts.com https://*.googletagmanager.com https://cdn.jsdelivr.net https://apis.google.com https://www.google-analytics.com;
        script-src-elem 'self' 'unsafe-inline' https://*.googleapis.com https://*.gstatic.com https://*.firebaseio.com https://*.tawk.to https://va.vercel-scripts.com https://*.googletagmanager.com https://cdn.jsdelivr.net https://apis.google.com https://s3.tradingview.com https://vercel.live https://us-assets.i.posthog.com https://www.google-analytics.com https://chat.optionxi.com;
        style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.tawk.to https://us.posthog.com;
        img-src 'self' data: https://*.googleusercontent.com https://*.googleapis.com https://*.tawk.to https://cdn.jsdelivr.net https://images.unsplash.com;
        font-src 'self' https://fonts.gstatic.com https://*.tawk.to;
        object-src 'none';
        base-uri 'self';
        form-action 'self';
        frame-ancestors 'none';
        connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com wss://*.optionxi.com https://*.tawk.to wss://*.tawk.to https://www.google-analytics.com https://*.optionxi.com https://us.i.posthog.com https://internal-t.posthog.com https://us.posthog.com/api/ https://us-assets.i.posthog.com;
        media-src 'self' https://*.tawk.to;
        worker-src 'self' blob:;
        child-src 'self' blob:;
        frame-src 'self' https://*.tawk.to https://www.tradingview-widget.com https://optionxi.firebaseapp.com https://vercel.live https://chat.optionxi.com;
        manifest-src 'self';
        block-all-mixed-content;
        upgrade-insecure-requests;
    `;

    response.headers.set(
        'Content-Security-Policy',
        cspHeader.replace(/\s{2,}/g, ' ').trim()
    );

    // Arcjet (or any IP-dependent check) only runs when a real IP is available.
    // This does NOT block routing/redirect logic below — it only guards Arcjet-specific work.
    if (ip) {
        // e.g. await arcjet.protect(request, { ip });
    }

    // Root redirect — always runs, regardless of IP availability
    if (pathname === '/') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Server-side login checks: NextAuth's session cookie is the single source of truth.
    if (pathname === '/login' || isProtected(pathname)) {
        const token = await getToken({
            req: request,
            secret: process.env.NEXTAUTH_SECRET,
            cookieName: 'optionxi.session-token',
        });

        // Already logged in: skip the login page.
        if (pathname === '/login' && token) {
            const destination = safePath(request.nextUrl.searchParams.get('callbackUrl'));
            return NextResponse.redirect(new URL(destination, request.url));
        }

        // Not logged in: send to login and remember where they were going.
        if (pathname !== '/login' && !token) {
            const loginUrl = new URL('/login', request.url);
            loginUrl.searchParams.set('callbackUrl', pathname + search);
            return NextResponse.redirect(loginUrl);
        }
    }

    return response;
}

export const config = {
    matcher: [
        '/ai-assistant',
        '/algo',
        '/alerts',
        '/alerts/:path*',
        '/atlas',
        '/bollinger-breakouts',
        '/broker/:path*',
        '/dashboard',
        '/financials',
        '/heatmap',
        '/long-buildup',
        '/my-watchlist',
        '/nifty-50',
        '/nifty-200',
        '/oi-changers',
        '/screeners',
        '/screeners-pro',
        '/settings',
        '/short-buildup',
        '/stocks/:path*',
        '/top-gainers',
        '/top-losers',
        '/top-volume',
        '/login',
        '/',
        '/protected/:path*',
    ],
};