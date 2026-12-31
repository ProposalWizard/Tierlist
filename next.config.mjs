import { withSentryConfig } from "@sentry/nextjs/config";
import { writeAssetVersions } from "./scripts/perf3d/asset-versions.mjs";
import { writeLateData } from "./scripts/late-data.mjs";

// The data the career reads after its first screen (lib/star/lateData.ts, lag plan K1/K3/K5,
// 28 Nov 2026): copied to public/star/late/ at every build and dev start, each with its content
// hash for the page (NEXT_PUBLIC_KIB_LATE_V). If this fails, the page still works: the files are
// then read in the background from the same address without a hash.
let lateVersions = {};
try { lateVersions = writeLateData(); } catch (e) { console.warn("late data not copied:", e?.message ?? e); }

// The 3D files' content hashes (lib/star/three3d/assetVersions.ts), refreshed
// at every build and dev start so the deployed list always matches the
// deployed files: the 3D loaders ask for /star/x?v=<hash>, served below as
// immutable (lib/star/three3d/assetUrl.ts). Never fails the build.
try { writeAssetVersions(); } catch (e) { console.warn("asset versions not refreshed:", e?.message ?? e); }

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}), // lets two dev servers run side by side (NEXT_DIST_DIR=.next-xyz); inert when unset
  // NEXT_PUBLIC_KIB_TEST_BUILD: "1" only on a Vercel test build, so unfinished work can show there and never on the live site (lib/star/storyMode/flag.ts)
  // NEXT_PUBLIC_KIB_LIVE_SITE: "1" only on the live site, where the "everyone is an admin" test flag can then never work (lib/star/devMode.ts)
  env: { NEXT_PUBLIC_KIB_LATE_V: JSON.stringify(lateVersions), NEXT_PUBLIC_KIB_TEST_BUILD: process.env.VERCEL_ENV === "preview" ? "1" : "", NEXT_PUBLIC_KIB_LIVE_SITE: process.env.VERCEL_ENV === "production" ? "1" : "" },
  // The type check runs as its own step in `npm run build`, just before
  // `next build` (package.json), so a type error still stops every deploy.
  // Next's built-in copy of the same check ran inside the build while the
  // compile already held most of the memory: on Vercel's free plan (8 GB,
  // 2 CPUs) it took 35+ minutes and the 45-minute limit cut the deploy off
  // (24 Nov 2026, dpl_CRwkhVAruFN48amsirpWgu6u7tar). On its own it takes
  // about 2.5 minutes here.
  typescript: { ignoreBuildErrors: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "commons.wikimedia.org" },
      { protocol: "http", hostname: "commons.wikimedia.org" },
      { protocol: "https", hostname: "cagkgfketucousksgtbk.supabase.co" },
    ],
  },
  experimental: {
    // Build each webpack compiler (server, edge, client) in its own worker, one after another, so they are
    // never all in memory at once. Next turns this off by itself whenever there is a custom webpack config
    // (ours, and Sentry's), and the build then ran out of memory on Vercel (8 GB) on 28 Nov 2026 once the
    // story book and the 3D world grew (job Q measured it: docs/plans/story-play-report.md).
    webpackBuildWorker: true,
    optimizePackageImports: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities", "@supabase/supabase-js"],
    // instrumentation.ts (Sentry's server/edge init) is still opt-in on
    // Next.js 14 — stable without this flag from 15 on.
    instrumentationHook: true,
    // The patch notes archive shows each version's kept artifact page, read
    // from patch-notes/ at request time (lib/patchNotePageServe.ts). Files a
    // route reads by a computed path are not traced into the serverless
    // bundle on their own, so the folder is listed here or Vercel 404s them.
    outputFileTracingIncludes: {
      // The share picture of a career link reads its font and background from disk (X30).
      "/legend/[code]/opengraph-image": ["./lib/star/share/*"],
      // The page route reads only the .html pages (every PATCH_NOTE_PAGES entry
      // is one); its pictures come through the file route below.
      "/api/admin/patch-notes/page": ["./patch-notes/**/*.html"],
      "/api/admin/patch-notes/file/[...path]": ["./patch-notes/**/*"],
      // The one-time "Move media to Cloudflare" button copies from its own
      // bundled copy (lib/patchNoteMedia.ts). The follow-up commit drops the
      // pictures from all three once the move is done.
      "/api/admin/patch-notes/media-sync": ["./patch-notes/**/*"],
      // The real-moment test pages' data (Real moments, Real shots, Real Goals).
      "/api/star/real-moments": ["./data/realmoments/*.json"],
      // Marketing → Client reads the client record and its Brain notes at request time.
      "/admin/marketing/client": ["./marketing/clients/**/*", "./brain/*/*.md"],
      // The career's late data (lib/star/lateData.ts): on the server it is read from its source by a
      // computed path, so the routes that can reach it carry the files (the browser fetches public/star/late/).
      "/api/star/**": ["./data/names/nation-names.json", "./lib/star/data/sources/nation_kits_2026-10.json", "./lib/star/authoredScenarios.json"],
      "/legend/**": ["./data/names/nation-names.json", "./lib/star/data/sources/nation_kits_2026-10.json", "./lib/star/authoredScenarios.json"],
      "/campaign/**": ["./data/names/nation-names.json", "./lib/star/data/sources/nation_kits_2026-10.json", "./lib/star/authoredScenarios.json"],
    },
    // Kept OUT of every serverless function (Vercel caps one at 250 MB).
    // lib/marketing/storage.ts reads docs/marketing/videos by a computed path,
    // so the tracer pulled the whole ~320 MB folder into the Studio page and
    // the marketing API routes (342 MB: the 12 Nov 2026 failed deploys). That
    // folder is read only in development (local storage mode); the live site
    // reads every video from R2. Big repo-only media never belongs in a
    // function either.
    outputFileTracingExcludes: {
      "**": [
        "./docs/marketing/videos/**/*",
        "./docs/handoffs/**/*",
        "./docs/stills/**/*",
        "./playtest-notes/**/*",
        "./tools/**/*",
        "./.recordings/**/*",
      ],
      // The page route reads only .html; the pictures go through the file route.
      "/api/admin/patch-notes/page": ["./patch-notes/**/*.{jpg,jpeg,png,webp,gif,mp4}"],
    },
  },
  // face-api.js depends on node-fetch (which needs 'encoding') and
  // references 'fs' for model loading.  Neither is needed at build
  // time or on the server — face detection runs purely client-side.
  // Tell webpack to replace these with empty stubs so the build
  // doesn't fail on Vercel.
  webpack: (config) => {
    if (process.env.KIB_LOW_MEMORY_BUILD) config.cache = false; // several chats on one machine: the cache got builds killed (28 Dec 2026). Never set on Vercel.
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      encoding: false,
    };
    return config;
  },
  // Prevent Vercel CDN / browser from caching dynamic pages.
  // Ensures logged-in and logged-out users always get fresh data.
  // The game's player-facing address (lib/star/gamePath.ts): /road-to-the-golden-ball
  // shows app/star-dev's page; /star-dev itself forwards there, query kept.
  // /star-dev's forward is not permanent (it is the page's own folder).
  // The old name /road-to-ballon-dor (Harry, 12 Nov 2026: renamed) forwards for good.
  async rewrites() {
    return [{ source: "/road-to-the-golden-ball", destination: "/star-dev" }];
  },
  async redirects() {
    return [
      { source: "/star-dev", destination: "/road-to-the-golden-ball", permanent: false },
      { source: "/road-to-ballon-dor", destination: "/road-to-the-golden-ball", permanent: true },
      // The sign-in page is /auth; the addresses people type by habit went to "not found" (26 Nov 2026).
      { source: "/login", destination: "/auth", permanent: false },
      { source: "/signin", destination: "/auth", permanent: false },
      { source: "/sign-in", destination: "/auth", permanent: false },
      { source: "/register", destination: "/auth", permanent: false },
      { source: "/signup", destination: "/auth", permanent: false },
    ];
  },
  async headers() {
    const securityHeaders = [
      // SAMEORIGIN (was DENY; Harry, 21 Oct 2026: yes): our own pages may frame
      // each other (the 3D bench preview frame), other sites still cannot.
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // camera=(self): the star career photo picker's "Take a photo" needs the
      // camera on this origin (webcam via getUserMedia, phone camera via a
      // capture input). `camera=()` blocked both outright, on every page —
      // still denied to any embedded third-party frame.
      // microphone/display-capture=(self): the admin Videos tab records your
      // screen and voice (Harry, 18 Oct 2026). Still denied to other frames.
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self), geolocation=()" },
    ];

    // The game's own files in public/ (3D models, sprite sheets, sounds,
    // face-detection models). Their names never change when the file does,
    // so they cannot be cached forever like /_next/static (which Next already
    // marks immutable). A phone keeps them for a day and, after that, uses
    // its copy at once while fetching a fresh one in the background — so a
    // second visit opens with no downloads, and an updated model shows up by
    // the visit after (speed job D, 9 Oct 2026).
    const gameAssetCache = [
      { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
    ];

    // The phone app's page is not on this site, so its browser asks first whether it may send a
    // career here (card C4, lib/app/backup.ts; the app's sign-in is off until Mikey agrees). Only
    // the save routes, only from the app's own two addresses (Android, iPhone), and never with
    // cookies: the player's login travels in the Authorization header (lib/supabase/forRequest.ts).
    const fromApp = ["https://localhost", "capacitor://localhost"].flatMap((origin) => ["/api/star/career", "/api/star/career/:path*"].map((source) => ({
      source,
      has: [{ type: "header", key: "origin", value: origin }],
      headers: [
        { key: "Access-Control-Allow-Origin", value: origin },
        { key: "Access-Control-Allow-Methods", value: "GET, POST, DELETE" },
        { key: "Access-Control-Allow-Headers", value: "authorization, content-type, x-kib-body, x-star-slot-check" },
        { key: "Access-Control-Max-Age", value: "86400" },
        { key: "Vary", value: "Origin" },
      ],
    })));

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      ...fromApp,
      { source: "/star/:path*", headers: gameAssetCache },
      { source: "/sfx/:path*", headers: gameAssetCache },
      { source: "/models/:path*", headers: gameAssetCache },
      // The shrunk card pictures (26 Nov 2026): one file per card id, never changed in place.
      { source: "/cards/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      { source: "/shop/:path*", headers: gameAssetCache },
      { source: "/home/:path*", headers: gameAssetCache },
      { source: "/icons3d/:path*", headers: gameAssetCache },
      { source: "/matchday/:path*", headers: gameAssetCache },
      {
        // A 3D file asked for by its content hash (/star/x.glb?v=1a2b3c4d,
        // lib/star/three3d/assetUrl.ts) never changes: keep it a year, never
        // ask again. Without ?v= it keeps the default (ask every time).
        source: "/star/:path*",
        has: [{ type: "query", key: "v" }],
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Mo and Barry's art carries its version (?v=, lib/mb/art.ts and sculpt.ts): fetched once, then kept.
      { source: "/mb/art/:path*", has: [{ type: "query", key: "v" }], headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      {
        source: "/play/:id*",
        headers: [
          ...securityHeaders,
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "CDN-Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/vote/:id*",
        headers: [
          ...securityHeaders,
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "CDN-Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/admin",
        headers: [
          ...securityHeaders,
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
          { key: "CDN-Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

// Wraps the build with Sentry's webpack plugin for source-map upload —
// harmless without SENTRY_ORG/SENTRY_PROJECT/SENTRY_AUTH_TOKEN set (it just
// skips the upload with a warning rather than failing the build), so this
// is safe to ship before those exist. `silent: true` keeps that warning out
// of normal build output; set it to false locally if source maps aren't
// uploading and the reason isn't obvious.
// THE PACKED PHONE APP (Mikey, 5 Nov 2026; mobile/README.md). `npm run
// app:build` sets KIB_APP_BUILD=1 and gets a second, separate build: only the
// game, as plain files in out-app/, no server. It reads `*.app.tsx` pages and
// nothing else, so every website page, API route and middleware is left out,
// and the website's own build (below) never sees this branch.
const appConfig = {
  env: nextConfig.env,
  output: "export",
  distDir: ".next-app",
  // Two, not one: Next 14 passes this list through a query string, and a
  // one-item list comes back as plain text ("pageExtensions.map is not a function").
  pageExtensions: ["app.tsx", "app.ts"],
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_KIB_APP: "1" },
  webpack: nextConfig.webpack,
};

export default process.env.KIB_APP_BUILD === "1" ? appConfig : withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  widenClientFileUpload: true,
  webpack: {
    treeshake: { removeDebugLogging: true },
    automaticVercelMonitors: false,
  },
});
