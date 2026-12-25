/** The pages a person sees while letting a chat in. Our look, nothing loaded from anywhere else, and nobody can put them in a frame. */
import { token } from "../lib/secret";

/* ---- HTML that is safe by itself: whatever is put into it is escaped, unless it was made here ---- */
class Safe { constructor(readonly s: string) {} }
type Piece = string | number | Safe | Safe[] | null | undefined | false;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const put = (p: Piece): string => (p === null || p === undefined || p === false ? "" : p instanceof Safe ? p.s : Array.isArray(p) ? p.map((x) => x.s).join("") : esc(String(p)));
export const html = (t: TemplateStringsArray, ...v: Piece[]) => new Safe(t.reduce((out, x, i) => out + x + (i < v.length ? put(v[i]) : ""), ""));

/* The same colours, sizes and corners as web/src/kit. */
const CSS = `
:root{color-scheme:light dark;--tint:#14432a;--raise:light-dark(#fff,#191e1a);--soft:light-dark(#f3f5f1,#1b201c);--line:light-dark(#dfe3de,#2c332e);--edge:light-dark(#bfc7bf,#4a544c);--ink:light-dark(#141714,#eef1ec);--dim:light-dark(#5b635c,#a3aca4);--act:light-dark(#14432a,oklch(from #14432a .83 .1 h));--onact:light-dark(#fff,oklch(from #14432a .2 .05 h));--bad:light-dark(#b3261e,#ff9d93);--warn:light-dark(#8a4b00,#ffc46b);--warnwash:light-dark(#fdf1dc,#35280f)}
:root[data-look=light]{color-scheme:light}:root[data-look=dark]{color-scheme:dark}
*,*::before,*::after{box-sizing:border-box;min-width:0}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--tint);color:var(--ink);font:16px/1.5 "Inter Variable",Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.door{min-height:100dvh;display:grid;place-items:center;padding:24px 16px}
.card{width:min(100%,420px);background:var(--raise);border-radius:16px;padding:28px 24px}
.card,form{display:grid;gap:18px}
h1{font:700 28px/1.12 "Inter Tight Variable","Inter Tight","Inter Variable",Inter,system-ui,sans-serif;letter-spacing:-.01em;margin:0;text-wrap:balance}
p,fieldset{margin:0;padding:0;border:0}
a{color:inherit;text-underline-offset:3px}
button,input{font:inherit;color:inherit}
.dim{color:var(--dim)}.s,small{font-size:14px}.top{display:grid;gap:8px}
small{display:block;color:var(--dim);line-height:1.45;margin-top:1px}
legend{padding:0;margin-bottom:2px;font-weight:600}
.lab{display:grid;gap:5px;font-size:14px;font-weight:500;color:var(--dim)}
.in{width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--edge);border-radius:9px;background:var(--raise);color:var(--ink);font-size:16px;font-weight:400}
.eye{position:relative;display:block}.eye .in{padding-right:48px}.eye button{position:absolute;right:0;top:0;width:44px;height:44px;display:grid;place-items:center;border:0;background:none;color:var(--dim);cursor:pointer}.eye svg{width:20px;height:20px}
.pick{display:flex;gap:11px;align-items:flex-start;min-height:44px;padding:10px 0;cursor:pointer;line-height:1.45}
.pick+.pick{border-top:1px solid var(--line)}
.pick input{appearance:none;flex:none;width:22px;height:22px;margin:1px 0 0;border:1.5px solid var(--edge);border-radius:6px;background:var(--raise);display:grid;place-items:center;cursor:pointer}
.pick input[type=radio]{border-radius:50%}
.pick input:checked{background:var(--act);border-color:var(--act)}
.pick input::after{content:"";width:12px;height:7px;margin-top:-3px;border:solid var(--onact);border-width:0 0 2.5px 2.5px;transform:rotate(-45deg);opacity:0}
.pick input[type=radio]::after{width:8px;height:8px;margin:0;border:0;border-radius:50%;background:var(--onact);transform:none}
.pick input:checked::after{opacity:1}
.pick b{font-weight:500}
.dot{flex:none;width:14px;height:14px;border-radius:4px;margin-top:5px;box-shadow:0 0 0 1px light-dark(#0000,#ffffff38)}
.one{display:flex;gap:10px;align-items:flex-start}
.btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;padding:8px 15px;border:1px solid var(--act);border-radius:9px;background:var(--act);color:var(--onact);font-weight:600;cursor:pointer;text-decoration:none}
.btn.no{background:var(--raise);border-color:var(--edge);color:var(--ink);font-weight:500}
.btn:active{transform:translateY(1px)}.btn[aria-busy=true]{opacity:.6;pointer-events:none}
@media(hover:hover){.btn:hover{background:color-mix(in oklab,var(--act) 86%,var(--ink))}.btn.no:hover{background:var(--soft);border-color:var(--dim)}}
.link{border:0;background:none;padding:4px 0;text-decoration:underline;text-underline-offset:3px;font-weight:500;cursor:pointer}
.acts{display:grid;gap:10px}
.note{padding:11px 13px;border-radius:9px;background:var(--warnwash);font-size:15px}
.err{color:var(--bad);font-size:15px}
.foot{padding-top:14px;border-top:1px solid var(--line);font-size:14px;color:var(--dim)}
.foot b{color:var(--ink);font-weight:600;overflow-wrap:anywhere}
form:has(#look:checked) .yes{display:none}
[hidden]{display:none!important}
:focus-visible{outline:3px solid var(--act);outline-offset:2px}.in:focus-visible{outline-offset:0}
`;
/** The person's own choice of light or dark, kept by the site on this device. */
const LOOK = `try{const l=localStorage.getItem("hub-look");if(l==="light"||l==="dark")document.documentElement.dataset.look=l}catch{}`;

