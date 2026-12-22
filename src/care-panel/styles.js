// ── Styles ──
import { CP_ACCENT } from "./core.js";

export const CP_CSS = `
:host { display:block; min-height:100%; background:transparent; color:var(--primary-text-color); --cp-accent:${CP_ACCENT};
  --cp-card:var(--card-background-color, #fff); --cp-muted:var(--secondary-text-color, #5b6470); --cp-line:color-mix(in srgb, var(--primary-text-color) 12%, transparent);
  --cp-tile:color-mix(in srgb, var(--primary-text-color) 5%, var(--cp-card)); --cp-shadow:0 1px 3px rgba(31,35,40,.10), 0 12px 30px rgba(60,80,130,.14);
  --cp-good:#1f7a44; --cp-warn:#a05a00; --cp-bad:#c62f2f; --cp-info:#1f62c4; --cp-idle:var(--cp-muted); --cp-cold:#0b7285; --cp-violet:#7c4fa8;
  font-family:var(--ha-font-family-body, Roboto, system-ui, sans-serif); }
:host(.dark) { --cp-accent:#c9a6dc; --cp-violet:#c9a6dc; --cp-good:#5fd39a; --cp-warn:#f0ad4e; --cp-bad:#ff8a8a; --cp-info:#7db2ff; --cp-cold:#5cc8dc;
  --cp-card:color-mix(in srgb, #fff 10%, var(--primary-background-color, #111)); --cp-shadow:inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 26px rgba(0,0,0,.45); }
* { box-sizing:border-box; }
.t-good { color:var(--cp-good); } .t-warn { color:var(--cp-warn); } .t-bad { color:var(--cp-bad); } .t-info { color:var(--cp-info); } .t-idle { color:var(--cp-idle); } .t-cold { color:var(--cp-cold); } .t-violet { color:var(--cp-violet); }
/* Top bar: the illustrated header across the page, a ground strip at its foot */
.banner { position:relative; height:90px; overflow:hidden; background:linear-gradient(#fbeedd, #fdf6ec); container:cp-bar / inline-size; }
.banner::before { content:""; position:absolute; inset:58px 0 6px; background:linear-gradient(#fffaf1, #f3e6d3); border-top:1px solid #e2cfb4; box-shadow:inset 0 -2px #fffaf1; }
.banner::after { content:""; position:absolute; inset:84px 0 0; background:repeating-linear-gradient(90deg, transparent 0 69px, rgba(60,35,15,.35) 69px 70px), linear-gradient(#c39a6b, #a87f52); }
.banner.night { background:linear-gradient(#2b2136, #3b2f45); } .banner.night::before { background:linear-gradient(#463852, #392d44); border-color:#584866; box-shadow:inset 0 -2px #463852; } .banner.night::after { background:linear-gradient(#5a4128, #46321e); }
.cp-scene { position:absolute; right:0; bottom:0; height:90px; width:784px; z-index:1; }
.htext { position:absolute; z-index:2; left:12px; top:0; bottom:8px; right:64px; display:flex; align-items:center; gap:12px; min-width:0; }
.htext ha-menu-button { flex:none; color:#1d2330; } .night .htext ha-menu-button { color:#fff; }
.hicon { flex:none; width:44px; height:44px; border-radius:50%; display:grid; place-items:center; color:var(--c); background:rgba(255,255,255,.94); box-shadow:0 2px 8px rgba(20,50,30,.2); }
.night .hicon { background:rgba(20,30,50,.86); }
.trow { display:flex; align-items:center; gap:9px; }
.tt { min-width:0; } .tt .n { font-size:20px; font-weight:700; color:#1d2330; white-space:nowrap; } .tt .sub { font-size:13px; color:#37424f; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px; }
.night .tt .n { color:#fff; } .night .tt .sub { color:rgba(255,255,255,.82); }
.pill { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:600; border-radius:999px; padding:4px 10px; background:rgba(255,255,255,.94); color:var(--c); white-space:nowrap; }
.pill::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor; }
.night .pill { background:rgba(20,30,50,.86); }
.hbtns { position:absolute; z-index:2; right:12px; top:0; bottom:8px; display:flex; align-items:center; }
.hbtn { all:unset; box-sizing:border-box; cursor:pointer; width:40px; height:40px; border-radius:50%; display:grid; place-items:center; color:#1d2330; background:rgba(255,255,255,.88); border:1px solid rgba(29,35,48,.18); }
.night .hbtn { color:#fff; background:rgba(20,30,50,.8); border-color:rgba(255,255,255,.25); }
.spin .i { animation:cp-spin 1s linear infinite; } @keyframes cp-spin { to { transform:rotate(360deg); } }
.banner .htext { right:220px; } .banner .hbtns { right:180px; }
.cp-steam { animation:cp-steam 3s ease-in-out infinite; } @keyframes cp-steam { 50% { opacity:.3; translate:0 -1px; } } .cp-fire { animation:cp-fire 1.4s ease-in-out infinite; } @keyframes cp-fire { 50% { opacity:.75; } }
.cp-ring { animation:cp-fire .5s linear infinite; } .cp-here { transform-box:fill-box; transform-origin:center; animation:cp-here 2.4s ease-in-out infinite; } @keyframes cp-here { 50% { transform:scale(1.18); } }
@container cp-bar (max-width: 1180px) { .cp-wide { display:none; } }
@container cp-bar (max-width: 620px) { .cp-window, .hbtns { display:none; } .banner .htext { right:102px; gap:8px; } .trow { flex-wrap:wrap; gap:2px 8px; } .tt .n { font-size:17px; } }
.tabs { display:flex; gap:4px; padding:0 12px; overflow-x:auto; scrollbar-width:none; background:var(--cp-card); border-bottom:1px solid var(--cp-line); position:sticky; top:0; z-index:2; }
.tabs::-webkit-scrollbar { display:none; }
.tab { all:unset; flex:none; cursor:pointer; padding:12px 10px 10px; font-size:14px; font-weight:500; color:var(--cp-muted); border-bottom:2px solid transparent; white-space:nowrap; }
.tab.active { color:var(--primary-text-color); font-weight:700; border-bottom-color:var(--cp-accent); }
.tab .ti { display:none; } .tab .cnt { font-size:11.5px; font-weight:700; color:var(--cp-warn); margin-inline-start:5px; } .tab .cnt.t-info { color:var(--cp-info); }
button:focus-visible, input:focus-visible { outline:2px solid var(--cp-accent); outline-offset:2px; }
main { max-width:1200px; margin:0 auto; padding:18px 16px 32px; container:cp-main / inline-size; }
main > .b, .col > .b, .grid > .b { min-width:0; }
.stack, .col { display:flex; flex-direction:column; gap:16px; min-width:0; }
.b:empty { display:none; }
.grid { display:grid; gap:16px; align-items:start; } .g2 { grid-template-columns:repeat(2, minmax(0,1fr)); } .g3 { grid-template-columns:repeat(3, minmax(0,1fr)); }
@container cp-main (max-width: 940px) { .g3 { grid-template-columns:repeat(2, minmax(0,1fr)); } }
@container cp-main (max-width: 700px) { .g2, .g3 { grid-template-columns:minmax(0,1fr); } }
.card { background:var(--cp-card); border-radius:16px; padding:16px; box-shadow:var(--cp-shadow); min-width:0; }
.h { display:flex; justify-content:space-between; align-items:baseline; gap:10px; margin:0 0 10px; font-size:15px; } .h span { font-size:12px; font-weight:500; color:var(--cp-muted); text-align:end; }
.split { display:grid; gap:16px; align-items:start; grid-template-columns:minmax(0,1.42fr) minmax(0,1fr); } .split.even { grid-template-columns:repeat(2, minmax(0,1fr)); }
@container cp-main (max-width: 860px) { .split, .split.even { grid-template-columns:minmax(0,1fr); } }
.h .t-good { color:var(--cp-good); } .h .t-warn { color:var(--cp-warn); } .b > .figs .fig { background:var(--cp-card); box-shadow:var(--cp-shadow); }
.ico { flex:none; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; background:color-mix(in srgb, currentColor 15%, transparent); }
.i { flex:none; display:block; }
/* Lines, tiles, figures */
.rows { display:flex; flex-direction:column; } .row { display:flex; align-items:center; gap:10px; padding:9px 0; min-width:0; } .row + .row { border-top:1px solid var(--cp-line); }
.g { flex:1; min-width:0; } .row .n, .task .n { font-size:13.5px; font-weight:600; overflow-wrap:anywhere; } .row .s:not([class*="t-"]), .task .s { color:var(--cp-muted); } .row .s, .task .s { font-size:12.5px; margin-top:1px; } .row > b { font-size:13.5px; white-space:nowrap; }
.tasks { display:flex; flex-direction:column; gap:8px; } .task { display:flex; align-items:center; flex-wrap:wrap; gap:10px; padding:10px; border-radius:10px; background:var(--cp-tile); } .task .g { flex:1 1 170px; } .task .acts { margin:0; }
.acts { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
.figs { display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px; } .fig { background:var(--cp-tile); border-radius:10px; padding:10px 12px; min-width:0; } .fig span { font-size:12px; color:var(--cp-muted); } .fig b { display:block; font-size:18px; margin-top:2px; overflow-wrap:anywhere; }
.figs + .rows, .acts + .rows, .figs + .acts { margin-top:10px; }
.track { display:block; min-width:70px; height:8px; border-radius:4px; overflow:hidden; background:color-mix(in srgb, var(--primary-text-color) 13%, transparent); } .track i { display:block; height:8px; border-radius:4px; background:currentColor; } .row .track { margin-top:6px; max-width:320px; }
/* Buttons: outlined, never filled */
.btn { font:inherit; font-size:13px; font-weight:500; min-height:36px; padding:0 13px; border-radius:18px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; white-space:nowrap; background:transparent; color:var(--primary-text-color); border:1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
.btn:not([disabled]):hover { background:color-mix(in srgb, var(--cp-accent) 8%, transparent); border-color:color-mix(in srgb, var(--cp-accent) 45%, transparent); }
.btn.on { border-color:var(--cp-accent); color:var(--cp-accent); font-weight:600; } .btn.arm { border-color:var(--cp-bad); color:var(--cp-bad); font-weight:600; } .btn.round { width:40px; height:40px; padding:0; justify-content:center; border-radius:50%; } .btn[disabled] { opacity:.5; cursor:default; }
.step { display:inline-flex; align-items:center; gap:6px; } .step b { min-width:62px; text-align:center; font-size:13.5px; }
.sw { all:unset; box-sizing:border-box; flex:none; cursor:pointer; width:44px; height:40px; display:grid; place-items:center; } .sw i { position:relative; width:40px; height:22px; border-radius:11px; background:color-mix(in srgb, var(--primary-text-color) 32%, transparent); } .sw i::after { content:""; position:absolute; top:2px; left:2px; width:18px; height:18px; border-radius:50%; background:#fff; transition:left .15s; } .sw.on i { background:var(--cp-info); } .sw.on i::after { left:20px; } .sw:focus-visible { outline:2px solid var(--cp-accent); }
.muted { color:var(--cp-muted); font-size:13px; font-weight:400; } p.muted { margin:0 0 8px; line-height:1.45; }
.sub { display:flex; justify-content:space-between; gap:10px; margin:16px 0 6px; font-size:13.5px; } .sub span { font-weight:500; font-size:12px; color:var(--cp-muted); text-align:end; }
.acts.first { margin:0 0 12px; }
.form { display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px; } .form .acts, .form p { grid-column:1 / -1; margin:0; font-size:13px; } .form label, .field { display:flex; flex-direction:column; gap:4px; font-size:12.5px; color:var(--cp-muted); } .field { max-width:320px; }
input, select { font:inherit; font-size:14px; min-height:40px; min-width:0; padding:0 10px; box-sizing:border-box; color:var(--primary-text-color); background:var(--cp-card); border:1px solid color-mix(in srgb, var(--primary-text-color) 22%, transparent); border-radius:10px; } :host(.dark) { color-scheme:dark; } select { max-width:100%; font-size:13px; } select:focus-visible { outline:2px solid var(--cp-accent); outline-offset:2px; }
.empty { font-size:13.5px; color:var(--cp-muted); margin:4px 0; }
.toast { position:sticky; bottom:16px; z-index:5; margin:16px auto 0; width:fit-content; max-width:100%; padding:10px 16px; border-radius:10px; font-size:13.5px; color:var(--cp-bad); background:var(--cp-card); box-shadow:var(--cp-shadow); }
.top { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; margin-bottom:10px; } .end { text-align:end; } .end b { display:block; font-size:17px; } .huge { font-size:34px; font-weight:700; line-height:1.15; letter-spacing:-.02em; } .note { margin:10px 0 0 !important; }
.hd { display:flex; align-items:center; gap:12px; min-width:0; } .hd .muted { display:block; margin-top:2px; } .card.alert { box-shadow:var(--cp-shadow), inset 0 0 0 2px var(--cp-bad); } .going { margin:0; font-size:13.5px; font-weight:600; }
a.btn { text-decoration:none; padding-inline-start:8px; } a.btn.round { padding:0; } .btn .ico { background:none; }
.tag { font-size:12px; font-weight:600; padding:3px 9px; border-radius:999px; white-space:nowrap; background:color-mix(in srgb, currentColor 13%, transparent); }
.plan { display:block; width:100%; height:auto; } .plan text { font-size:11.5px; fill:var(--primary-text-color); } .plan .rn { font-size:13px; font-weight:600; }
.b > .figs .fig b { font-size:19px; } .heat { display:block; width:100%; height:auto; } .heat text { font-size:11.5px; fill:var(--cp-muted); } .heat .on { fill:var(--primary-text-color); font-weight:600; }
.grid7 { display:grid; grid-template-columns:minmax(70px, 1.6fr) repeat(var(--n), minmax(0, 1fr)); gap:8px 4px; align-items:center; font-size:13px; text-align:center; } .grid7 b { font-size:12px; font-weight:500; color:var(--cp-muted); } .grid7 .nm { text-align:start; overflow-wrap:anywhere; } .grid7 i { font-style:normal; font-weight:700; justify-self:center; width:26px; height:26px; border-radius:50%; display:grid; place-items:center; background:color-mix(in srgb, currentColor 14%, transparent); }
.row + .form { border-top:1px solid var(--cp-line); } .rows + .form { margin-top:12px; } .field { margin-bottom:10px; max-width:none; } .row .btn { flex:none; } input[type="time"] { max-width:132px; }
/* On a phone: the tabs as round icons, and in an alert what is happening right under it */
@media (max-width: 620px) { .tabs { justify-content:space-between; padding:8px 12px; } .tab { position:relative; width:42px; height:42px; padding:0; box-sizing:border-box; display:grid; place-items:center; border-radius:50%; border:1px solid var(--cp-line); } .tab.active { color:var(--cp-accent); border-color:var(--cp-accent); } .tab .ti { display:block; }
  .tab .tl { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); } .tab .cnt { position:absolute; top:-5px; right:-5px; min-width:17px; margin:0; padding:1px 4px; border-radius:9px; text-align:center; color:#fff; background:var(--error-color, #db4437); } }
@container cp-main (max-width: 860px) { .split.now { display:flex; flex-direction:column; align-items:stretch; } .split.now .col { display:contents; } .split.now [data-b="state"] { order:-2; } .split.now [data-b="ladder"] { order:-1; } }
@media (prefers-reduced-motion: reduce) { * { animation:none !important; transition:none !important; } }
`;
