// proxy.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Routes that need a signed-in user. Anything not listed stays public
// (the matcher below only decides where this proxy runs).
const PROTECTED_PREFIXES = [
    '/ai-assistant',
    '/broker',
    '/my-watchlist',
    '/settings',
    '/protected',
];

const isProtected = (pathname: string) =>
    PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));

// Only same-origin URLs are accepted as a post-login destination.
const safeRedirect = (raw: string | null, base: string) => {
    const fallback = new URL('/dashboard', base);
    try {
        const url = new URL(raw || '/dashboard', base);
        return url.origin === fallback.origin ? url : fallback;
    } catch {
        return fallback;
    }
};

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
    connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com wss://*.optionxi.com https://*.tawk.to wss://*.tawk.to https://www.google-analytics.com https://*.optionxi.com https://us.i.posthog.com https://internal-t.posthog.com https://us.posthog.com/api/ https://us-assets.i.posthog.com;
    media-src 'self' https://*.tawk.to;
    worker-src 'self' blob:;
    child-src 'self' blob:;
    frame-src 'self' https://*.tawk.to https://www.tradingview-widget.com https://optionxi.firebaseapp.com https://vercel.live https://chat.optionxi.com;
    manifest-src 'self';
    block-all-mixed-content;
    upgrade-insecure-requests;
`
    .replace(/\s{2,}/g, ' ')
    .trim();

export async function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;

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
            const callbackUrl = request.nextUrl.searchParams.get('callbackUrl');
            return NextResponse.redirect(safeRedirect(callbackUrl, request.url));
        }

        // Not logged in: send to login and remember where they were going.
        if (pathname !== '/login' && !token) {
            const loginUrl = new URL('/login', request.url);
            loginUrl.searchParams.set('callbackUrl', pathname + search);
            return NextResponse.redirect(loginUrl);
        }
    }

    const response = NextResponse.next();
    response.headers.set('Content-Security-Policy', cspHeader);
    return response;
}

export const config = {
    matcher: [
        '/',
        '/login',
        '/ai-assistant/:path*',
        '/algo',
        '/alerts/:path*',
        '/atlas',
        '/bollinger-breakouts',
        '/broker/:path*',
        '/dashboard',
        '/financials/:path*',
        '/heatmap',
        '/long-buildup',
        '/my-watchlist/:path*',
        '/oi-changers',
        '/protected/:path*',
        '/scanners',
        '/screeners',
        '/screeners-pro',
        '/sectors/:path*',
        '/settings/:path*',
        '/short-buildup',
        '/stocks/:path*',
        '/top-gainers',
        '/top-losers',
        '/top-volume',
        '/volume-changers',
    ],
};