export interface Extra { status?: number; script?: string; css?: string; head?: Record<string, string> }
/** No form-action rule on purpose: Chrome holds it against every step after Allow, and the app decides those steps. */
export function page(title: string, body: Safe, o: Extra = {}): Response {
  const n = token(12);
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="icon" href="/icon.svg"><style nonce="${n}">${CSS}${o.css ?? ""}</style><script nonce="${n}">${LOOK}</script></head><body><main class="door"><div class="card">${body.s}</div></main>${o.script ? `<script nonce="${n}">${o.script}</script>` : ""}</body></html>`, {
    status: o.status ?? 200, headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "same-origin", "x-robots-tag": "noindex",
      "content-security-policy": `default-src 'none'; style-src 'nonce-${n}'; script-src 'nonce-${n}'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'`, ...o.head,
    },
  });
}

/** Something is wrong with the request itself. The person is never sent on from here. */
export const lost = (title: string, why: string, o: Extra = {}) => page(title, html`<h1>${title}</h1><p>${why}</p><a class="btn no" href="/">Open the hub</a>`, { status: 400, ...o });

const EYE = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
/** Signing in uses the site's own way in, then this same address opens again. */
const SIGN_IN = `const f=document.forms[0],e=document.getElementById("err"),b=f.querySelector(".btn"),w=document.getElementById("eye"),p=f.elements.password;
const say=(t)=>{e.textContent=t;e.hidden=!t};
w.addEventListener("click",()=>{const s=p.type==="password";p.type=s?"text":"password";w.setAttribute("aria-label",s?"Hide the password":"Show the password")});
f.addEventListener("submit",async(v)=>{v.preventDefault();const login=f.elements.username.value.trim(),password=p.value;if(!login||!password){say("Type your username and password.");return}say("");b.setAttribute("aria-busy","true");
try{const r=await fetch("/api/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({login,password})});if(r.ok){location.replace(location.pathname+location.search);return}const j=await r.json().catch(()=>({}));say(j.message||"Something went wrong. Try again.")}catch{say("No connection. Try again.")}b.removeAttribute("aria-busy");p.focus()});`;
export const signInPage = (app: string, action: string, why = "") => page("Sign in", html`<div class="top"><h1>Sign in to the hub</h1><p class="dim">Then you choose what ${app} may do.</p></div>
<form method="post" action="${action}"><label class="lab">Username<input class="in" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" autofocus></label>
<label class="lab">Password<span class="eye"><input class="in" type="password" name="password" autocomplete="current-password"><button type="button" id="eye" aria-label="Show the password">${EYE}</button></span></label>
<p class="err" id="err" role="alert"${why ? "" : html` hidden`}>${why}</p><button class="btn">Sign in</button></form>
<p class="s dim">Forgotten your password? Ask Harry for a private link.</p>`, { script: SIGN_IN });

