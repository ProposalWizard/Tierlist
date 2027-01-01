// GOAL=rashford node build.mjs <in.ts> <out.js> ; three + esbuild live in .recordings/goal3d/env (npm i three@0.169 esbuild)
import { createRequire } from "module";
const ROOT = "/home/user/Tierlist", ENV = ROOT + "/.recordings/goal3d/env/node_modules", esb = createRequire(ENV + "/")("esbuild");
await esb.build({ entryPoints: [process.argv[2]], outfile: process.argv[3], bundle: true, format: "iife", nodePaths: [ENV], alias: { "@": ROOT }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
  plugins: [{ name: "goal", setup(b) { b.onResolve({ filter: /^@goal$/ }, () => ({ path: process.cwd() + "/goal_" + (process.env.GOAL || "rashford") + ".ts" })); } }, { name: "stub", setup(b) { b.onResolve({ filter: /^(react|react-dom|next|@supabase\/.*|posthog-js|@sentry\/.*)(\/.*)?$/ }, (a) => ({ path: a.path, namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "module.exports=new Proxy({},{get:()=>()=>{}})" })); } }] });