export interface AllowPage {
  app: { name: string; sure: boolean }; person: string; spaces: { id: string; name: string; colour: string; looks: boolean }[]; mayYes: boolean;
  /** Where Allow leads: "claude.ai", "localhost:3118". */
  host: string; local: boolean; action: string; ticket: string;
  picked: string[]; job: "helper" | "look"; yes: boolean; why?: string;
}
const ALLOW = `const f=document.getElementById("ask"),o=document.getElementById("out"),e=document.getElementById("err");
o&&o.addEventListener("click",async()=>{try{await fetch("/api/logout",{method:"POST",headers:{"content-type":"application/json"},body:"{}"})}catch{}location.replace(location.pathname+location.search)});
f&&f.addEventListener("submit",(v)=>{const b=v.submitter,k=[...f.querySelectorAll("input[type=checkbox][name=space]")];if(b&&b.value==="allow"&&k.length&&!k.some((x)=>x.checked)){v.preventDefault();e.textContent="Tick at least one profile.";e.hidden=false;k[0].focus();return}b&&b.setAttribute("aria-busy","true")});
addEventListener("pageshow",()=>document.querySelectorAll("[aria-busy]").forEach((x)=>x.removeAttribute("aria-busy")));`;
export function allowPage(p: AllowPage): Response {
  const hex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#14432a"), name = p.app.sure ? p.app.name : "this app", onlyLooks = p.spaces.length > 0 && p.spaces.every((s) => s.looks), one = p.spaces.length === 1 ? p.spaces[0]! : null;
  const title = `Let ${name} use the hub?`, top = html`<div class="top"><h1>${title}</h1><p class="dim">You're signed in as ${p.person}. <button type="button" class="link" id="out">Not you?</button></p></div>`;
  if (!p.spaces.length) return page(title, html`${top}<p>You're not in a profile yet, so there is nothing to share. Ask Harry for a private link.</p><a class="btn no" href="/">Open the hub</a>`, { script: ALLOW });
  return page(title, html`${top}
${!p.app.sure && html`<p class="note">It calls itself “${p.app.name}”. The hub can't check that name.</p>`}
<form method="post" id="ask" action="${p.action}"><input type="hidden" name="ticket" value="${p.ticket}">
${one ? html`<p class="one"><i class="dot c0"></i><span>It will use <b>${one.name}</b>.</span></p>` : html`<fieldset><legend>Which profiles may it use?</legend>${p.spaces.map((s, i) => html`<label class="pick"><input type="checkbox" name="space" value="${s.id}"${p.picked.includes(s.id) && html` checked`}><i class="dot c${i}"></i><span><b>${s.name}</b>${s.looks && !onlyLooks && html`<small>You only look here, so it can too.</small>`}</span></label>`)}</fieldset>`}
<fieldset><legend>What may it do?</legend>
<label class="pick"><input type="radio" name="job" value="helper"${p.job === "helper" && html` checked`}><span>${onlyLooks ? html`<b>Look and leave notes</b><small>The same as you.</small>` : html`<b>Help with the work</b><small>Plan, write, upload and get posts ready. A post still needs a person's yes.</small>`}</span></label>
<label class="pick"><input type="radio" name="job" value="look" id="look"${p.job === "look" && html` checked`}><span><b>Only look</b><small>Read everything, change nothing.</small></span></label></fieldset>
${p.mayYes && html`<fieldset class="yes"><legend>May it say yes for you?</legend><label class="pick"><input type="checkbox" name="yes" value="1"${p.yes && html` checked`}><span><b>It may pass on my yes to posts</b><small>When you tell it “yes, post it”, the post goes out at its time. Your words are kept with it.</small></span></label></fieldset>`}
${p.local && html`<p class="note">This goes to a program on this computer. Only allow it if you just started it yourself.</p>`}
<p class="err" id="err" role="alert"${p.why ? "" : html` hidden`}>${p.why ?? ""}</p>
<div class="acts"><button class="btn" name="do" value="allow">Allow</button><button class="btn no" name="do" value="no">No</button></div></form>
<p class="foot">You'll go back to <b>${p.host}</b>. It can never delete anything or see a password. You can end it any time under Settings.</p>`,
  { script: ALLOW, css: p.spaces.map((s, i) => `.c${i}{background:${hex(s.colour)}}`).join("") });
}
