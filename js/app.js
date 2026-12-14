/* SiRapor-KO SD — js/app.js (dibangkitkan oleh build.py; sunting sumber di src/) */
(function () {
'use strict';
/* ==========================================================================
   SiRapor-KO SD — js/app.js (frontend statis GitHub Pages + PWA)
   Backend: REST API Google Apps Script (POST text/plain → JSON), URL di js/config.js.
   Prinsip turbo:
   1) SPA            : semua halaman dirender di browser, pindah menu 0 ms, 0 panggilan.
   2) Optimistic UI  : perubahan langsung tampil, dikirim di latar lewat antrean Q
                       (aksi 'sync', digabung per mapel/rombel, aman saat offline).
   3) Cache berlapis : data siswa/nilai di sessionStorage (hilang saat tab ditutup),
                       kerangka (setting, mapel, rombel) di localStorage → buka instan;
                       server: CacheService berversi.
   4) Jaringan hemat : login + boot 1 panggilan; baca pada tik yang sama digabung
                       jadi 1 'batch'; baca diulang otomatis; tulis tidak pernah diulang
                       diam-diam; semester lain diambil lebih dulu saat idle.
   ========================================================================== */

/* ===================== 1. KONSTANTA & UTILITAS ===================== */
const CFG = window.CONFIG || {};
/** Info publik (nama sekolah, wallpaper login) — diisi dari cache lalu 'publik.info'. */
let BOOT = { setup: true, version: '', sekolah: 'SD Negeri Pondok Kelor', tahun: '', logo: '', wallpaper: { url: '', opacity: 35, blur: 0 } };
const RC = window.RaporCalc;
const ICONS = {"cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\"/><path d=\"M22 10v6\"/><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\"/>", "dash": "<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/>", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>", "pen": "<path d=\"M12 20h9\"/><path d=\"M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z\"/><path d=\"m15 5 3 3\"/>", "sparkles": "<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>", "calcheck": "<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"m9 16 2 2 4-4\"/>", "table": "<path d=\"M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18\"/>", "printer": "<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\"/>", "settings": "<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "usercog": "<circle cx=\"18\" cy=\"15\" r=\"3\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M10 15H6a4 4 0 0 0-4 4v2\"/><path d=\"m21.7 16.4-.9-.3\"/><path d=\"m15.2 13.9-.9-.3\"/><path d=\"m16.6 18.7.3-.9\"/><path d=\"m19.1 12.2.3-.9\"/><path d=\"m19.6 18.7-.4-1\"/><path d=\"m16.8 12.3-.4-1\"/><path d=\"m14.3 16.6 1-.4\"/><path d=\"m20.7 13.8 1-.4\"/>", "bell": "<path d=\"M10.268 21a2 2 0 0 0 3.464 0\"/><path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\"/>", "down": "<path d=\"m6 9 6 6 6-6\"/>", "right": "<path d=\"m9 18 6-6-6-6\"/>", "left": "<path d=\"m15 18-6-6 6-6\"/>", "up": "<path d=\"m18 15-6-6-6 6\"/>", "calendar": "<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/>", "refresh": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>", "plus": "<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>", "edit": "<path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\"/><path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\"/>", "trash": "<path d=\"M3 6h18\"/><path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\"/><path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\"/><line x1=\"10\" x2=\"10\" y1=\"11\" y2=\"17\"/><line x1=\"14\" x2=\"14\" y1=\"11\" y2=\"17\"/>", "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "eyeoff": "<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"/><path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"/><path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"/><path d=\"m2 2 20 20\"/>", "download": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"7 10 12 15 17 10\"/><line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\"/>", "upload": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"17 8 12 3 7 8\"/><line x1=\"12\" x2=\"12\" y1=\"3\" y2=\"15\"/>", "xls": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M8 13h2\"/><path d=\"M14 13h2\"/><path d=\"M8 17h2\"/><path d=\"M14 17h2\"/>", "file": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/>", "lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>", "unlock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 9.9-1\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "checkc": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>", "x": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>", "warn": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>", "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/>", "logout": "<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><polyline points=\"16 17 21 12 16 7\"/><line x1=\"21\" x2=\"9\" y1=\"12\" y2=\"12\"/>", "moon": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>", "menu": "<line x1=\"4\" x2=\"20\" y1=\"12\" y2=\"12\"/><line x1=\"4\" x2=\"20\" y1=\"6\" y2=\"6\"/><line x1=\"4\" x2=\"20\" y1=\"18\" y2=\"18\"/>", "more": "<circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/><circle cx=\"5\" cy=\"12\" r=\"1\"/>", "award": "<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\"/><circle cx=\"12\" cy=\"8\" r=\"6\"/>", "trophy": "<path d=\"M6 9H4.5a2.5 2.5 0 0 1 0-5H6\"/><path d=\"M18 9h1.5a2.5 2.5 0 0 0 0-5H18\"/><path d=\"M4 22h16\"/><path d=\"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22\"/><path d=\"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22\"/><path d=\"M18 2H6v7a6 6 0 0 0 12 0V2Z\"/>", "book": "<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>", "clist": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M12 11h4\"/><path d=\"M12 16h4\"/><path d=\"M8 11h.01\"/><path d=\"M8 16h.01\"/>", "ccheck": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"m9 14 2 2 4-4\"/>", "badge": "<path d=\"M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M5 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z\"/><path d=\"M7 16.5 8 22l-3-1-3 1 1-5.5\"/>", "archive": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\"/><path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\"/><path d=\"M10 12h4\"/>", "move": "<path d=\"m16 3 4 4-4 4\"/><path d=\"M20 7H4\"/><path d=\"m8 21-4-4 4-4\"/><path d=\"M4 17h16\"/>", "userplus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\"/><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\"/>", "usercheck": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><polyline points=\"16 11 18 13 22 9\"/>", "save": "<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/><path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\"/><path d=\"M7 3v4a1 1 0 0 0 1 1h7\"/>", "filter": "<polygon points=\"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3\"/>", "ext": "<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>", "minus": "<path d=\"M5 12h14\"/>", "zin": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\"/><line x1=\"11\" x2=\"11\" y1=\"8\" y2=\"14\"/><line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\"/>", "zout": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\"/><line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\"/>", "db": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M3 5V19A9 3 0 0 0 21 19V5\"/><path d=\"M3 12A9 3 0 0 0 21 12\"/>", "wand": "<path d=\"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72\"/><path d=\"m14 7 3 3\"/><path d=\"M5 6v4\"/><path d=\"M19 14v4\"/><path d=\"M10 2v2\"/><path d=\"M7 8H3\"/><path d=\"M21 16h-4\"/><path d=\"M11 3H9\"/>", "tup": "<polyline points=\"22 7 13.5 15.5 8.5 10.5 2 17\"/><polyline points=\"16 7 22 7 22 13\"/>", "tdown": "<polyline points=\"22 17 13.5 8.5 8.5 13.5 2 7\"/><polyline points=\"16 17 22 17 22 11\"/>", "activity": "<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>", "school": "<path d=\"M14 22v-4a2 2 0 1 0-4 0v4\"/><path d=\"m18 10 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.382a1 1 0 0 1 .553-.894L6 10\"/><path d=\"M18 5v17\"/><path d=\"m4 6 7.106-3.553a2 2 0 0 1 1.788 0L20 6\"/><path d=\"M6 5v17\"/><circle cx=\"12\" cy=\"9\" r=\"2\"/>", "building": "<path d=\"M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z\"/><path d=\"M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2\"/><path d=\"M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2\"/><path d=\"M10 6h4\"/><path d=\"M10 10h4\"/><path d=\"M10 14h4\"/><path d=\"M10 18h4\"/>", "layers": "<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/>", "calc": "<rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\"/><line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\"/><line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\"/><path d=\"M16 10h.01\"/><path d=\"M12 10h.01\"/><path d=\"M8 10h.01\"/><path d=\"M12 14h.01\"/><path d=\"M8 14h.01\"/><path d=\"M12 18h.01\"/><path d=\"M8 18h.01\"/>", "key": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"/><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>", "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>", "home": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>", "chart": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16 14\"/>", "cloud": "<path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z\"/>", "cloudoff": "<path d=\"m2 2 20 20\"/><path d=\"M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193\"/><path d=\"M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07\"/>", "loader": "<path d=\"M21 12a9 9 0 1 1-6.219-8.56\"/>", "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>", "mail": "<rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\"/><path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\"/>", "shield": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/>", "palette": "<circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\"/><path d=\"M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z\"/>", "image": "<path d=\"M16 5h6\"/><path d=\"M19 2v6\"/><path d=\"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5\"/><path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/>", "fileup": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M12 12v6\"/><path d=\"m15 15-3-3-3 3\"/>", "listcheck": "<path d=\"m3 17 2 2 4-4\"/><path d=\"m3 7 2 2 4-4\"/><path d=\"M13 6h8\"/><path d=\"M13 12h8\"/><path d=\"M13 18h8\"/>", "medal": "<path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\"/><path d=\"M11 12 5.12 2.2\"/><path d=\"m13 12 5.88-9.8\"/><path d=\"M8 7h8\"/><circle cx=\"12\" cy=\"17\" r=\"5\"/><path d=\"M12 18v-2h-.5\"/>", "heart": "<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>", "msg": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/>", "merge": "<circle cx=\"18\" cy=\"18\" r=\"3\"/><circle cx=\"6\" cy=\"6\" r=\"3\"/><path d=\"M6 21V9a9 9 0 0 0 9 9\"/>", "history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/><path d=\"M12 7v5l4 2\"/>", "alert": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"/><line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"/>", "book2": "<path d=\"M10 2v8l3-3 3 3V2\"/><path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20\"/>", "grid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>", "hand": "<path d=\"M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2\"/><path d=\"M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2\"/><path d=\"M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8\"/><path d=\"M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15\"/>", "arrowr": "<path d=\"M5 12h14\"/><path d=\"m12 5 7 7-7 7\"/>", "stamp": "<path d=\"M5 22h14\"/><path d=\"M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1.5c0-.66-.26-1.3-.73-1.77Z\"/><path d=\"M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-3-3c-1.66 0-3 1-3 3s1 2 1 3.5V13\"/>", "sheet": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"/><line x1=\"3\" x2=\"21\" y1=\"9\" y2=\"9\"/><line x1=\"3\" x2=\"21\" y1=\"15\" y2=\"15\"/><line x1=\"9\" x2=\"9\" y1=\"9\" y2=\"21\"/><line x1=\"15\" x2=\"15\" y1=\"9\" y2=\"21\"/>", "plusc": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M8 12h8\"/><path d=\"M12 8v8\"/>", "send": "<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\"/><path d=\"m21.854 2.147-10.94 10.939\"/>", "star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/>", "walk": "<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z\"/><path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z\"/><path d=\"M16 17h4\"/><path d=\"M4 13h4\"/>", "pie": "<path d=\"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z\"/><path d=\"M21.21 15.89A10 10 0 1 1 8 2.83\"/>", "hash": "<line x1=\"4\" x2=\"20\" y1=\"9\" y2=\"9\"/><line x1=\"4\" x2=\"20\" y1=\"15\" y2=\"15\"/><line x1=\"10\" x2=\"8\" y1=\"3\" y2=\"21\"/><line x1=\"16\" x2=\"14\" y1=\"3\" y2=\"21\"/>", "cal2": "<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/>", "type": "<polyline points=\"4 7 4 4 20 4 20 7\"/><line x1=\"9\" x2=\"15\" y1=\"20\" y2=\"20\"/><line x1=\"12\" x2=\"12\" y1=\"4\" y2=\"20\"/>", "list": "<path d=\"M3 12h.01\"/><path d=\"M3 18h.01\"/><path d=\"M3 6h.01\"/><path d=\"M8 12h13\"/><path d=\"M8 18h13\"/><path d=\"M8 6h13\"/>", "gauge": "<path d=\"m12 14 4-4\"/><path d=\"M3.34 19a10 10 0 1 1 17.32 0\"/>", "idcard": "<path d=\"M16 10h2\"/><path d=\"M16 14h2\"/><path d=\"M6.17 15a3 3 0 0 1 5.66 0\"/><circle cx=\"9\" cy=\"11\" r=\"2\"/><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/>", "rotate": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>", "scroll": "<path d=\"M15 12h-5\"/><path d=\"M15 8h-5\"/><path d=\"M19 17V5a2 2 0 0 0-2-2H4\"/><path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\"/>", "kanban": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M8 7v7\"/><path d=\"M12 7v4\"/><path d=\"M16 7v9\"/>", "share": "<path d=\"M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8\"/><polyline points=\"16 6 12 2 8 6\"/><line x1=\"12\" x2=\"12\" y1=\"2\" y2=\"15\"/>"};
const ROLE = { ADMIN: 'Admin', WALI: 'Wali Kelas', GURU: 'Guru Mapel', KEPSEK: 'Kepala Sekolah' };
const AGAMA = { 1: 'Islam', 2: 'Kristen', 3: 'Katolik', 4: 'Hindu', 5: 'Buddha', 6: 'Khonghucu', 7: 'Kepercayaan' };
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const SEM_LABEL = { 1: '1 (Ganjil)', 2: '2 (Genap)' };
const PRED_COLOR = { A: '#2E9E5B', B: '#1E4D8C', C: '#F2B01E', D: '#D64545' };
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const num = v => RC.num(v);
const toks = s => String(s || '').split(/[,;]/).map(t => t.trim()).filter(Boolean);
const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
const sum = arr => arr.reduce((a, b) => a + (Number(b) || 0), 0);

/** localStorage aman (fallback memori bila diblokir, mis. iframe pihak ketiga di Safari). */
const LS = {
  p: 'sirapor_', mem: {},
  get(k, d = null) { try { const v = localStorage.getItem(this.p + k); return v == null ? (k in this.mem ? this.mem[k] : d) : JSON.parse(v); } catch (e) { return k in this.mem ? this.mem[k] : d; } },
  set(k, v) {
    this.mem[k] = v;
    try { localStorage.setItem(this.p + k, JSON.stringify(v)); return true; }
    catch (e) { this.prune(); try { localStorage.setItem(this.p + k, JSON.stringify(v)); } catch (e2) { } return false; }
  },
  del(k) { delete this.mem[k]; try { localStorage.removeItem(this.p + k); } catch (e) { } },
  prune() { try { const idx = this.get('rd_idx', []); while (idx.length > 2) this.del(idx.shift()); this.set('rd_idx', idx); } catch (e) { } }
};
/** sessionStorage aman: data siswa & nilai (sensitif) hanya hidup selama tab terbuka. */
const SS = {
  p: 'sirapor_', mem: {},
  get(k, d = null) { try { const v = sessionStorage.getItem(this.p + k); return v == null ? (k in this.mem ? this.mem[k] : d) : JSON.parse(v); } catch (e) { return k in this.mem ? this.mem[k] : d; } },
  set(k, v) {
    this.mem[k] = v;
    try { sessionStorage.setItem(this.p + k, JSON.stringify(v)); return true; }
    catch (e) { this.prune(); try { sessionStorage.setItem(this.p + k, JSON.stringify(v)); } catch (e2) { } return false; }
  },
  del(k) { delete this.mem[k]; try { sessionStorage.removeItem(this.p + k); } catch (e) { } },
  prune() { try { const idx = this.get('rd_idx', []); while (idx.length > 2) this.del(idx.shift()); this.set('rd_idx', idx); } catch (e) { } },
  clear() { this.mem = {}; try { Object.keys(sessionStorage).filter(k => k.indexOf(this.p) === 0).forEach(k => sessionStorage.removeItem(k)); } catch (e) { } }
};
function saveRdCache(key, raw) {
  const idx = (SS.get('rd_idx', []) || []).filter(k => k !== key);
  idx.push(key); while (idx.length > 6) SS.del(idx.shift());
  SS.set('rd_idx', idx); SS.set(key, raw);
}
/** Kerangka boot: bagian non-sensitif di localStorage (buka PWA instan), daftar pengguna di sessionStorage. */
function saveBootCache(b) {
  if (!b || !b.user) return;
  const u = b.user.Username;
  LS.set('boot_' + u, Object.assign({}, b, { rd: null, users: [] }));
  SS.set('users_' + u, b.users || []);
}
function loadBootCache(u) {
  const b = LS.get('boot_' + u); if (!b) return null;
  return Object.assign({}, b, { users: SS.get('users_' + u, []) || [] });
}

function tglID(v) {
  if (!v) return '';
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : String(v);
}
function todayISO() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hm(d = new Date()) { return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; }
function waktuID(iso) { if (!iso) return '-'; const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/); if (!m) return iso; return `${+m[3]} ${BULAN[+m[2] - 1].slice(0, 3)} ${m[1]}${m[4] ? ', ' + m[4] + '.' + m[5] : ''}`; }
function uid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function initials(n) { const p = String(n || '?').replace(/[,.].*$/, '').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }
function fmt1(n) { return n == null || isNaN(n) ? '-' : (Math.round(n * 10) / 10).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
function byPresensi(a, b) { return (num(a.No_Presensi) ?? 999) - (num(b.No_Presensi) ?? 999) || String(a.Nama_Siswa).localeCompare(String(b.Nama_Siswa), 'id'); }
function opt(v, label, sel) { return `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(label)}</option>`; }
function predBadge(p) { return p ? `<span class="pred pred-${p}">${p}</span>` : '<span class="faint">–</span>'; }
function kapBadge(c) { const cls = { M: 'pred-M', C: 'pred-C2', B: 'pred-B2', BB: 'pred-BB' }[c]; return c ? `<span class="pred ${cls}" title="${esc(RC.NAMA_CAPAIAN[c])}">${c}</span>` : ''; }

/* ===================== 2. STATE ===================== */
const S = {
  token: null, user: null, setting: {}, kktp: {}, mapel: [], ekskul: [], dpl: [], rombels: [], users: [],
  ctx: { tahun: '', semester: '1', rombelId: '' }, rd: null, page: 'dashboard', rendered: {}, ver: 0,
  charts: {}, ringkasan: null, ui: {}, loadingRd: false
};
const MEMO = new Map();
function memo(key, fn) { const k = S.ver + '|' + key; if (MEMO.has(k)) return MEMO.get(k); const v = fn(); MEMO.set(k, v); return v; }
/** Data berubah: kosongkan memo; halaman lain ditandai perlu render ulang. */
function touch() { S.ver++; MEMO.clear(); S.rendered = { [S.page]: true }; renderKpis(); }
/** Data berubah dan halaman aktif harus digambar ulang. */
function refresh() { S.ver++; MEMO.clear(); S.rendered = {}; renderKpis(); renderPage(S.page); }
const ui = (page, key, def) => { S.ui[page] = S.ui[page] || {}; if (!(key in S.ui[page])) S.ui[page][key] = def; return S.ui[page][key]; };
const setUi = (page, key, val) => { S.ui[page] = S.ui[page] || {}; S.ui[page][key] = val; LS.set('ui', S.ui); };

/* ---------- Peran & hak akses (cermin RBAC server) ---------- */
const isAdmin = () => S.user?.Peran === ROLE.ADMIN;
const isKepsek = () => S.user?.Peran === ROLE.KEPSEK;
const isGuru = () => S.user?.Peran === ROLE.GURU;
const rombel = () => S.rombels.find(r => r.ID_Rombel === S.ctx.rombelId) || null;
const fase = () => rombel()?.Fase || 'A';
function isWaliOf(r = rombel()) {
  if (!r || !S.user) return false;
  if (isAdmin()) return true;
  return S.user.Peran === ROLE.WALI && (String(r.Username_Wali).toLowerCase() === S.user.Username.toLowerCase() || toks(S.user.Penugasan_Rombel).includes(r.ID_Rombel));
}
function mapelBy(kode) { return S.mapel.find(m => m.Kode === kode) || null; }
function canEditMapel(kode, r = rombel()) {
  if (!S.user || !r) return false;
  if (isAdmin()) return true;
  if (isKepsek()) return false;
  if (S.user.Peran === ROLE.WALI) return isWaliOf(r);
  const t = toks(S.user.Penugasan_Mapel), m = mapelBy(kode);
  return t.includes('ALL') || t.includes(kode) || (m?.Kelompok === 'Agama' && t.includes('AGAMA'));
}
function rombelLabel(r, withFase) { if (!r) return '—'; return `Kelas ${RC.ejaanKelas(r.Kelas)} ${r.Nama_Kelas}${withFase ? ' · Fase ' + r.Fase : ''}`; }

/* ---------- Data turunan (memo per versi data) ---------- */
const blankTP = () => Array.from({ length: 8 }, (_, i) => ({ Teks_TP: '', Masuk_NTS: i < 4 ? 'Ya' : 'Tidak' }));
function siswaSemua() { return memo('siswaAll', () => (S.rd?.siswa || []).filter(s => s.Status !== 'Dihapus').sort(byPresensi)); }
function siswaAktif() { return memo('siswaAktif', () => siswaSemua().filter(s => s.Status !== 'Pindah')); }
function siswaById(id) { return (S.rd?.siswa || []).find(s => s.ID_Siswa === id) || null; }
function mapelR() { return memo('mapelR', () => RC.mapelRombel(S.mapel, fase())); }
const opsiSeni = () => ({ seni: S.setting.Cetak_Seni === 'semua' ? 'semua' : 'dipilih' });
function mapelSiswa(s) { return memo('ms|' + s.ID_Siswa, () => RC.mapelSiswa(S.mapel, s, fase(), opsiSeni())); }
function frasaMap(kode) {
  const f = S.rd?.frasa || {};
  return kode === 'KOKU' ? Object.assign({}, f['*KOKU'], f.KOKU) : Object.assign({}, f['*'], f[kode]);
}
function tpCfg(kode) { return S.rd?.tp?.[kode] || blankTP(); }
function nilaiRow(id, kode) { return S.rd?.nilai?.[kode]?.[id] || null; }
function calcN(s, kode) {
  return memo('n|' + s.ID_Siswa + '|' + kode, () => RC.hitungNilai(nilaiRow(s.ID_Siswa, kode), { tp: tpCfg(kode), frasa: frasaMap(kode), panggilan: RC.panggilan(s), kktp: S.kktp }));
}
function kktpMapel(kode) { const m = mapelBy(kode); const v = S.kktp.Mode === 'Multi' ? num(m?.KKTP) : num(S.kktp.KKM_Tunggal); return v ?? 70; }
function siswaUntukMapel(kode) {
  const m = mapelBy(kode); if (!m) return [];
  return siswaAktif().filter(s => {
    if (m.Kelompok === 'Agama') return String(s.Kode_Agama) === String(m.Kode_Agama);
    if (m.Kelompok === 'Seni Pilihan' && opsiSeni().seni !== 'semua' && s.Seni_Pilihan) return s.Seni_Pilihan === m.Kode;
    return true;
  });
}
function temaPasangan(t) { const p = []; for (let i = 1; i <= 8; i++) p.push({ Dimensi: t?.['Dimensi_' + i] || '', Subdimensi: t?.['Subdimensi_' + i] || '' }); return p; }
function dplTeks(pas) {
  if (S.setting.Teks_Kokurikuler !== 'deskriptor') return null;
  return (idx, cap) => {
    const sub = pas[idx].Subdimensi;
    const hit = S.dpl.find(d => d.Subdimensi === sub && d.Fase === fase()) || S.dpl.find(d => d.Subdimensi === sub);
    if (!hit) return '';
    return cap === 'M' ? hit.Mahir : cap === 'C' ? hit.Cakap : hit.Berkembang;
  };
}
function calcK(s, tema) {
  return memo('k|' + s.ID_Siswa + '|' + tema.ID_Tema, () => {
    const pas = temaPasangan(tema);
    return RC.hitungKoku(S.rd?.koku?.[tema.ID_Tema]?.[s.ID_Siswa], { pasangan: pas, frasa: frasaMap('KOKU'), panggilan: RC.panggilan(s), judul: tema.Judul_Tema, kktp: S.kktp, teks: dplTeks(pas) });
  });
}
function temaList() { return memo('tema', () => (S.rd?.tema || []).slice().sort((a, b) => (num(a.Slot) || 9) - (num(b.Slot) || 9))); }
function rekapOf(id) { return S.rd?.rekap?.[id] || {}; }

/** Leger: kolom agama digabung, seni yang tidak dipilih = '-', jumlah & ranking kompetisi. */
function leger() {
  return memo('leger', () => {
    const ms = mapelR();
    const cols = [];
    if (ms.some(m => m.Kelompok === 'Agama')) cols.push({ key: 'AGAMA', label: 'Agama-BP', nama: 'Pendidikan Agama dan Budi Pekerti' });
    ms.filter(m => m.Kelompok !== 'Agama').forEach(m => cols.push({ key: m.Kode, label: m.Singkatan || m.Kode, nama: m.Nama_Rapor, m }));
    const rows = siswaAktif().map(s => {
      const vals = cols.map(c => {
        if (c.key === 'AGAMA') { const a = ms.find(m => m.Kelompok === 'Agama' && String(m.Kode_Agama) === String(s.Kode_Agama)); return a ? calcN(s, a.Kode).Nilai_Rapor : null; }
        if (c.m.Kelompok === 'Seni Pilihan' && opsiSeni().seni !== 'semua' && s.Seni_Pilihan && s.Seni_Pilihan !== c.key) return undefined;
        return calcN(s, c.key).Nilai_Rapor;
      });
      const nums = vals.filter(v => typeof v === 'number');
      return { s, vals, jumlah: nums.length ? sum(nums) : null, rata: nums.length ? sum(nums) / nums.length : null };
    });
    const ranks = RC.ranking(rows.map(r => r.jumlah));
    rows.forEach((r, i) => { r.rank = ranks[i]; });
    const colStats = cols.map((c, ci) => {
      const v = rows.map(r => r.vals[ci]).filter(x => typeof x === 'number');
      return { max: v.length ? Math.max(...v) : null, min: v.length ? Math.min(...v) : null, avg: v.length ? sum(v) / v.length : null, n: v.length };
    });
    const j = rows.map(r => r.jumlah).filter(x => x != null);
    return { cols, rows, colStats, jStat: { max: j.length ? Math.max(...j) : null, min: j.length ? Math.min(...j) : null, avg: j.length ? sum(j) / j.length : null } };
  });
}
function rankOf(id) { const r = leger().rows.find(x => x.s.ID_Siswa === id); return r ? r.rank : ''; }

/** Statistik kelengkapan & predikat untuk dashboard (difilter mapel bila guru mapel). */
function stats() {
  return memo('stats', () => {
    const scope = k => !isGuru() || canEditMapel(k);
    const perMapel = {}, pred = { A: 0, B: 0, C: 0, D: 0 }, dList = [];
    let exp = 0, fill = 0, tuntas = 0, bawah = 0;
    siswaAktif().forEach(s => {
      mapelSiswa(s).forEach(m => {
        if (!scope(m.Kode)) return;
        const pm = perMapel[m.Kode] = perMapel[m.Kode] || { m, exp: 0, fill: 0, total: 0 };
        pm.exp++; exp++;
        const c = calcN(s, m.Kode);
        if (c.Nilai_Rapor != null) {
          pm.fill++; fill++; pm.total += c.Nilai_Rapor; pred[c.Predikat]++;
          if (c.Nilai_Rapor >= kktpMapel(m.Kode)) tuntas++; else bawah++;
          if (c.Predikat === 'D') dList.push({ s, m, nilai: c.Nilai_Rapor });
        }
      });
    });
    return { exp, fill, persen: pct(fill, exp), pred, dList, tuntas, bawah, perMapel: Object.values(perMapel).sort((a, b) => (num(a.m.Urutan) || 99) - (num(b.m.Urutan) || 99)), dSiswa: new Set(dList.map(d => d.s.ID_Siswa)).size };
  });
}

/* ===================== 3. API (REST: fetch POST text/plain → JSON) ===================== */
let BUSY = 0;
function setBusy(d) {
  BUSY = Math.max(0, BUSY + d);
  const el = $('#topProgress'); if (!el) return;
  if (BUSY > 0) { el.classList.remove('done'); void el.offsetWidth; el.classList.add('on'); }
  else { el.classList.remove('on'); el.classList.add('done'); }
}
/* Aksi BACA: boleh diulang otomatis & digabung dalam 1 'batch'. Selain ini = TULIS (tidak diulang diam-diam). */
const BACA = new Set(['publik.info', 'auth.boot', 'rombel.data', 'ringkasan.sekolah']);
const NET = { ms: 0, v: '', calls: 0, log: [] };
const KODE = { AUTH_REQUIRED: 'AUTH', SERVER_BUSY: 'BUSY' };
const jeda = ms => new Promise(r => setTimeout(r, ms));
function apiErr(code, message) { const e = new Error(message || 'Terjadi kesalahan.'); e.code = KODE[code] || code || 'ERROR'; return e; }
function urlOk() { return CFG.GAS_API_URL && /^https?:/.test(CFG.GAS_API_URL) && !/GANTI|XXXX/.test(CFG.GAS_API_URL); }

/** Satu POST ke GAS. text/plain = simple request → TANPA preflight CORS. Batas waktu 45 dtk. */
function kirim(body, bolehUlang, coba = 0) {
  if (!urlOk()) return Promise.reject(apiErr('SETUP', 'Alamat server belum diatur. Isi GAS_API_URL di js/config.js dengan URL /exec Apps Script.'));
  const ctrl = window.AbortController ? new AbortController() : null;
  const batas = setTimeout(() => ctrl && ctrl.abort(), 45000);
  NET.calls++;
  return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
    .then(r => { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }, err => {
      clearTimeout(batas);
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(() => kirim(body, bolehUlang, coba + 1)).then(res => ({ __res: res }));
      throw apiErr('NETWORK', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
    })
    .then(t => {
      if (t && t.__res) return t.__res;
      let res; try { res = JSON.parse(t); } catch (e) { throw apiErr('SETUP', 'Respons server bukan JSON. Pastikan URL berakhiran /exec dan deployment diakses "Anyone".'); }
      NET.ms = res.ms || 0; NET.v = res.v || NET.v;
      NET.log.push({ a: body.action, ms: res.ms, cached: !!res.cached }); if (NET.log.length > 30) NET.log.shift();
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(() => kirim(body, bolehUlang, coba + 1));
      return res;
    });
}
function hasil(action, res) {
  if (res && res.ok) return res.data;
  const er = (res && res.error) || {};
  const e = apiErr(er.code, er.message);
  if (e.code === 'AUTH' && action !== 'auth.login') sessionExpired(er.message);
  throw e;
}
/* Penggabung baca: semua baca pada tik yang sama → 1 POST 'batch' (maks. 10). */
let ANTRE = null;
function bacaGabung(action, payload, diam) {
  return new Promise((ok, gagal) => {
    if (!ANTRE) { ANTRE = []; setTimeout(kirimAntre, 0); }
    ANTRE.push({ action, payload, ok, gagal, diam });
  });
}
function kirimAntre() {
  const q = ANTRE; ANTRE = null;
  while (q.length) {
    const paket = q.splice(0, 10), terlihat = paket.some(j => !j.diam);
    if (terlihat) setBusy(1);
    const req = paket.length === 1 ? { action: paket[0].action, token: S.token, payload: paket[0].payload }
      : { action: 'batch', token: S.token, payload: { calls: paket.map(j => ({ action: j.action, payload: j.payload })) } };
    kirim(req, true).then(res => {
      if (paket.length === 1) { try { paket[0].ok(hasil(paket[0].action, res)); } catch (e) { paket[0].gagal(e); } return; }
      if (!res.ok) { paket.forEach(j => { try { hasil(j.action, res); } catch (e) { j.gagal(e); } }); return; }
      paket.forEach((j, i) => { try { j.ok(hasil(j.action, res.data[i])); } catch (e) { j.gagal(e); } });
    }, e => paket.forEach(j => j.gagal(e))).finally(() => { if (terlihat) setBusy(-1); });
  }
}
/** Panggil API. Baca → digabung & diulang otomatis; tulis → langsung, sekali. opts.diam = tanpa bilah progres. */
function api(action, payload = {}, opts = {}) {
  if (BACA.has(action)) return bacaGabung(action, payload, !!opts.diam);
  if (!opts.diam) setBusy(1);
  return kirim({ action, token: S.token, payload }, false).then(res => hasil(action, res)).finally(() => { if (!opts.diam) setBusy(-1); });
}
/** Bangunkan mesin GAS & isi cache server selagi pengguna mengetik (maks. 1×/4 menit). */
function hangatkan(lingkup) {
  try {
    if (!urlOk()) return; const k = 'warm_' + lingkup, t = +SS.get(k, 0) || 0;
    if (Date.now() - t < 240000) return; SS.set(k, Date.now());
    fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(() => { });
  } catch (e) { }
}
/** Ambil lebih dulu (saat idle) data rombel yang kemungkinan besar dibuka berikutnya. */
function prefetchRd(ctx) {
  if (!S.token || !ctx || !ctx.rombelId || SS.get(rdKey(ctx))) return;
  const run = () => api('rombel.data', { rombelId: ctx.rombelId, semester: ctx.semester }, { diam: true }).then(raw => saveRdCache(rdKey(ctx), raw)).catch(() => { });
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 4000 }); else setTimeout(run, 1500);
}

/* ===================== 4. OPTIMISTIC UI: applyOp + antrean sinkron ===================== */
/** Mutasi state lokal — dipakai saat aksi pengguna DAN saat replay antrean setelah data server tiba. */
function applyOp(type, p) {
  const rd = S.rd, same = r => rd && rd.rombelId === r;
  const sameRS = (r, s) => same(r) && String(rd.semester) === String(s);
  const upsertArr = (arr, key, obj) => { const i = arr.findIndex(x => x[key] === obj[key]); if (i >= 0) arr[i] = Object.assign({}, arr[i], obj); else arr.push(Object.assign({}, obj)); };
  switch (type) {
    case 'nilai':
      if (!sameRS(p.rombelId, p.semester)) return;
      rd.nilai[p.mapel] = rd.nilai[p.mapel] || {};
      p.rows.forEach(r => { rd.nilai[p.mapel][r.ID_Siswa] = Object.assign(rd.nilai[p.mapel][r.ID_Siswa] || { ID_Siswa: r.ID_Siswa, Mapel: p.mapel }, r); });
      break;
    case 'lockNilai':
      if (!sameRS(p.rombelId, p.semester)) return;
      Object.values(rd.nilai[p.mapel] || {}).forEach(n => { n.Status_Kunci = p.lock ? 'Terkunci' : ''; });
      break;
    case 'bankTP':
      if (!sameRS(p.rombelId, p.semester)) return;
      rd.tp[p.mapel] = rd.tp[p.mapel] || blankTP();
      p.tps.forEach(t => { const i = +t.No_TP - 1; if (i >= 0 && i < 8) rd.tp[p.mapel][i] = { Teks_TP: t.Teks_TP, Masuk_NTS: t.Masuk_NTS === true || t.Masuk_NTS === 'Ya' ? 'Ya' : 'Tidak' }; });
      break;
    case 'frasa':
      if (!same(p.rombelId)) return;
      rd.frasa[p.mapel] = rd.frasa[p.mapel] || {};
      p.items.forEach(it => { rd.frasa[p.mapel][it.Predikat] = Object.assign({}, it); });
      break;
    case 'siswa':
      if (!rd || (p.ID_Rombel !== rd.rombelId && !rd.siswa.some(s => s.ID_Siswa === p.ID_Siswa))) return;
      upsertArr(rd.siswa, 'ID_Siswa', Object.assign({ Status: 'Aktif' }, p, { Agama: AGAMA[p.Kode_Agama] || p.Agama }));
      break;
    case 'hapusSiswa': if (rd) rd.siswa.forEach(s => { if (s.ID_Siswa === p.ID_Siswa) s.Status = 'Dihapus'; }); break;
    case 'naikKelas':
      if (rd) rd.siswa.forEach(s => { if (p.siswaIds.includes(s.ID_Siswa)) { const r = toks(s.Riwayat_Rombel); if (!r.includes(p.fromRombel)) r.push(p.fromRombel); s.Riwayat_Rombel = r.join(','); s.ID_Rombel = p.toRombel; } });
      break;
    case 'tema':
      if (!sameRS(p.ID_Rombel, p.Semester)) return;
      upsertArr(rd.tema, 'ID_Tema', p); break;
    case 'hapusTema': if (rd) { rd.tema = rd.tema.filter(t => t.ID_Tema !== p.ID_Tema); delete rd.koku[p.ID_Tema]; } break;
    case 'koku':
      if (!rd || !rd.tema.some(t => t.ID_Tema === p.temaId)) return;
      rd.koku[p.temaId] = rd.koku[p.temaId] || {};
      p.rows.forEach(r => { rd.koku[p.temaId][r.ID_Siswa] = Object.assign(rd.koku[p.temaId][r.ID_Siswa] || { ID_Siswa: r.ID_Siswa, ID_Tema: p.temaId }, r); });
      break;
    case 'rekap':
      if (!sameRS(p.rombelId, p.semester)) return;
      p.rows.forEach(r => { rd.rekap[r.ID_Siswa] = Object.assign(rd.rekap[r.ID_Siswa] || { ID_Siswa: r.ID_Siswa }, r); });
      break;
    case 'mutasi': if (rd) upsertArr(rd.mutasi, 'ID', p); if (rd && p.UbahStatus && p.Jenis === 'Keluar') rd.siswa.forEach(s => { if (s.ID_Siswa === p.ID_Siswa) s.Status = 'Pindah'; }); break;
    case 'hapusMutasi': if (rd) rd.mutasi = rd.mutasi.filter(m => m.ID !== p.ID); break;
    case 'piagam': if (sameRS(p.rombelId, p.semester)) p.rows.forEach(x => { rd.piagam[x.Peringkat] = Object.assign(rd.piagam[x.Peringkat] || {}, x); }); break;
    case 'logCetak': if (same(p.ID_Rombel)) rd.cetak.push(Object.assign({ Waktu: new Date().toISOString().slice(0, 19), Dicetak_Oleh: S.user?.Nama_Lengkap, Semester: rd.semester }, p)); break;
    case 'setting': Object.assign(S.setting, p); break;
    case 'kktp': Object.assign(S.kktp, p); break;
    case 'rombel': upsertArr(S.rombels, 'ID_Rombel', p); break;
    case 'hapusRombel': S.rombels = S.rombels.filter(r => r.ID_Rombel !== p.ID_Rombel); break;
    case 'mapel': p.rows.forEach(m => upsertArr(S.mapel, 'Kode', m)); break;
    case 'ekskul': p.rows.forEach(e => upsertArr(S.ekskul, 'ID', e)); break;
    case 'hapusEkskul': S.ekskul = S.ekskul.filter(e => e.ID !== p.ID); break;
    case 'dpl': p.rows.forEach(d => upsertArr(S.dpl, 'ID', d)); break;
    case 'hapusDpl': S.dpl = S.dpl.filter(d => d.ID !== p.ID); break;
    case 'user': { const o = Object.assign({}, p); delete o.Password; upsertArr(S.users, 'Username', o); break; }
    case 'hapusUser': S.users = S.users.filter(u => u.Username !== p.Username); break;
    case 'hapusDemo': if (rd) { rd.siswa = rd.siswa.filter(s => !String(s.ID_Siswa).startsWith('demo-')); rd.tema = rd.tema.filter(t => !String(t.ID_Tema).startsWith('demo-')); } break;
  }
}
const MASTER_OPS = ['setting', 'kktp', 'rombel', 'hapusRombel', 'mapel', 'ekskul', 'hapusEkskul', 'dpl', 'hapusDpl', 'user', 'hapusUser'];

/** Satu pintu untuk semua perubahan: update lokal (0 ms) → simpan cache → antrean server. */
function commit(type, payload, mergeKey, opts = {}) {
  if (isKepsek() && type !== 'logCetak') { toast('Akun Kepala Sekolah hanya dapat membaca data.', 'warn'); return false; }
  applyOp(type, payload);
  if (opts.render === false) touch(); else refresh();
  persistLocal();
  Q.add(type, payload, mergeKey);
  return true;
}
const persistLocal = debounce(() => {
  if (!S.user) return;
  saveBootCache({ user: S.user, setting: S.setting, kktp: S.kktp, mapel: S.mapel, ekskul: S.ekskul, dpl: S.dpl, rombels: S.rombels, users: S.users, ctx: S.ctx });
  simpanInfoDariSetting();
  if (S.rd) saveRdCache(rdKey(), unindexRd(S.rd));
}, 400);

const Q = {
  items: [], inflight: new Set(), timer: null, flushing: false, last: null, err: null, delay: 0,
  key() { return 'q_' + (S.user?.Username || 'anon'); },
  load() { this.items = LS.get(this.key(), []) || []; },
  save() { LS.set(this.key(), this.items); },
  add(type, payload, mk) {
    const it = mk && this.items.find(x => x.mk === mk && !this.inflight.has(x.id));
    if (it) it.payload = mergePayload(type, it.payload, clone(payload));
    else this.items.push({ id: uid(), type, payload: clone(payload), mk: mk || null, t: Date.now() });
    this.save(); renderSync(); this.schedule();
  },
  schedule(ms = 700) { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), ms); },
  async flush() {
    if (this.flushing || !this.items.length || !S.token) return;
    this.flushing = true; renderSync();
    const batch = this.items.slice(0, 20);
    batch.forEach(b => this.inflight.add(b.id));
    let reload = false, master = false;
    try {
      const res = await api('sync', { ops: batch.map(b => ({ id: b.id, type: b.type, payload: b.payload })) }, { diam: true });
      const byId = new Map(res.results.map(r => [r.id, r]));
      const done = new Set(batch.map(b => b.id));
      this.items = this.items.filter(x => !done.has(x.id));
      batch.forEach(b => {
        const r = byId.get(b.id);
        if (r && !r.ok) { reload = true; toast(r.message || 'Perubahan ditolak server.', 'error', 6000); }
        if (MASTER_OPS.includes(b.type) || b.type === 'naikKelas' || b.type === 'hapusDemo') master = true;
      });
      this.last = new Date(); this.err = null; this.delay = 0;
    } catch (e) {
      if (e.code === 'NETWORK' || e.code === 'BUSY') {
        this.err = e.code === 'BUSY' ? 'Server sibuk' : 'Offline'; this.delay = Math.min(30000, (this.delay || 1500) * 2); this.schedule(this.delay);
      } else if (e.code !== 'AUTH') {
        const ids = new Set(batch.map(b => b.id)); this.items = this.items.filter(x => !ids.has(x.id));
        toast(e.message, 'error', 6000); reload = true;
      }
    } finally {
      batch.forEach(b => this.inflight.delete(b.id));
      this.flushing = false; this.save(); renderSync();
      if (reload) reloadAll(true);
      else if (master) persistLocal();
      if (this.items.length && !this.err) this.schedule(150);
    }
  }
};
function mergePayload(type, a, b) {
  if (['nilai', 'rekap', 'koku'].includes(type)) {
    const rows = new Map((a.rows || []).map(r => [r.ID_Siswa, r]));
    (b.rows || []).forEach(r => rows.set(r.ID_Siswa, Object.assign(rows.get(r.ID_Siswa) || {}, r)));
    return Object.assign({}, a, b, { rows: [...rows.values()] });
  }
  if (type === 'setting' || type === 'kktp') return Object.assign({}, a, b);
  if (['mapel', 'ekskul', 'dpl'].includes(type)) {
    const key = type === 'mapel' ? 'Kode' : 'ID';
    const rows = new Map((a.rows || []).map(r => [r[key], r])); (b.rows || []).forEach(r => rows.set(r[key], r));
    return { rows: [...rows.values()] };
  }
  return b;
}
function renderSync() {
  const el = $('#syncChip'); if (!el) return;
  const n = Q.items.length;
  el.classList.toggle('pending', n > 0 && !Q.err);
  el.classList.toggle('error', !!Q.err);
  if (Q.flushing) el.innerHTML = `${ic('loader', 'sm spin')} Menyimpan…`;
  else if (Q.err) el.innerHTML = `<span class="led"></span> ${esc(Q.err)} · ${n} menunggu`;
  else if (n) el.innerHTML = `<span class="led"></span> ${n} perubahan menunggu`;
  else el.innerHTML = `<span class="led"></span> Tersimpan otomatis${Q.last ? ' · ' + hm(Q.last) : ''}`;
  $$('[data-sync-status]').forEach(x => { x.innerHTML = el.innerHTML; x.className = 'badge ' + (Q.err ? 'red' : n ? 'amber' : 'green'); });
}
window.addEventListener('beforeunload', e => { if (Q.items.length) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('online', () => { Q.err = null; Q.schedule(100); });

/* ===================== 5. DATA ROMBEL: indeks, cache, replay ===================== */
const rdKey = (c = S.ctx) => 'rd_' + c.rombelId + '_' + c.semester;
function indexRd(raw) {
  const rd = { rombelId: raw.rombelId, semester: String(raw.semester), siswa: raw.siswa || [], nilai: {}, tp: {}, frasa: {}, tema: raw.tema || [], koku: {}, rekap: {}, mutasi: raw.mutasi || [], piagam: {}, cetak: raw.cetak || [], p5: raw.p5 || [] };
  (raw.nilai || []).forEach(n => { (rd.nilai[n.Mapel] = rd.nilai[n.Mapel] || {})[n.ID_Siswa] = n; });
  (raw.tp || []).forEach(t => { const a = rd.tp[t.Mapel] = rd.tp[t.Mapel] || blankTP(); const i = +t.No_TP - 1; if (i >= 0 && i < 8) a[i] = { Teks_TP: t.Teks_TP, Masuk_NTS: t.Masuk_NTS }; });
  (raw.frasa || []).forEach(f => { const sc = f.ID_Rombel === '*' ? (f.Mapel === 'KOKU' ? '*KOKU' : '*') : f.Mapel; (rd.frasa[sc] = rd.frasa[sc] || {})[f.Predikat] = f; });
  (raw.koku || []).forEach(k => { (rd.koku[k.ID_Tema] = rd.koku[k.ID_Tema] || {})[k.ID_Siswa] = k; });
  (raw.rekap || []).forEach(r => { rd.rekap[r.ID_Siswa] = r; });
  (raw.piagam || []).forEach(p => { rd.piagam[p.Peringkat] = p; });
  return rd;
}
function unindexRd(rd) {
  const out = { rombelId: rd.rombelId, semester: rd.semester, siswa: rd.siswa, tema: rd.tema, mutasi: rd.mutasi, cetak: rd.cetak, p5: rd.p5, nilai: [], tp: [], frasa: [], koku: [], rekap: Object.values(rd.rekap), piagam: Object.values(rd.piagam) };
  Object.keys(rd.nilai).forEach(k => Object.values(rd.nilai[k]).forEach(n => out.nilai.push(Object.assign({ Mapel: k }, n))));
  Object.keys(rd.tp).forEach(k => rd.tp[k].forEach((t, i) => out.tp.push({ Mapel: k, No_TP: i + 1, Teks_TP: t.Teks_TP, Masuk_NTS: t.Masuk_NTS })));
  Object.keys(rd.frasa).forEach(sc => Object.values(rd.frasa[sc]).forEach(f => out.frasa.push(Object.assign({}, f, { ID_Rombel: sc.startsWith('*') ? '*' : rd.rombelId, Mapel: sc === '*' ? '*' : sc === '*KOKU' ? 'KOKU' : sc }))));
  Object.keys(rd.koku).forEach(t => Object.values(rd.koku[t]).forEach(k => out.koku.push(Object.assign({ ID_Tema: t }, k))));
  return out;
}
function replayQueue() { Q.items.forEach(it => { try { applyOp(it.type, it.payload); } catch (e) { } }); }

/* ===================== 6. UI DASAR: toast, modal, menu, konfirmasi ===================== */
function toast(msg, type = 'success', ms = 3200) {
  const icon = { success: 'checkc', error: 'alert', warn: 'warn', info: 'info' }[type] || 'info';
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `${ic(icon)}<div>${esc(msg)}</div><button type="button" aria-label="Tutup">${ic('x', 'sm')}</button>`;
  el.querySelector('button').onclick = () => el.remove();
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
}
let MODALS = [];
function openModal({ title, body = '', foot = '', size = '', onOpen, onClose, dismissible = true }) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  const id = 'm' + Date.now();
  back.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="${id}">
    <div class="modal-h"><h3 id="${id}">${title}</h3><button class="btn btn-icon" type="button" data-close aria-label="Tutup">${ic('x')}</button></div>
    <div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
  const prevFocus = document.activeElement;
  const close = () => { back.remove(); MODALS = MODALS.filter(m => m !== api_); onClose && onClose(); try { prevFocus && prevFocus.focus(); } catch (e) { } };
  const api_ = { el: back, close };
  back.addEventListener('click', e => { if (e.target.closest('[data-close]') || (dismissible && e.target === back)) close(); });
  $('#modalRoot').appendChild(back);
  MODALS.push(api_);
  setTimeout(() => { const f = back.querySelector('[autofocus], .modal-b input:not([type=hidden]):not([disabled]), .modal-b select, .modal-b textarea, .modal-f .btn-primary'); f && f.focus(); }, 30);
  onOpen && onOpen(back, api_);
  return api_;
}
function confirmBox(msg, { title = 'Konfirmasi', ok = 'Ya, lanjutkan', danger = false } = {}) {
  return new Promise(res => {
    let decided = false;
    const m = openModal({
      title, body: `<p>${msg}</p>`,
      foot: `<button class="btn btn-outline" data-close type="button">Batal</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-ok>${esc(ok)}</button>`,
      onClose: () => { if (!decided) res(false); }
    });
    m.el.querySelector('[data-ok]').onclick = () => { decided = true; m.close(); res(true); };
  });
}
function closeMenus() { $('#menuRoot').innerHTML = ''; }
function openMenu(anchor, html, onPick) {
  closeMenus();
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'menu'; el.setAttribute('role', 'menu'); el.innerHTML = html;
  $('#menuRoot').appendChild(el);
  const w = el.offsetWidth;
  el.style.top = Math.min(r.bottom + 6, window.innerHeight - el.offsetHeight - 8) + 'px';
  el.style.left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) + 'px';
  el.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { closeMenus(); onPick(b.dataset.act, b); } });
  setTimeout(() => { const f = el.querySelector('button'); f && f.focus(); }, 10);
}
document.addEventListener('click', e => { if (!e.target.closest('.menu') && !e.target.closest('[aria-haspopup]') && !e.target.closest('#bellBtn')) closeMenus(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#menuRoot').children.length) closeMenus(); else if (MODALS.length) MODALS[MODALS.length - 1].close(); }
});
function skeleton(lines = 6) {
  return `<div class="card"><div class="card-b stack">${Array.from({ length: lines }, (_, i) => `<div class="sk" style="height:${i ? 40 : 22}px;width:${i ? 100 : 40}%"></div>`).join('')}</div></div>`;
}
function emptyState(icon, title, text, action = '') {
  return `<div class="empty">${ic(icon)}<h3>${esc(title)}</h3><p class="small">${text}</p>${action ? `<div class="mt-4">${action}</div>` : ''}</div>`;
}
/** Validasi form sederhana: data-req, data-min/max, pola. Mengembalikan objek nilai atau null. */
function readForm(root) {
  let ok = true; const out = {};
  $$('[name]', root).forEach(el => {
    const f = el.closest('.field'); f && f.classList.remove('invalid');
    let v = el.type === 'checkbox' ? el.checked : el.value.trim();
    if (el.dataset.req !== undefined && (v === '' || v === false)) { ok = false; f && f.classList.add('invalid'); }
    if (el.type === 'number' && v !== '') { const n = Number(v); if ((el.min !== '' && n < Number(el.min)) || (el.max !== '' && n > Number(el.max))) { ok = false; f && f.classList.add('invalid'); } }
    if (el.pattern && v && !new RegExp('^(?:' + el.pattern + ')$').test(v)) { ok = false; f && f.classList.add('invalid'); }
    out[el.name] = v;
  });
  if (!ok) { const first = $('.field.invalid input, .field.invalid select, .field.invalid textarea', root); first && first.focus(); toast('Periksa kembali isian yang ditandai merah.', 'warn'); }
  return ok ? out : null;
}
function fieldHTML({ name, label, value = '', type = 'text', req = false, opts = null, hint = '', err = 'Wajib diisi dengan benar.', attrs = '', cls = '', rows = 3 }) {
  const id = 'f_' + name + '_' + Math.random().toString(36).slice(2, 6);
  let ctl;
  if (opts) ctl = `<select class="select" id="${id}" name="${name}" ${req ? 'data-req' : ''} ${attrs}>${opts.map(o => opt(o[0], o[1], value)).join('')}</select>`;
  else if (type === 'textarea') ctl = `<textarea class="textarea" id="${id}" name="${name}" rows="${rows}" ${req ? 'data-req' : ''} ${attrs}>${esc(value)}</textarea>`;
  else ctl = `<input class="input" id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${req ? 'data-req' : ''} ${attrs}>`;
  return `<div class="field ${cls}"><label class="label" for="${id}">${esc(label)}${req ? ' <span class="req">*</span>' : ''}</label>${ctl}${hint ? `<span class="hint">${hint}</span>` : ''}<span class="err-msg">${esc(err)}</span></div>`;
}


/* ===================== 7. LOGIN, SESI, BOOTSTRAP ===================== */
/** Terapkan info publik ke layar login: nama sekolah, logo, wallpaper + opacity/blur dari Admin. */
function applyInfo() {
  const sekolah = BOOT.sekolah || 'SD Negeri Pondok Kelor';
  $('#loginSekolah').textContent = sekolah; $('#loginSekolah2').textContent = sekolah;
  $('#loginVersion').textContent = 'Versi ' + (BOOT.version || '2.0') + ' · Kurikulum Merdeka';
  $('#loginSub').textContent = sekolah + (BOOT.tahun ? ' · Tahun Pelajaran ' + BOOT.tahun : '');
  $('#loginLogo').innerHTML = BOOT.logo ? `<img src="${esc(BOOT.logo)}" alt="">` : ic('cap', 'lg');
  setWallpaper($('#viewLogin'), BOOT.wallpaper);
  $('#loginNotice').innerHTML = BOOT.setup ? '' : `<div class="notice warn">${ic('warn')}<div><b>Aplikasi belum disiapkan.</b><br>Buka editor Apps Script, pilih fungsi <code>setupAppEnvironment</code>, lalu klik ▶ Run. Akun awal dan kata sandinya tercetak di Execution Log.</div></div>`;
}
/** Wallpaper sebagai lapisan terpisah: opacity (0–100) & blur (0–12 px) diatur Admin. */
function setWallpaper(host, w) {
  if (!host) return;
  w = w || {};
  const url = String(w.url || '').trim(), op = Math.max(0, Math.min(100, Number(w.opacity ?? 35))), bl = Math.max(0, Math.min(12, Number(w.blur) || 0));
  host.classList.toggle('has-wp', !!url);
  host.style.setProperty('--wp-img', url ? `url("${url.replace(/["\\]/g, '')}")` : 'none');
  host.style.setProperty('--wp-op', String(op / 100));
  host.style.setProperty('--wp-blur', bl + 'px');
}
function simpanInfoDariSetting() {
  if (!S.setting) return;
  const st = S.setting, op = num(st.Wallpaper_Opacity);
  BOOT = Object.assign({}, BOOT, { setup: true, sekolah: st.Nama_Sekolah || BOOT.sekolah, tahun: st.Tahun_Pelajaran || BOOT.tahun, logo: st.Logo_Kiri || '',
    wallpaper: { url: st.Wallpaper_URL || '', opacity: op === null ? 35 : op, blur: num(st.Wallpaper_Blur) || 0 } });
  LS.set('info', BOOT);
}
/** Segarkan info publik di latar (tanpa login), lalu terapkan bila berubah. */
function muatInfo() {
  if (!urlOk()) return;
  api('publik.info', {}, { diam: true }).then(info => {
    const lama = JSON.stringify(BOOT); BOOT = Object.assign({}, BOOT, info); LS.set('info', BOOT);
    if (JSON.stringify(BOOT) !== lama) applyInfo();
  }).catch(() => { });
}
function renderLoginStatic() {
  const sekolah = BOOT.sekolah || 'SD Negeri Pondok Kelor';
  $('#loginLogo').innerHTML = ic('cap', 'lg');
  $('#loginSekolah').textContent = sekolah; $('#loginSekolah2').textContent = sekolah;
  $('#loginYear').textContent = new Date().getFullYear();
  $('#loginVersion').textContent = 'Versi ' + (BOOT.version || '1.0') + ' · Kurikulum Merdeka';
  $('#loginSub').textContent = sekolah + (BOOT.tahun ? ' · Tahun Pelajaran ' + BOOT.tahun : '');
  $('#loginFeat').innerHTML = [['calc', 'Nilai dihitung otomatis'], ['sparkles', 'Deskripsi rapor otomatis'], ['printer', 'Cetak A4 sekali klik']]
    .map(([i, t]) => `<li><span class="f-ic">${ic(i)}</span>${t}</li>`).join('');
  $('#loginUserWrap').innerHTML = `${ic('user')}<input class="input" id="loginUser" name="username" autocomplete="username" placeholder="Masukkan username atau NIP" required>`;
  $('#loginPassWrap').innerHTML = `${ic('lock')}<input class="input" id="loginPass" name="password" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi" required>
    <span class="suffix"><button class="btn btn-icon" type="button" id="togglePass" aria-label="Tampilkan kata sandi">${ic('eye')}</button></span>`;
  $('#loginBtn').innerHTML = `Masuk ${ic('arrowr', 'sm')}`;
  $('#togglePass').onclick = () => { const p = $('#loginPass'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#togglePass').innerHTML = ic(show ? 'eyeoff' : 'eye'); };
  if (!urlOk()) {
    $('#loginNotice').innerHTML = `<div class="notice warn">${ic('warn')}<div><b>Alamat server belum diatur.</b><br>Buka file <code>js/config.js</code> di repositori GitHub, isi <code>GAS_API_URL</code> dengan URL Web App Apps Script yang berakhiran <code>/exec</code>, lalu push ulang.</div></div>`;
  }
  $('#loginForm').onsubmit = doLogin;
  applyInfo();
  renderInstall();
}
function showLogin(msg) {
  $('#splash').classList.add('hidden'); $('#viewApp').classList.add('hidden'); $('#viewLogin').classList.remove('hidden');
  applyInfo();
  if (msg) $('#loginNotice').innerHTML = `<div class="notice info">${ic('info')}<div>${esc(msg)}</div></div>`;
  hangatkan('login');
  setTimeout(() => $('#loginUser') && $('#loginUser').focus(), 50);
}
function showApp() {
  $('#splash').classList.add('hidden'); $('#viewLogin').classList.add('hidden'); $('#viewApp').classList.remove('hidden');
  if (S.page === 'dashboard') requestAnimationFrame(drawCharts);
}
async function doLogin(e) {
  e.preventDefault();
  const u = $('#loginUser').value.trim(), p = $('#loginPass').value;
  if (!u || !p) { $('#loginNotice').innerHTML = `<div class="notice err">${ic('alert')}<div>Username dan kata sandi wajib diisi.</div></div>`; return; }
  const btn = $('#loginBtn'); btn.disabled = true; btn.innerHTML = `${ic('loader', 'spin')} Memeriksa…`;
  try {
    const savedCtx = LS.get('ctx_' + u.toLowerCase(), {}) || {};
    const res = await api('auth.login', { username: u, password: p, ctx: savedCtx });
    S.token = res.token;
    LS.set('session', { token: res.token, user: res.boot.user.Username, exp: Date.now() + 11 * 3600 * 1000 });
    $('#loginPass').value = '';
    applyBoot(res.boot);
    showApp();
    toast('Selamat datang, ' + (res.boot.user.Nama_Lengkap || res.boot.user.Username) + '!');
  } catch (err) {
    $('#loginNotice').innerHTML = `<div class="notice err">${ic('alert')}<div>${esc(err.message)}</div></div>`;
  } finally { btn.disabled = false; btn.innerHTML = `Masuk ${ic('arrowr', 'sm')}`; }
}
function sessionExpired(msg) {
  if (!S.token) return;
  S.token = null; LS.del('session'); SS.clear();
  showLogin(msg || 'Sesi berakhir. Silakan masuk kembali. Perubahan yang belum tersimpan tetap aman dan akan dikirim setelah Anda masuk.');
}
function logout() {
  const go_ = () => { if (S.user) LS.del('boot_' + S.user.Username); LS.del('session'); SS.clear(); S.token = null; S.user = null; S.rd = null; closeMenus(); showLogin(); };
  if (Q.items.length) confirmBox(`Masih ada ${Q.items.length} perubahan yang belum terkirim ke server. Keluar sekarang? Perubahan tetap tersimpan di perangkat ini.`, { ok: 'Keluar' }).then(ok => ok && go_());
  else go_();
}

/** Terapkan data bootstrap (dari server atau cache lokal). */
function applyBoot(b, fromCache) {
  S.user = b.user; S.setting = b.setting || {}; S.kktp = b.kktp || {}; S.mapel = b.mapel || []; S.ekskul = b.ekskul || [];
  S.dpl = b.dpl || []; S.rombels = b.rombels || []; S.users = b.users || []; S.ctx = Object.assign({}, b.ctx);
  S.ui = LS.get('ui', {}) || {};
  Q.load();
  if (b.rd) { S.rd = indexRd(b.rd); if (!fromCache) saveRdCache(rdKey(), b.rd); }
  else { const c = SS.get(rdKey()); S.rd = c ? indexRd(c) : null; }
  S.loadingRd = !!(fromCache && !S.rd && S.ctx.rombelId);
  replayQueue();
  if (!fromCache) { saveBootCache(b); simpanInfoDariSetting(); }
  LS.set('ctx_' + S.user.Username.toLowerCase(), S.ctx);
  S.ver++; MEMO.clear(); S.rendered = {};
  renderShell();
  const startPage = LS.get('page_' + S.user.Username) || 'dashboard';
  go(allowedPages().includes(startPage) ? startPage : 'dashboard', true);
  renderSync();
  if (Q.items.length) Q.schedule(300);
  if (!fromCache && S.ctx.rombelId) prefetchRd(Object.assign({}, S.ctx, { semester: String(S.ctx.semester) === '1' ? '2' : '1' }));
}
async function reloadAll(silent) {
  try {
    const b = await api('auth.boot', { ctx: S.ctx });
    applyBoot(b);
    if (!silent) toast('Data diperbarui dari server.', 'info');
  } catch (e) { if (e.code !== 'AUTH') toast('Gagal memuat ulang: ' + e.message, 'error'); }
}

/* ===================== 8. SHELL: navigasi, hero, KPI, konteks ===================== */
const NAV = [
  { id: 'dashboard', label: 'Dashboard', short: 'Beranda', icon: 'dash' },
  { id: 'siswa', label: 'Data Siswa', mid: 'Siswa', short: 'Siswa', icon: 'users', roles: [ROLE.ADMIN, ROLE.WALI, ROLE.KEPSEK] },
  { id: 'nilai', label: 'Input Nilai', mid: 'Nilai', short: 'Nilai', icon: 'pen' },
  { id: 'koku', label: 'Kokurikuler', short: 'Koku', icon: 'sparkles', roles: [ROLE.ADMIN, ROLE.WALI, ROLE.KEPSEK] },
  { id: 'rekap', label: 'Rekap Semester', mid: 'Rekap', short: 'Rekap', icon: 'calcheck', roles: [ROLE.ADMIN, ROLE.WALI, ROLE.KEPSEK] },
  { id: 'leger', label: 'Leger', short: 'Leger', icon: 'table', roles: [ROLE.ADMIN, ROLE.WALI, ROLE.KEPSEK] },
  { id: 'cetak', label: 'Cetak', short: 'Cetak', icon: 'printer', roles: [ROLE.ADMIN, ROLE.WALI, ROLE.KEPSEK] },
  { id: 'pengaturan', label: 'Pengaturan', short: 'Atur', icon: 'settings', roles: [ROLE.ADMIN], extra: true },
  { id: 'pengguna', label: 'Pengguna & Penugasan', short: 'Pengguna', icon: 'usercog', roles: [ROLE.ADMIN], extra: true }
];
const allowedPages = () => NAV.filter(n => !n.roles || n.roles.includes(S.user?.Peran)).map(n => n.id);
const PAGE_META = {
  dashboard: () => ({ title: 'Selamat datang, ' + (S.user?.Nama_Lengkap || S.user?.Username || ''), sub: (S.setting.Nama_Sekolah || 'SD Negeri Pondok Kelor') + ' · Pantau kelengkapan nilai dan rapor semester berjalan' }),
  siswa: () => ({ title: 'Data Siswa', sub: 'Biodata 24 kolom, mutasi, naik kelas, dan impor dari Excel', crumb: 'Beranda / Data Siswa' }),
  nilai: () => ({ title: 'Input Nilai', sub: 'Penilaian Intrakurikuler · ' + (S.setting.Nama_Sekolah || '') }),
  koku: () => ({ title: 'Kokurikuler', sub: 'Tema, dimensi profil lulusan, dan capaian M / C / B / BB' }),
  rekap: () => ({ title: 'Rekap Semester', sub: 'Kehadiran, ekstrakurikuler, catatan wali kelas, dan kenaikan' }),
  leger: () => ({ title: 'Leger & Peringkat', sub: 'Jumlah nilai, peringkat kelas, dan piagam penghargaan' }),
  cetak: () => ({ title: 'Pusat Cetak', sub: 'Pratinjau dan cetak dokumen resmi ' + (S.setting.Nama_Sekolah || '') }),
  pengaturan: () => ({ title: 'Pengaturan', sub: 'Identitas sekolah, konfigurasi akademik, dan format rapor resmi' }),
  pengguna: () => ({ title: 'Pengguna & Penugasan', sub: 'Akun guru, wali kelas, kepala sekolah, serta hak akses' })
};

function logoHTML() { return S.setting.Logo_Kiri ? `<img src="${esc(S.setting.Logo_Kiri)}" alt="">` : ic('cap'); }
function renderShell() {
  $('#brandLogo').innerHTML = logoHTML();
  $('.brand-text').textContent = 'SiRapor-KO SD';
  const pages = allowedPages();
  const lbl = n => n.mid ? `<span class="l-full">${n.label}</span><span class="l-mid">${n.mid}</span>` : n.label;
  $('#mainNav').innerHTML = NAV.filter(n => pages.includes(n.id) && !n.extra).map(n => `<button type="button" data-go="${n.id}">${lbl(n)}</button>`).join('')
    + (isAdmin() ? `<button type="button" data-go="pengaturan">${lbl({ label: 'Pengaturan', mid: 'Atur' })}</button>` : '');
  const u = S.user;
  $('#userBtn').innerHTML = `<span class="avatar">${esc(initials(u.Nama_Lengkap || u.Username))}</span><span class="user-meta"><b>${esc(u.Nama_Lengkap || u.Username)}</b><span>${esc(u.Peran)}</span></span>${ic('down', 'sm hide-sm')}`;
  $('#bellBtn').innerHTML = ic('bell') + '<span class="dot hidden" id="bellDot"></span>';
  /* Bottom nav: maks 5 item */
  const main = pages.filter(p => ['dashboard', 'nilai', 'koku', 'cetak'].includes(p));
  $('#bnav').innerHTML = main.map(id => { const n = NAV.find(x => x.id === id); return `<button type="button" data-go="${id}">${ic(n.icon)}<span>${n.short}</span></button>`; }).join('')
    + `<button type="button" id="bnavMore">${ic('menu')}<span>Lainnya</span></button>`;
  renderHeroCtx();
  updateBell();
}
function renderHeroCtx() {
  const tahunList = [...new Set(S.rombels.map(r => r.Tahun_Pelajaran).concat(S.setting.Tahun_Pelajaran ? [S.setting.Tahun_Pelajaran] : []))].sort().reverse();
  const inYear = S.rombels.filter(r => r.Tahun_Pelajaran === S.ctx.tahun).sort((a, b) => RC.ROMAWI.indexOf(a.Kelas) - RC.ROMAWI.indexOf(b.Kelas) || String(a.Nama_Kelas).localeCompare(b.Nama_Kelas));
  const sel = (id, iconName, options, label) => `<label class="ctx-sel">${ic(iconName, 'sm')}<span class="sr-only">${label}</span><select id="${id}" aria-label="${label}">${options}</select>${ic('down', 'chev')}</label>`;
  $('#heroCtx').innerHTML =
    sel('ctxTahun', 'calendar', tahunList.map(t => opt(t, t, S.ctx.tahun)).join(''), 'Tahun pelajaran') +
    sel('ctxSem', 'clock', [1, 2].map(s => opt(s, 'Semester ' + SEM_LABEL[s], S.ctx.semester)).join(''), 'Semester') +
    sel('ctxRombel', 'users', inYear.length ? inYear.map(r => opt(r.ID_Rombel, rombelLabel(r, true), S.ctx.rombelId)).join('') : opt('', 'Belum ada rombel', ''), 'Rombel') +
    `<button class="ctx-btn" type="button" id="ctxRefresh" title="Muat ulang data dari server" aria-label="Muat ulang data">${ic('refresh', 'sm')}</button>`;
  $('#ctxTahun').onchange = e => setCtx({ tahun: e.target.value });
  $('#ctxSem').onchange = e => setCtx({ semester: e.target.value });
  $('#ctxRombel').onchange = e => setCtx({ rombelId: e.target.value });
  $('#ctxRefresh').onclick = () => { Q.flush(); reloadAll(); };
}
function renderHero() {
  const meta = (PAGE_META[S.page] || PAGE_META.dashboard)();
  $('#heroTitle').textContent = meta.title;
  $('#heroSub').textContent = meta.sub || '';
  $('#heroCrumb').classList.toggle('hidden', !meta.crumb);
  $('#heroCrumb').textContent = meta.crumb || '';
  $('#hero').classList.toggle('big', S.page === 'dashboard');
  $('#heroKpis').classList.toggle('hidden', S.page !== 'dashboard');
  $('#heroCtx').classList.toggle('hidden', S.page === 'pengaturan' || S.page === 'pengguna');
  renderKpis();
}
function renderKpis() {
  if (S.page !== 'dashboard' || !S.user) return;
  const st = stats(), n = siswaAktif().length;
  const cetakIds = new Set((S.rd?.cetak || []).filter(c => /Rapor Akhir/.test(c.Dokumen)).flatMap(c => String(c.Siswa || '').split(',').map(x => x.trim())));
  const tercetak = cetakIds.has('Semua siswa') ? n : siswaAktif().filter(s => cetakIds.has(s.Nama_Siswa)).length;
  const k = (icon, label, val, extra = '') => `<div class="kpi"><div class="kpi-ic">${ic(icon)}</div><div class="grow"><div class="kpi-l">${label}</div><div class="kpi-v">${val}${extra}</div></div></div>`;
  $('#heroKpis').innerHTML =
    k('users', 'Total Siswa', n, ' <small>Aktif</small>') +
    k('ccheck', 'Nilai Terisi', st.persen + '%', ` <span class="kpi-tag">${st.fill}/${st.exp}</span>`) +
    k('printer', isGuru() ? 'Mapel Diampu' : 'Rapor Tercetak', isGuru() ? st.perMapel.length : `${tercetak}/${n}`, isGuru() ? '' : ' <small>Siap Cetak</small>') +
    k('warn', 'Siswa Perlu Bimbingan', st.dSiswa, st.dSiswa ? ' <span class="kpi-tag warn">Predikat D</span>' : '');
}

/** Router SPA: tampilkan/sembunyikan section, 0 ms, tanpa server. */
function go(page, force) {
  if (!allowedPages().includes(page)) page = 'dashboard';
  closeMenus();
  S.page = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  $$('[data-go]').forEach(b => { const on = b.dataset.go === page; b.classList.toggle('active', on); if (b.closest('nav')) b.setAttribute('aria-current', on ? 'page' : 'false'); });
  renderHero();
  if (force || !S.rendered[page]) renderPage(page);
  else if (page === 'dashboard') drawCharts();
  if (S.user) LS.set('page_' + S.user.Username, page);
  window.scrollTo({ top: 0 });
}
const RENDER = {};
function renderPage(page) {
  const el = $('#page-' + page); if (!el || !RENDER[page]) return;
  if (!S.rd && !['pengaturan', 'pengguna'].includes(page)) {
    el.innerHTML = S.loadingRd ? skeleton(8) : `<div class="card">${emptyState('users', 'Belum ada rombel', isAdmin() ? 'Tambahkan rombel di Pengaturan → Rombel &amp; Guru Kelas.' : 'Anda belum ditugaskan ke rombel mana pun. Hubungi operator.', isAdmin() ? '<button class="btn btn-primary" data-go="pengaturan">Buka Pengaturan</button>' : '')}</div>`;
    S.rendered[page] = true; return;
  }
  try { RENDER[page](el); } catch (err) { console.error(err); el.innerHTML = `<div class="card"><div class="card-b"><div class="notice err">${ic('alert')}<div>Gagal menampilkan halaman: ${esc(err.message)}</div></div></div></div>`; }
  S.rendered[page] = true;
}

/** Ganti tahun/semester/rombel: tampilkan cache lokal seketika, perbarui dari server di latar. */
let ctxSeq = 0;
async function setCtx(ch) {
  const c = Object.assign({}, S.ctx, ch);
  if (ch.tahun) {
    const inYear = S.rombels.filter(r => r.Tahun_Pelajaran === ch.tahun);
    if (!inYear.some(r => r.ID_Rombel === c.rombelId)) {
      const own = inYear.find(r => String(r.Username_Wali).toLowerCase() === S.user.Username.toLowerCase());
      c.rombelId = (own || inYear[0] || {}).ID_Rombel || '';
    }
  }
  S.ctx = c; LS.set('ctx_' + S.user.Username.toLowerCase(), c);
  renderHeroCtx();
  const seq = ++ctxSeq;
  if (!c.rombelId) { S.rd = null; refresh(); return; }
  const cached = SS.get(rdKey(c));
  S.rd = cached ? indexRd(cached) : null;
  if (S.rd) replayQueue();
  S.loadingRd = !cached;
  refresh();
  try {
    const raw = await api('rombel.data', { rombelId: c.rombelId, semester: c.semester }, { diam: !!cached });
    if (seq !== ctxSeq) return;
    saveRdCache(rdKey(c), raw);
    const sama = cached && JSON.stringify(cached) === JSON.stringify(raw);
    S.loadingRd = false;
    if (!sama) { S.rd = indexRd(raw); replayQueue(); refresh(); }
    prefetchRd(Object.assign({}, c, { semester: String(c.semester) === '1' ? '2' : '1' }));
  } catch (e) { S.loadingRd = false; if (e.code !== 'AUTH') { toast('Gagal memuat data rombel: ' + e.message, 'error'); if (!S.rd) refresh(); } }
}

/* ---------- Notifikasi & menu akun ---------- */
function notifications() {
  const out = [];
  if (Q.items.length) out.push({ icon: 'cloudoff', cls: 'amber', t: `${Q.items.length} perubahan menunggu sinkron`, d: Q.err ? 'Akan dicoba lagi otomatis.' : 'Sedang dikirim ke server.' });
  if (S.rd) {
    const st = stats();
    if (st.dSiswa) out.push({ icon: 'warn', cls: 'red', t: `${st.dSiswa} siswa perlu bimbingan (predikat D)`, d: 'Lihat Dashboard → Siswa Perlu Bimbingan.', go: 'dashboard' });
    const kosong = mapelR().filter(m => canEditMapel(m.Kode) && siswaUntukMapel(m.Kode).length && !tpCfg(m.Kode).some(t => t.Teks_TP));
    if (kosong.length && !isKepsek()) out.push({ icon: 'clist', cls: 'blue', t: `Bank TP belum diisi: ${kosong.length} mapel`, d: kosong.slice(0, 3).map(m => m.Singkatan).join(', ') + (kosong.length > 3 ? '…' : ''), go: 'nilai' });
    if (st.persen < 100 && st.exp) out.push({ icon: 'ccheck', cls: 'teal', t: `Kelengkapan nilai ${st.persen}%`, d: `${st.exp - st.fill} nilai rapor belum terisi.`, go: 'nilai' });
  }
  return out;
}
function updateBell() { const d = $('#bellDot'); if (d) d.classList.toggle('hidden', !notifications().length); }
function bindShell() {
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g && !g.disabled) { e.preventDefault(); go(g.dataset.go); }
  });
  $('#userBtn').onclick = e => {
    const u = S.user, dark = document.documentElement.getAttribute('data-theme') === 'dark';
    openMenu(e.currentTarget, `<div class="menu-h"><b>${esc(u.Nama_Lengkap || u.Username)}</b><div class="small muted">${esc(u.Username)} · ${esc(u.Peran)}</div></div>
      ${isAdmin() ? `<button data-act="pengaturan">${ic('settings')} Pengaturan</button><button data-act="pengguna">${ic('usercog')} Pengguna &amp; Penugasan</button><div class="menu-sep"></div>` : ''}
      <button data-act="sandi">${ic('key')} Ganti Kata Sandi</button>
      <button data-act="tema">${ic(dark ? 'sun' : 'moon')} ${dark ? 'Mode Terang' : 'Mode Gelap'}</button>
      <button data-act="sync">${ic('refresh')} Sinkronkan Sekarang</button>
      ${bisaPasang() ? `<button data-act="pasang">${ic('download')} Pasang Aplikasi</button>` : ''}
      <div class="menu-sep"></div><button data-act="keluar" class="danger">${ic('logout')} Keluar</button>`, act => {
      if (act === 'pengaturan' || act === 'pengguna') go(act);
      if (act === 'sandi') gantiSandi();
      if (act === 'tema') toggleTheme();
      if (act === 'sync') { Q.flush(); reloadAll(); }
      if (act === 'pasang') pasangApp();
      if (act === 'keluar') logout();
    });
  };
  $('#bellBtn').onclick = e => {
    const list = notifications();
    openMenu(e.currentTarget, `<div class="menu-h"><b>Notifikasi</b></div>` + (list.length ? list.map((n, i) => `<button data-act="${i}"><span class="badge ${n.cls}" style="padding:6px">${ic(n.icon, 'sm')}</span><span><b class="small">${esc(n.t)}</b><br><span class="xs muted">${esc(n.d)}</span></span></button>`).join('') : `<div class="small muted" style="padding:12px">Tidak ada notifikasi. Semua beres 👍</div>`), act => { const n = list[+act]; if (n && n.go) go(n.go); });
  };
  $('#syncChip').onclick = () => { Q.err = null; Q.flush(); };
  document.addEventListener('click', e => {
    if (e.target.closest('#bnavMore')) {
      const pages = allowedPages().filter(p => !['dashboard', 'nilai', 'koku', 'cetak'].includes(p));
      const m = openModal({ title: 'Menu Lainnya', body: `<div class="stack gap-sm">${pages.map(id => { const n = NAV.find(x => x.id === id); return `<button class="doc-item" data-go="${id}" data-close><span class="doc-ic">${ic(n.icon)}</span><span><b>${n.label}</b></span></button>`; }).join('')}
        <div class="menu-sep"></div>
        <button class="doc-item" data-act="sandi"><span class="doc-ic">${ic('key')}</span><b>Ganti Kata Sandi</b></button>
        <button class="doc-item" data-act="tema"><span class="doc-ic">${ic('moon')}</span><b>Mode Gelap / Terang</b></button>
        ${bisaPasang() ? `<button class="doc-item" data-act="pasang"><span class="doc-ic">${ic('download')}</span><b>Pasang Aplikasi di HP</b></button>` : ''}
        <button class="doc-item" data-act="keluar"><span class="doc-ic">${ic('logout')}</span><b>Keluar</b></button></div>` });
      m.el.addEventListener('click', ev => { const a = ev.target.closest('[data-act]'); if (!a) return; m.close(); if (a.dataset.act === 'sandi') gantiSandi(); if (a.dataset.act === 'tema') toggleTheme(); if (a.dataset.act === 'pasang') pasangApp(); if (a.dataset.act === 'keluar') logout(); });
    }
  });
  window.addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', window.scrollY > 8), { passive: true });
}
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  LS.set('theme', next);
  if (S.page === 'dashboard') drawCharts();
}
function gantiSandi() {
  const m = openModal({
    title: 'Ganti Kata Sandi',
    body: `<form class="form-grid" id="pwForm">${fieldHTML({ name: 'old', label: 'Kata sandi lama', type: 'password', req: true, attrs: 'autocomplete="current-password"' })}
      ${fieldHTML({ name: 'n1', label: 'Kata sandi baru', type: 'password', req: true, hint: 'Minimal 8 karakter.', attrs: 'autocomplete="new-password" minlength="8"' })}
      ${fieldHTML({ name: 'n2', label: 'Ulangi kata sandi baru', type: 'password', req: true, attrs: 'autocomplete="new-password"' })}</form>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="pwSave">${ic('save', 'sm')} Simpan</button>`
  });
  $('#pwSave', m.el).onclick = async () => {
    const f = readForm(m.el); if (!f) return;
    if (f.n1.length < 8) return toast('Kata sandi baru minimal 8 karakter.', 'warn');
    if (f.n1 !== f.n2) return toast('Ulangan kata sandi tidak sama.', 'warn');
    const b = $('#pwSave', m.el); b.disabled = true;
    try {
      const r = await api('auth.gantiSandi', { lama: f.old, baru: f.n1 });
      S.token = r.token; LS.set('session', { token: r.token, user: S.user.Username, exp: Date.now() + 11 * 3600 * 1000 });
      m.close(); toast('Kata sandi berhasil diganti.');
    } catch (e) { toast(e.message, 'error'); b.disabled = false; }
  };
}


/* ===================== 9. DASHBOARD ===================== */
function guruPengampu(kode) {
  const r = rombel();
  const g = S.users.find(u => u.Peran === ROLE.GURU && u.Status !== 'Nonaktif' && toks(u.Penugasan_Mapel).some(t => t === kode || t === 'ALL' || (t === 'AGAMA' && mapelBy(kode)?.Kelompok === 'Agama'))
    && toks(u.Penugasan_Rombel).some(t => t === 'ALL' || t === r?.ID_Rombel || t === r?.Kelas || t === (r?.Kelas + '-' + r?.Nama_Kelas)));
  return g ? (g.Nama_Lengkap || g.Username) : (r?.Nama_Guru_Kelas || 'Wali kelas');
}
function kokuStats() {
  return memo('kokuStats', () => {
    let exp = 0, fill = 0; const cap = { M: 0, C: 0, B: 0, BB: 0 };
    temaList().forEach(t => {
      const pas = temaPasangan(t).filter(p => p.Subdimensi);
      siswaAktif().forEach(s => { const k = calcK(s, t); pas.forEach(() => exp++); k.Capaian.forEach(c => { if (c) { fill++; cap[c]++; } }); });
    });
    return { exp, fill, persen: pct(fill, exp), cap, tema: temaList().length };
  });
}
function rekapStats() {
  return memo('rekapStats', () => {
    let S_ = 0, I = 0, A = 0, done = 0; const perhatian = [];
    siswaAktif().forEach(s => {
      const r = rekapOf(s.ID_Siswa);
      S_ += num(r.Sakit) || 0; I += num(r.Izin) || 0; A += num(r.Tanpa_Keterangan) || 0;
      if (String(r.Catatan_Wali_Kelas || '').trim() && r.Sakit !== undefined && r.Sakit !== '') done++;
      if ((num(r.Tanpa_Keterangan) || 0) > 3) perhatian.push(s);
    });
    return { S: S_, I, A, done, persen: pct(done, siswaAktif().length), perhatian };
  });
}
function statusBadge(p) { return p >= 75 ? '<span class="badge green">Baik</span>' : p >= 40 ? '<span class="badge amber">Cukup</span>' : '<span class="badge red">Kurang</span>'; }
function ring(p, color, label) { return `<div class="ring" style="--p:${p};--c:${color}" data-label="${label ?? p + '%'}" role="img" aria-label="${p} persen"></div>`; }

RENDER.dashboard = el => {
  const st = stats(), ks = kokuStats(), rs = rekapStats(), lg = leger();
  const all = []; siswaAktif().forEach(s => mapelSiswa(s).forEach(m => { const c = calcN(s, m.Kode); if (c.Nilai_Rapor != null && (!isGuru() || canEditMapel(m.Kode))) all.push(c.Nilai_Rapor); }));
  const rata = all.length ? sum(all) / all.length : null;
  const grp = g => { const xs = st.perMapel.filter(p => g(p.m)); const e = sum(xs.map(x => x.exp)), f = sum(xs.map(x => x.fill)); return e ? pct(f, e) + '%' : '–'; };
  const totalPred = sum(Object.values(st.pred));
  const progRows = st.perMapel.map(p => { const v = pct(p.fill, p.exp); const cls = v >= 85 ? 'green' : v >= 60 ? '' : v >= 30 ? 'amber' : 'red';
    return `<tr><td class="cell-name">${esc(p.m.Nama_Rapor)}</td><td class="muted hide-sm">${esc(guruPengampu(p.m.Kode))}</td><td style="min-width:120px"><div class="prog ${cls}"><i style="width:${v}%"></i></div></td><td class="r bold">${v}%</td></tr>`; }).join('');
  const dl = st.dList.slice().sort((a, b) => a.nilai - b.nilai);
  const dItems = dl.slice(0, 6).map(d => `<div class="list-item"><span class="avatar">${esc(initials(d.s.Nama_Siswa))}</span><div class="grow"><div class="bold truncate">${esc(d.s.Nama_Siswa)}</div><div class="small muted truncate">${esc(d.m.Singkatan || d.m.Nama_Rapor)} · Nilai ${d.nilai} (KKTP ${kktpMapel(d.m.Kode)})</div></div><span class="badge amber">Predikat D</span></div>`).join('');
  const insight = buildInsight(st, ks, rs, lg, rata);
  el.innerHTML = `
  <div class="grid g-8-4">
    <div class="card">
      <div class="card-h"><h2>Distribusi Predikat Nilai Rapor</h2><span class="badge blue">${esc(rombelLabel(rombel()))} · Smt ${S.ctx.semester}</span></div>
      <div class="card-b"><div class="grid g2" style="align-items:center">
        <div class="panel">
          <div class="small muted">Nilai rapor terisi</div>
          <div class="row between"><div style="font-family:var(--font-h);font-size:30px;font-weight:700" class="tnum">${st.fill}</div><span class="badge teal">${st.persen}% lengkap</span></div>
          <div class="small muted">Semester ${SEM_LABEL[S.ctx.semester]} · Tahun Ajaran ${esc(S.ctx.tahun)}</div>
          <div class="mt-3" style="border-top:1px solid var(--border);padding-top:10px">
            <div class="row between small"><span class="muted">Rata-rata kelas</span><b class="tnum">${fmt1(rata)}</b></div>
            <div class="row between small mt-2"><span class="muted">Tuntas KKTP</span><b class="tnum">${st.tuntas}</b></div>
            <div class="row between small mt-2"><span class="muted">Di bawah KKTP</span><b class="tnum">${st.bawah}</b></div>
            <div class="row between small mt-2"><span class="muted">Siswa predikat D</span><b class="tnum" style="color:var(--warning-ink)">${st.dSiswa}</b></div>
          </div>
        </div>
        <div>
          <div class="chart-box" style="height:200px"><canvas id="chPred" aria-label="Diagram distribusi predikat" role="img"></canvas></div>
          <div class="legend-list mt-3">${['A', 'B', 'C', 'D'].map(p => `<div><span class="sw" style="background:${PRED_COLOR[p]}"></span>Predikat ${p} <b class="tnum">${pct(st.pred[p], totalPred)}%</b> <span class="muted xs">(${st.pred[p]})</span></div>`).join('')}</div>
        </div>
      </div></div>
    </div>
    <div class="card">
      <div class="card-h"><h2>Kelengkapan Nilai per Mapel</h2></div>
      <div class="card-b">
        <div class="row gap-lg wrap small"><div><div class="muted">Mapel Umum</div><b style="font-size:20px" class="tnum">${grp(m => m.Kelompok === 'Umum')}</b></div><div><div class="muted">Agama</div><b style="font-size:20px" class="tnum">${grp(m => m.Kelompok === 'Agama')}</b></div><div><div class="muted">Seni &amp; Mulok</div><b style="font-size:20px" class="tnum">${grp(m => m.Kelompok === 'Seni Pilihan' || m.Kelompok === 'Muatan Lokal')}</b></div></div>
        <div class="chart-box mt-3" style="height:230px"><canvas id="chMapel" aria-label="Diagram kelengkapan per mapel" role="img"></canvas></div>
      </div>
    </div>
  </div>
  ${isGuru() ? '' : `<div class="grid g3 mt-4">
    <div class="card"><div class="card-b row"><div class="grow"><h3>Intrakurikuler</h3><div class="mt-1">${statusBadge(st.persen)}</div><div class="small muted mt-2">${st.fill} dari ${st.exp} nilai rapor terisi</div><button class="link mt-1" data-go="nilai">Buka Input Nilai ${ic('right', 'sm')}</button></div>${ring(st.persen, 'var(--primary)')}</div></div>
    <div class="card"><div class="card-b row"><div class="grow"><h3>Kokurikuler</h3><div class="mt-1">${statusBadge(ks.persen)}</div><div class="small muted mt-2">${ks.tema} tema · ${ks.fill}/${ks.exp} skor subdimensi</div><button class="link mt-1" data-go="koku">Buka Kokurikuler ${ic('right', 'sm')}</button></div>${ring(ks.persen, 'var(--accent)')}</div></div>
    <div class="card"><div class="card-b row"><div class="grow"><h3>Rekap Semester</h3><div class="mt-1">${statusBadge(rs.persen)}</div><div class="small muted mt-2">S ${rs.S} · I ${rs.I} · A ${rs.A} hari</div><button class="link mt-1" data-go="rekap">Buka Rekap ${ic('right', 'sm')}</button></div><div style="width:96px"><div class="chart-box sm" style="height:96px"><canvas id="chHadir" aria-label="Diagram kehadiran" role="img"></canvas></div></div></div></div>
  </div>`}
  <div class="grid g-8-4 mt-4">
    <div class="card"><div class="card-h"><h2>Progres per Mapel &amp; Guru</h2><button class="link" data-go="nilai">Input nilai ${ic('right', 'sm')}</button></div>
      <div class="card-b" style="padding-top:12px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mata Pelajaran</th><th class="hide-sm">Guru Pengampu</th><th>Progres</th><th class="r">Capaian</th></tr></thead><tbody>${progRows || `<tr><td colspan="4" class="center muted">Belum ada mapel aktif.</td></tr>`}</tbody></table></div></div></div>
    <div class="card"><div class="card-h"><h2>Siswa Perlu Bimbingan</h2><span class="badge amber">${st.dSiswa} Siswa</span></div>
      <div class="card-b" style="padding-top:8px">${dItems || `<div class="empty" style="padding:24px 8px">${ic('checkc')}<h3>Tidak ada predikat D</h3><p class="small">Semua nilai rapor yang terisi berada di atas batas predikat D.</p></div>`}
      ${dl.length > 6 ? `<p class="small muted mt-2">+${dl.length - 6} nilai lainnya</p>` : ''}
      ${isWaliOf() && dl.length ? `<button class="btn btn-outline btn-block mt-3" id="btnCatatanBimbingan">${ic('msg', 'sm')} Buat Catatan Bimbingan</button>` : ''}</div></div>
  </div>
  <div class="card insight mt-4"><div class="card-h"><h2 class="row gap-sm">${ic('wand')} Analisis Otomatis</h2><span class="small muted">Dihasilkan dari data rombel ini</span></div><div class="card-b"><ul>${insight.map(t => `<li>${t}</li>`).join('')}</ul></div></div>
  ${(isAdmin() || isKepsek()) ? `<div class="card mt-4" id="ringkasanCard">${ringkasanHTML()}</div>` : ''}`;
  const b = $('#btnCatatanBimbingan', el); if (b) b.onclick = () => { setUi('rekap', 'tab', 'catatan'); go('rekap'); };
  drawCharts();
  if ((isAdmin() || isKepsek()) && !S.ringkasan) loadRingkasan();
};
function buildInsight(st, ks, rs, lg, rata) {
  const out = [];
  if (!siswaAktif().length) return ['Belum ada siswa aktif di rombel ini. Tambahkan siswa di menu Data Siswa atau impor dari file Excel lama.'];
  out.push(`Kelengkapan nilai rapor <b>${st.persen}%</b> (${st.fill} dari ${st.exp}).` + (st.persen < 100 ? ` Masih ada <b>${st.exp - st.fill}</b> nilai yang perlu diisi.` : ' Semua nilai sudah lengkap.'));
  const low = st.perMapel.filter(p => p.exp).sort((a, b) => pct(a.fill, a.exp) - pct(b.fill, b.exp))[0];
  if (low && pct(low.fill, low.exp) < 100) out.push(`Mapel paling tertinggal: <b>${esc(low.m.Nama_Rapor)}</b> (${pct(low.fill, low.exp)}% terisi) — pengampu: ${esc(guruPengampu(low.m.Kode))}.`);
  if (rata != null) {
    const ranked = lg.cols.map((c, i) => ({ c, a: lg.colStats[i].avg })).filter(x => x.a != null).sort((a, b) => b.a - a.a);
    out.push(`Rata-rata nilai rapor kelas <b>${fmt1(rata)}</b>` + (ranked.length > 1 ? `; tertinggi di <b>${esc(ranked[0].c.label)}</b> (${fmt1(ranked[0].a)}), terendah di <b>${esc(ranked[ranked.length - 1].c.label)}</b> (${fmt1(ranked[ranked.length - 1].a)}).` : '.'));
  }
  if (st.dList.length) {
    const cnt = {}; st.dList.forEach(d => { cnt[d.m.Singkatan || d.m.Kode] = (cnt[d.m.Singkatan || d.m.Kode] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    out.push(`<b>${st.dSiswa} siswa</b> memiliki predikat D (${st.dList.length} nilai), terbanyak di <b>${esc(top[0])}</b>. Pertimbangkan remedial atau pendampingan khusus.`);
  } else if (st.fill) out.push('Tidak ada siswa dengan predikat D. Pertahankan!');
  if (!isGuru()) {
    const top = lg.rows.filter(r => r.rank === 1)[0];
    if (top && top.jumlah) out.push(`Peringkat 1 sementara: <b>${esc(top.s.Nama_Siswa)}</b> dengan jumlah nilai ${top.jumlah}.`);
    if (ks.tema) { const tot = sum(Object.values(ks.cap)); if (tot) out.push(`Capaian kokurikuler: Mahir ${pct(ks.cap.M, tot)}%, Cakap ${pct(ks.cap.C, tot)}%, Berkembang ${pct(ks.cap.B, tot)}%, Belum Berkembang ${pct(ks.cap.BB, tot)}%.`); }
    else out.push('Belum ada tema kokurikuler untuk semester ini. Buat tema di menu Kokurikuler.');
    if (rs.perhatian.length) out.push(`Kehadiran: ${rs.perhatian.map(s => esc(RC.panggilan(s))).slice(0, 4).join(', ')} tidak hadir tanpa keterangan lebih dari 3 hari.`);
  }
  return out;
}
function ringkasanHTML() {
  if (!S.ringkasan) return `<div class="card-h"><h2>Ringkasan Seluruh Rombel</h2></div><div class="card-b"><div class="sk" style="height:120px"></div></div>`;
  const R = S.ringkasan, fase = {};
  R.rombel.forEach(r => { const f = fase[r.Fase] = fase[r.Fase] || { e: 0, t: 0 }; f.e += r.Diharapkan; f.t += r.Terisi; });
  return `<div class="card-h"><h2>Ringkasan Seluruh Rombel</h2><span class="small muted">TP ${esc(R.tahun)} · Semester ${SEM_LABEL[R.semester]} · diperbarui ${waktuID(R.waktu)}</span></div>
  <div class="card-b"><div class="row wrap gap-lg mb-4">${['A', 'B', 'C'].map(f => { const p = fase[f] ? pct(fase[f].t, fase[f].e) : 0; return `<div class="row">${ring(p, f === 'A' ? 'var(--primary)' : f === 'B' ? 'var(--accent)' : 'var(--success)')}<div><b>Fase ${f}</b><div class="small muted">${f === 'A' ? 'Kelas I–II' : f === 'B' ? 'Kelas III–IV' : 'Kelas V–VI'}</div></div></div>`; }).join('')}</div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Rombel</th><th class="hide-sm">Wali Kelas</th><th class="c">Siswa</th><th>Kelengkapan</th><th class="c">Predikat D</th><th></th></tr></thead><tbody>
  ${R.rombel.map(r => `<tr><td class="cell-name">Kelas ${esc(RC.ejaanKelas(r.Kelas))} ${esc(r.Nama_Kelas)}</td><td class="muted hide-sm">${esc(r.Guru || '-')}</td><td class="c">${r.Siswa}</td><td style="min-width:140px"><div class="row gap-sm"><div class="prog grow ${r.Persen >= 85 ? 'green' : r.Persen < 40 ? 'red' : ''}"><i style="width:${r.Persen}%"></i></div><b class="small tnum">${r.Persen}%</b></div></td><td class="c">${r.PredikatD ? `<span class="badge amber">${r.PredikatD}</span>` : '0'}</td><td class="r"><button class="btn btn-xs btn-soft" data-open-rombel="${esc(r.ID_Rombel)}">Buka</button></td></tr>`).join('') || '<tr><td colspan="6" class="center muted">Belum ada rombel pada tahun pelajaran aktif.</td></tr>'}
  </tbody></table></div></div>`;
}
async function loadRingkasan() {
  try { S.ringkasan = await api('ringkasan.sekolah', {}); const c = $('#ringkasanCard'); if (c) c.innerHTML = ringkasanHTML(); }
  catch (e) { const c = $('#ringkasanCard'); if (c) c.innerHTML = `<div class="card-b muted small">Ringkasan sekolah belum tersedia: ${esc(e.message)}</div>`; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-open-rombel]'); if (b) { const r = S.rombels.find(x => x.ID_Rombel === b.dataset.openRombel); if (r) setCtx({ tahun: r.Tahun_Pelajaran, rombelId: r.ID_Rombel }); } });

function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function drawCharts() {
  if (!window.Chart || S.page !== 'dashboard') return;
  Object.values(S.charts).forEach(c => { try { c.destroy(); } catch (e) { } }); S.charts = {};
  const text = cssVar('--muted'), grid = cssVar('--border');
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif'; Chart.defaults.color = text; Chart.defaults.animation.duration = 450;
  const st = stats();
  const c1 = $('#chPred');
  if (c1) S.charts.pred = new Chart(c1, { type: 'doughnut', data: { labels: ['A', 'B', 'C', 'D'].map(p => 'Predikat ' + p), datasets: [{ data: ['A', 'B', 'C', 'D'].map(p => st.pred[p]), backgroundColor: ['A', 'B', 'C', 'D'].map(p => PRED_COLOR[p]), borderWidth: 2, borderColor: cssVar('--surface') }] },
    options: { cutout: '68%', maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => `${x.label}: ${x.raw} nilai` } } } } });
  const c2 = $('#chMapel');
  if (c2) { const pm = st.perMapel; S.charts.mapel = new Chart(c2, { type: 'bar', data: { labels: pm.map(p => p.m.Kelompok === 'Agama' ? 'PA ' + (AGAMA[p.m.Kode_Agama] || '') : (p.m.Singkatan || p.m.Kode)), datasets: [{ label: 'Kelengkapan (%)', data: pm.map(p => pct(p.fill, p.exp)), backgroundColor: pm.map(p => { const v = pct(p.fill, p.exp); return v >= 85 ? '#1E4D8C' : v >= 60 ? '#17B5C9' : v >= 30 ? '#F2B01E' : '#D64545'; }), borderRadius: 6, maxBarThickness: 26 }] },
    options: { maintainAspectRatio: false, scales: { y: { min: 0, max: 100, ticks: { callback: v => v + '%' }, grid: { color: grid } }, x: { grid: { display: false } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => `${x.raw}% terisi (${pm[x.dataIndex].fill}/${pm[x.dataIndex].exp})` } } } } }); }
  const c3 = $('#chHadir');
  if (c3) { const rs = rekapStats(); const tot = rs.S + rs.I + rs.A; S.charts.hadir = new Chart(c3, { type: 'doughnut', data: { labels: ['Sakit', 'Izin', 'Tanpa Keterangan'], datasets: [{ data: tot ? [rs.S, rs.I, rs.A] : [1], backgroundColor: tot ? ['#1E4D8C', '#17B5C9', '#D64545'] : [grid], borderWidth: 0 }] }, options: { cutout: '62%', maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: !!tot } } } }); }
}

/* ===================== 10. DATA SISWA ===================== */
const SENI = () => S.mapel.filter(m => m.Kelompok === 'Seni Pilihan' && m.Status !== 'Nonaktif');
RENDER.siswa = el => {
  const tab = ui('siswa', 'tab', 'daftar'), w = isWaliOf();
  el.innerHTML = `<div class="card">
    <div class="row between" style="padding-right:16px"><div class="tabs grow" role="tablist">
      ${[['daftar', 'Daftar Siswa'], ['mutasi', 'Mutasi'], ['impor', 'Impor Excel']].map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-stab="${k}" role="tab" aria-selected="${tab === k}">${l}</button>`).join('')}
    </div><span class="badge blue hide-sm">${ic('usercheck', 'sm')} ${siswaAktif().length}/60 siswa</span></div>
    <div id="siswaBody"></div></div>`;
  $$('[data-stab]', el).forEach(b => b.onclick = () => { setUi('siswa', 'tab', b.dataset.stab); RENDER.siswa(el); });
  const body = $('#siswaBody', el);
  if (tab === 'daftar') renderDaftarSiswa(body, w);
  else if (tab === 'mutasi') renderMutasi(body, w);
  else renderImpor(body, w);
};
function renderDaftarSiswa(body, w) {
  const q = ui('siswa', 'q', ''), fa = ui('siswa', 'agama', ''), fs = ui('siswa', 'status', 'Aktif');
  body.innerHTML = `<div class="card-b">
    <div class="row wrap">
      <div class="input-ic grow" style="min-width:220px;max-width:380px">${ic('search')}<input class="input" id="sq" placeholder="Cari nama, NIS, atau NISN…" value="${esc(q)}" aria-label="Cari siswa"></div>
      <select class="select" id="sfa" style="width:auto" aria-label="Filter agama"><option value="">Semua Agama</option>${Object.entries(AGAMA).map(([k, v]) => opt(k, k + ' · ' + v, fa)).join('')}</select>
      <select class="select" id="sfs" style="width:auto" aria-label="Filter status">${[['', 'Semua Status'], ['Aktif', 'Aktif'], ['Pindah', 'Pindah'], ['Lulus', 'Lulus']].map(o => opt(o[0], o[1], fs)).join('')}</select>
      <div class="row wrap" style="margin-left:auto">
        <button class="btn btn-ghost btn-sm" id="btnTpl">${ic('download', 'sm')} Unduh Template</button>
        ${w ? `<button class="btn btn-outline btn-sm" id="btnNaik">${ic('move', 'sm')} Naik Kelas Massal</button><button class="btn btn-primary btn-sm" id="btnAdd">${ic('plus', 'sm')} Tambah Siswa</button>` : ''}
      </div>
    </div></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th class="c">No.</th><th>NISN / NIS</th><th>Nama Siswa</th><th class="c">L/P</th><th>Agama</th><th class="hide-sm">Tempat &amp; Tanggal Lahir</th><th class="hide-sm">Orang Tua</th><th>Seni Pilihan</th><th>Status</th><th class="r">Aksi</th></tr></thead><tbody id="sRows"></tbody></table></div>
    <div class="card-f" style="justify-content:space-between"><span class="small muted" id="sCount"></span><span class="small muted">Maksimal 60 siswa per rombel</span></div>`;
  const draw = () => {
    const qq = ui('siswa', 'q', '').toLowerCase(), a = ui('siswa', 'agama', ''), st = ui('siswa', 'status', 'Aktif');
    const list = siswaSemua().filter(s => (!a || String(s.Kode_Agama) === a) && (!st || (s.Status || 'Aktif') === st) && (!qq || [s.Nama_Siswa, s.NIS, s.NISN, s.Nama_Panggilan].join(' ').toLowerCase().includes(qq)));
    const agCls = { 1: 'blue', 2: 'teal', 3: 'teal', 4: 'amber', 5: 'amber', 6: 'amber', 7: '' };
    $('#sRows', body).innerHTML = list.map(s => {
      const seni = mapelBy(s.Seni_Pilihan);
      return `<tr><td class="c tnum">${esc(String(s.No_Presensi || '').padStart(2, '0'))}</td><td><div class="tnum">${esc(s.NISN || '-')}</div><div class="sub tnum">${esc(s.NIS || '')}</div></td>
      <td><div class="cell-name">${esc(s.Nama_Siswa)}</div><div class="sub">Panggilan: ${esc(RC.panggilan(s))}</div></td><td class="c">${esc(s.Jenis_Kelamin || '-')}</td>
      <td><span class="badge ${agCls[s.Kode_Agama] || ''}">${esc(s.Kode_Agama)} · ${esc(AGAMA[s.Kode_Agama] || s.Agama || '-')}</span></td>
      <td class="hide-sm nowrap">${esc(s.Tempat_Lahir || '-')}${s.Tanggal_Lahir ? ', ' + esc(tglID(s.Tanggal_Lahir)) : ''}</td>
      <td class="hide-sm"><div>Ayah: ${esc(s.Nama_Ayah || '-')}</div><div class="sub">Ibu: ${esc(s.Nama_Ibu || '-')}</div></td>
      <td>${esc(seni ? seni.Nama_Rapor.replace(/^Seni dan Budaya:\s*/, '') : '-')}</td>
      <td><span class="badge ${(s.Status || 'Aktif') === 'Aktif' ? 'green' : 'amber'}"><span class="led"></span>${esc(s.Status || 'Aktif')}</span></td>
      <td class="r nowrap"><button class="btn btn-icon" data-sview="${s.ID_Siswa}" aria-label="Lihat ${esc(s.Nama_Siswa)}">${ic('eye')}</button>${w ? `<button class="btn btn-icon" data-sedit="${s.ID_Siswa}" aria-label="Ubah ${esc(s.Nama_Siswa)}">${ic('edit')}</button><button class="btn btn-icon danger" data-sdel="${s.ID_Siswa}" aria-label="Hapus ${esc(s.Nama_Siswa)}">${ic('trash')}</button>` : ''}</td></tr>`;
    }).join('') || `<tr><td colspan="10">${emptyState('users', 'Belum ada siswa', w ? 'Klik <b>Tambah Siswa</b> atau gunakan tab <b>Impor Excel</b> untuk memasukkan data dari file rapor lama.' : 'Data siswa belum tersedia.')}</td></tr>`;
    $('#sCount', body).innerHTML = `Menampilkan <b>${list.length}</b> dari <b>${siswaSemua().length}</b> siswa`;
  };
  draw();
  $('#sq', body).oninput = debounce(e => { setUi('siswa', 'q', e.target.value); draw(); }, 200);
  $('#sfa', body).onchange = e => { setUi('siswa', 'agama', e.target.value); draw(); };
  $('#sfs', body).onchange = e => { setUi('siswa', 'status', e.target.value); draw(); };
  $('#btnTpl', body).onclick = unduhTemplateSiswa;
  if (w) { $('#btnAdd', body).onclick = () => formSiswa(); $('#btnNaik', body).onclick = naikKelasMassal; }
  body.onclick = e => {
    const v = e.target.closest('[data-sview]'), ed = e.target.closest('[data-sedit]'), d = e.target.closest('[data-sdel]');
    if (v) lihatSiswa(siswaById(v.dataset.sview));
    if (ed) formSiswa(siswaById(ed.dataset.sedit));
    if (d) { const s = siswaById(d.dataset.sdel); confirmBox(`Hapus <b>${esc(s.Nama_Siswa)}</b> dari rombel ini? Nilai yang sudah ada tetap tersimpan di arsip.`, { ok: 'Hapus', danger: true }).then(ok => { if (ok) { commit('hapusSiswa', { ID_Siswa: s.ID_Siswa }); toast('Siswa dihapus.'); } }); }
  };
}
const SISWA_FIELDS = [
  ['Identitas Peserta Didik'], ['No_Presensi', 'No. Presensi', 'number', true, 'min="1" max="60"'], ['NISN', 'NISN', 'text', false, 'inputmode="numeric" pattern="\\d{0,10}" maxlength="10"'], ['NIS', 'NIS', 'text'],
  ['Nama_Siswa', 'Nama Lengkap', 'text', true, '', 'span2'], ['Nama_Panggilan', 'Nama Panggilan', 'text', false, 'placeholder="Dipakai di deskripsi: Ananda …"'],
  ['Tempat_Lahir', 'Tempat Lahir', 'text'], ['Tanggal_Lahir', 'Tanggal Lahir', 'date'], ['Jenis_Kelamin', 'Jenis Kelamin', 'sel:jk', true],
  ['Kode_Agama', 'Kode Agama', 'sel:agama', true], ['Seni_Pilihan', 'Seni Pilihan', 'sel:seni'], ['Status', 'Status', 'sel:status'],
  ['Pendidikan_Sebelumnya', 'Pendidikan Sebelumnya', 'text'], ['Alamat_Peserta_Didik', 'Alamat Peserta Didik', 'text', false, '', 'span2'],
  ['Orang Tua'], ['Nama_Ayah', 'Nama Ayah', 'text'], ['Nama_Ibu', 'Nama Ibu', 'text'], ['Pekerjaan_Ayah', 'Pekerjaan Ayah', 'text'], ['Pekerjaan_Ibu', 'Pekerjaan Ibu', 'text'],
  ['Alamat_Ortu_Jalan', 'Alamat Orang Tua (Jalan/Kampung/RT/RW)', 'text', false, '', 'span2'], ['Alamat_Ortu_Kelurahan', 'Kelurahan/Desa', 'text'], ['Alamat_Ortu_Kecamatan', 'Kecamatan', 'text'],
  ['Alamat_Ortu_Kota', 'Kota/Kabupaten', 'text'], ['Alamat_Ortu_Provinsi', 'Provinsi', 'text'],
  ['Wali Peserta Didik'], ['Nama_Wali', 'Nama Wali', 'text'], ['Pekerjaan_Wali', 'Pekerjaan Wali', 'text'], ['Alamat_Wali', 'Alamat Wali', 'text', false, '', 'span2']
];
function formSiswa(s) {
  const isNew = !s;
  const next = Math.max(0, ...siswaSemua().map(x => num(x.No_Presensi) || 0)) + 1;
  s = s || { No_Presensi: next, Kode_Agama: '1', Jenis_Kelamin: 'L', Status: 'Aktif', Alamat_Ortu_Kecamatan: S.setting.Kecamatan || '', Alamat_Ortu_Kota: S.setting.Kabupaten || '', Alamat_Ortu_Provinsi: S.setting.Provinsi || '' };
  if (isNew && siswaAktif().length >= 60) return toast('Rombel sudah berisi 60 siswa (batas maksimum).', 'warn');
  const sels = { jk: [['L', 'L · Laki-laki'], ['P', 'P · Perempuan']], agama: Object.entries(AGAMA).map(([k, v]) => [k, k + ' · ' + v]), seni: [['', '— Belum memilih —']].concat(SENI().map(m => [m.Kode, m.Nama_Rapor.replace(/^Seni dan Budaya:\s*/, '')])), status: [['Aktif', 'Aktif'], ['Pindah', 'Pindah'], ['Lulus', 'Lulus']] };
  const html = SISWA_FIELDS.map(f => {
    if (f.length === 1) return `<div class="form-sec">${f[0]}</div>`;
    const [name, label, type, req, attrs = '', cls = ''] = f;
    return fieldHTML({ name, label, value: s[name] ?? '', type: type.startsWith('sel:') ? 'text' : type, req, opts: type.startsWith('sel:') ? sels[type.slice(4)] : null, attrs, cls });
  }).join('');
  const m = openModal({ title: isNew ? 'Tambah Siswa' : 'Ubah Data Siswa', size: 'lg', body: `<form class="form-grid c3" id="fSiswa" novalidate>${html}</form>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="sSave">${ic('save', 'sm')} Simpan</button>` });
  $('#sSave', m.el).onclick = () => {
    const f = readForm($('#fSiswa', m.el)); if (!f) return;
    const dup = siswaSemua().find(x => x.ID_Siswa !== s.ID_Siswa && f.NISN && x.NISN === f.NISN);
    if (dup) return toast('NISN sudah dipakai oleh ' + dup.Nama_Siswa + '.', 'warn');
    const payload = Object.assign({}, f, { ID_Siswa: s.ID_Siswa || uid(), ID_Rombel: s.ID_Rombel || S.ctx.rombelId, Agama: AGAMA[f.Kode_Agama] });
    commit('siswa', payload); m.close(); toast(isNew ? 'Siswa ditambahkan.' : 'Data siswa diperbarui.');
  };
}
function lihatSiswa(s) {
  const rows = SISWA_FIELDS.filter(f => f.length > 1).map(([k, l]) => {
    let v = s[k] || '-'; if (k === 'Kode_Agama') v = s[k] + ' · ' + (AGAMA[s[k]] || ''); if (k === 'Tanggal_Lahir') v = tglID(v); if (k === 'Seni_Pilihan') v = mapelBy(v)?.Nama_Rapor || '-';
    return `<tr><td class="muted" style="width:42%">${esc(l)}</td><td class="bold">${esc(v)}</td></tr>`;
  }).join('');
  openModal({ title: esc(s.Nama_Siswa), size: 'lg', body: `<div class="tbl-wrap"><table class="tbl">${rows}</table></div>`,
    foot: `<button class="btn btn-outline" data-close>Tutup</button>${isWaliOf() ? `<button class="btn btn-primary" data-close id="vEdit">${ic('edit', 'sm')} Ubah</button>` : ''}`,
    onOpen: el => { const b = $('#vEdit', el); if (b) b.addEventListener('click', () => setTimeout(() => formSiswa(s), 10)); } });
}
function naikKelasMassal() {
  const r = rombel(); const nk = RC.kelasBerikut(r.Kelas);
  const [y1, y2] = String(r.Tahun_Pelajaran).split('/').map(Number);
  const nextYear = y1 ? `${y1 + 1}/${y2 + 1}` : '';
  const targets = S.rombels.filter(x => x.ID_Rombel !== r.ID_Rombel).sort((a, b) => String(b.Tahun_Pelajaran).localeCompare(a.Tahun_Pelajaran));
  const def = targets.find(x => x.Tahun_Pelajaran === nextYear && x.Kelas === nk && x.Nama_Kelas === r.Nama_Kelas) || targets.find(x => x.Tahun_Pelajaran === nextYear && x.Kelas === nk);
  const list = siswaAktif().filter(s => s.ID_Rombel === r.ID_Rombel);
  const rek2 = S.ctx.semester === '2';
  const m = openModal({ title: 'Naik Kelas Massal', size: 'lg', body: `
    <div class="notice info mb-4">${ic('info')}<div>Siswa dipindahkan ke rombel tujuan. Nilai, rekap, dan rapor di rombel asal tetap tersimpan sebagai riwayat.${rek2 ? ' Siswa berstatus <b>Tinggal</b> pada tab Kenaikan tidak dicentang otomatis.' : ''}</div></div>
    <div class="form-grid c2">
      <div class="field"><label class="label" for="nkTo">Rombel tujuan</label><select class="select" id="nkTo">${targets.length ? targets.map(x => opt(x.ID_Rombel, x.Tahun_Pelajaran + ' · ' + rombelLabel(x), def?.ID_Rombel)).join('') : '<option value="">— Belum ada rombel lain —</option>'}</select></div>
      ${isAdmin() && nk && !def ? `<div class="field"><span class="label">&nbsp;</span><button class="btn btn-soft" id="nkNew" type="button">${ic('plus', 'sm')} Buat rombel ${esc(nextYear)} · Kelas ${nk} ${esc(r.Nama_Kelas)}</button></div>` : ''}
    </div>
    <div class="row between mt-4"><b>Pilih siswa (${list.length})</b><label class="chk"><input type="checkbox" id="nkAll" checked> Pilih semua</label></div>
    <div class="tbl-wrap mt-2" style="max-height:320px"><table class="tbl"><tbody>${list.map(s => { const tinggal = rek2 && rekapOf(s.ID_Siswa).Kenaikan === 'Tinggal'; return `<tr><td style="width:40px"><input type="checkbox" class="nkc" value="${s.ID_Siswa}" ${tinggal ? '' : 'checked'} aria-label="${esc(s.Nama_Siswa)}"></td><td>${esc(s.Nama_Siswa)}</td><td class="r">${tinggal ? '<span class="badge amber">Tinggal</span>' : ''}</td></tr>`; }).join('')}</tbody></table></div>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="nkGo">${ic('move', 'sm')} Pindahkan</button>` });
  $('#nkAll', m.el).onchange = e => $$('.nkc', m.el).forEach(c => { c.checked = e.target.checked; });
  const nb = $('#nkNew', m.el);
  if (nb) nb.onclick = () => {
    const id = nextYear.slice(0, 4) + '-' + nk + '-' + r.Nama_Kelas;
    commit('rombel', { ID_Rombel: id, Tahun_Pelajaran: nextYear, Kelas: nk, Ejaan_Kelas: RC.EJAAN[nk], Nama_Kelas: r.Nama_Kelas, Fase: RC.faseKelas(nk), Nama_Guru_Kelas: '', NIP_Guru_Kelas: '', Username_Wali: '', Titi_Mangsa_Awal_Masuk: '', Status: 'Aktif' }, null, { render: false });
    renderHeroCtx(); m.close(); setTimeout(naikKelasMassal, 50); toast('Rombel tujuan dibuat.');
  };
  $('#nkGo', m.el).onclick = async () => {
    const to = $('#nkTo', m.el).value, ids = $$('.nkc:checked', m.el).map(c => c.value);
    if (!to) return toast('Pilih rombel tujuan.', 'warn');
    if (!ids.length) return toast('Pilih minimal satu siswa.', 'warn');
    const tr = S.rombels.find(x => x.ID_Rombel === to);
    if (!(await confirmBox(`Pindahkan <b>${ids.length} siswa</b> ke ${esc(tr.Tahun_Pelajaran)} · ${esc(rombelLabel(tr))}?`, { ok: 'Pindahkan' }))) return;
    commit('naikKelas', { fromRombel: r.ID_Rombel, toRombel: to, siswaIds: ids }); m.close(); toast(ids.length + ' siswa dipindahkan.');
  };
}
function renderMutasi(body, w) {
  const list = (S.rd?.mutasi || []).slice().sort((a, b) => String(b.Tanggal).localeCompare(a.Tanggal));
  body.innerHTML = `<div class="card-b row between wrap"><p class="small muted">Catatan siswa keluar/masuk untuk dokumen <b>Keterangan Pindah Sekolah</b> (3 baris per tabel).</p>
    ${w ? `<button class="btn btn-primary btn-sm" id="mAdd">${ic('plus', 'sm')} Catat Mutasi</button>` : ''}</div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Nama Siswa</th><th>Jenis</th><th>Kelas</th><th class="hide-sm">Sekolah Asal/Tujuan</th><th class="hide-sm">Sebab</th><th class="r">Aksi</th></tr></thead><tbody>
    ${list.map(m => `<tr><td class="nowrap">${esc(tglID(m.Tanggal))}</td><td class="cell-name">${esc(m.Nama_Siswa)}</td><td><span class="badge ${m.Jenis === 'Keluar' ? 'amber' : 'teal'}">${esc(m.Jenis)}</span></td><td>${esc(m.Kelas)}</td><td class="hide-sm">${esc(m.Nama_Sekolah || '-')}</td><td class="hide-sm">${esc(m.Sebab || '-')}</td>
      <td class="r nowrap">${w ? `<button class="btn btn-icon" data-medit="${m.ID}" aria-label="Ubah">${ic('edit')}</button><button class="btn btn-icon danger" data-mdel="${m.ID}" aria-label="Hapus">${ic('trash')}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="7">${emptyState('move', 'Belum ada mutasi', 'Catat siswa yang keluar atau masuk ke rombel ini.')}</td></tr>`}
    </tbody></table></div>`;
  if (w) $('#mAdd', body).onclick = () => formMutasi();
  body.onclick = e => {
    const ed = e.target.closest('[data-medit]'), d = e.target.closest('[data-mdel]');
    if (ed) formMutasi((S.rd.mutasi || []).find(x => x.ID === ed.dataset.medit));
    if (d) confirmBox('Hapus catatan mutasi ini?', { ok: 'Hapus', danger: true }).then(ok => ok && commit('hapusMutasi', { ID: d.dataset.mdel }));
  };
}
function formMutasi(mt) {
  const isNew = !mt; const r = rombel();
  mt = mt || { Jenis: 'Keluar', Tanggal: todayISO(), Kelas: rombelLabel(r).replace('Kelas ', ''), Tahun_Pelajaran: S.ctx.tahun };
  const sOpts = [['', '— Siswa baru (isi nama manual) —']].concat(siswaSemua().map(s => [s.ID_Siswa, s.Nama_Siswa]));
  const m = openModal({ title: isNew ? 'Catat Mutasi Siswa' : 'Ubah Mutasi', size: 'lg', body: `<form class="form-grid c2" id="fMut" novalidate>
    ${fieldHTML({ name: 'Jenis', label: 'Jenis', value: mt.Jenis, opts: [['Keluar', 'Keluar (pindah ke sekolah lain)'], ['Masuk', 'Masuk (dari sekolah lain)']] })}
    ${fieldHTML({ name: 'ID_Siswa', label: 'Siswa', value: mt.ID_Siswa || '', opts: sOpts })}
    ${fieldHTML({ name: 'Nama_Siswa', label: 'Nama siswa', value: mt.Nama_Siswa || '', hint: 'Terisi otomatis bila siswa dipilih.' })}
    ${fieldHTML({ name: 'Tanggal', label: 'Tanggal', type: 'date', value: mt.Tanggal, req: true })}
    ${fieldHTML({ name: 'Kelas', label: 'Kelas yang ditinggalkan / di kelas', value: mt.Kelas, req: true })}
    ${fieldHTML({ name: 'Tahun_Pelajaran', label: 'Tahun pelajaran', value: mt.Tahun_Pelajaran })}
    ${fieldHTML({ name: 'Nama_Sekolah', label: 'Nama sekolah tujuan / asal', value: mt.Nama_Sekolah || '' })}
    ${fieldHTML({ name: 'Nomor_Induk', label: 'Nomor induk', value: mt.Nomor_Induk || '' })}
    ${fieldHTML({ name: 'Sebab', label: 'Sebab keluar / keterangan', value: mt.Sebab || '', type: 'textarea', cls: 'span2', rows: 2 })}
    <label class="chk span2"><input type="checkbox" name="UbahStatus" ${isNew ? 'checked' : ''}> Ubah status siswa menjadi <b>Pindah</b> (untuk mutasi keluar)</label></form>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="mSave">${ic('save', 'sm')} Simpan</button>` });
  const sel = $('[name=ID_Siswa]', m.el); sel.onchange = () => { const s = siswaById(sel.value); if (s) { $('[name=Nama_Siswa]', m.el).value = s.Nama_Siswa; $('[name=Nomor_Induk]', m.el).value = s.NIS || ''; } };
  $('#mSave', m.el).onclick = () => {
    const f = readForm($('#fMut', m.el)); if (!f) return;
    if (!f.Nama_Siswa) return toast('Nama siswa wajib diisi.', 'warn');
    commit('mutasi', Object.assign({}, f, { ID: mt.ID || uid(), ID_Rombel: S.ctx.rombelId })); m.close(); toast('Mutasi disimpan.');
  };
}


/* ===================== 11. INPUT NILAI INTRAKURIKULER ===================== */
const NF = ['TP1', 'TP2', 'TP3', 'TP4', 'TP5', 'TP6', 'TP7', 'TP8', 'PTS', 'SUM'];
function mapelNilaiList() { return isKepsek() ? mapelR() : mapelR().filter(m => canEditMapel(m.Kode)); }
function isLocked(kode) { return Object.values(S.rd?.nilai?.[kode] || {}).some(n => n.Status_Kunci === 'Terkunci'); }
function nilaiKey(kode) { return ['nilai', S.ctx.rombelId, S.ctx.semester, kode].join('|'); }

RENDER.nilai = el => {
  const list = mapelNilaiList();
  let kode = ui('nilai', 'mapel', list[0]?.Kode);
  if (!list.some(m => m.Kode === kode)) { kode = list[0]?.Kode; setUi('nilai', 'mapel', kode); }
  if (!kode) { el.innerHTML = `<div class="card">${emptyState('book', 'Tidak ada mapel', 'Anda belum ditugaskan pada mapel aktif di rombel ini. Hubungi operator untuk penugasan.')}</div>`; return; }
  const m = mapelBy(kode), tab = ui('nilai', 'tab', 'nilai');
  const groups = {}; list.forEach(x => { (groups[x.Kelompok] = groups[x.Kelompok] || []).push(x); });
  el.innerHTML = `<div class="card">
    <div class="card-b"><div class="row wrap top" style="align-items:flex-end">
      <div class="field" style="min-width:240px;flex:1 1 260px;max-width:420px"><label class="label" for="nMapel">Mata Pelajaran</label>
        <select class="select" id="nMapel">${Object.entries(groups).map(([g, ms]) => `<optgroup label="${esc(g)}">${ms.map(x => opt(x.Kode, x.Nama_Rapor, kode)).join('')}</optgroup>`).join('')}</select></div>
      <div class="field hide-sm"><span class="label">Rombongan Belajar</span><div class="input" style="background:var(--surface-3);white-space:nowrap">${esc(rombelLabel(rombel()))}</div></div>
      <div class="field hide-sm"><span class="label">Semester</span><div class="input" style="background:var(--surface-3);white-space:nowrap">Semester ${SEM_LABEL[S.ctx.semester]}</div></div>
      <div class="row wrap gap-sm" style="min-height:44px"><span class="badge teal">Fase ${esc(fase())}</span><span class="badge blue">KKTP ${kktpMapel(kode)}</span>${m.Kelompok === 'Agama' ? `<span class="badge">${ic('users', 'sm')} Khusus agama ${esc(AGAMA[m.Kode_Agama])}</span>` : ''}${isLocked(kode) ? `<span class="badge amber">${ic('lock', 'sm')} Terkunci</span>` : ''}</div>
      <span class="badge green" data-sync-status style="margin-left:auto"></span>
    </div></div>
    <div class="tabs" role="tablist">${[['nilai', 'Nilai'], ['tp', 'Bank TP & Frasa']].map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-ntab="${k}" role="tab" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
  </div><div id="nBody" class="mt-4"></div>`;
  $('#nMapel', el).onchange = e => { setUi('nilai', 'mapel', e.target.value); setUi('nilai', 'sel', null); RENDER.nilai(el); };
  $$('[data-ntab]', el).forEach(b => b.onclick = () => { setUi('nilai', 'tab', b.dataset.ntab); RENDER.nilai(el); });
  renderSync();
  if (tab === 'nilai') renderGridNilai($('#nBody', el), kode); else renderBankTP($('#nBody', el), kode);
};

function renderGridNilai(body, kode) {
  const m = mapelBy(kode), list = siswaUntukMapel(kode), tp = tpCfg(kode), kk = kktpMapel(kode);
  const ro = !canEditMapel(kode) || (isLocked(kode) && !isAdmin());
  let sel = ui('nilai', 'sel', list[0]?.ID_Siswa);
  if (!list.some(s => s.ID_Siswa === sel)) sel = list[0]?.ID_Siswa;
  if (!list.length) { body.innerHTML = `<div class="card">${emptyState('users', 'Tidak ada siswa untuk mapel ini', m.Kelompok === 'Agama' ? `Belum ada siswa berkode agama ${m.Kode_Agama} (${esc(AGAMA[m.Kode_Agama])}) di rombel ini.` : m.Kelompok === 'Seni Pilihan' ? 'Belum ada siswa yang memilih seni ini. Atur di Data Siswa → Seni Pilihan.' : 'Tambahkan siswa di menu Data Siswa.')}</div>`; return; }
  const th = NF.map((f, i) => {
    if (i < 8) { const t = tp[i] || {}; const nts = RC.masukNTS(tp, i); return `<th class="th-tp ${t.Teks_TP ? '' : 'empty'}" title="${esc(t.Teks_TP ? 'TP ' + S.ctx.semester + '.' + (i + 1) + ': ' + t.Teks_TP : 'Teks TP ' + (i + 1) + ' belum diisi (tab Bank TP & Frasa)')}"><span class="${nts ? 'nts-dot' : ''}">TP${i + 1}</span></th>`; }
    return `<th rowspan="2" title="${f === 'PTS' ? 'Penilaian Tengah Semester (masuk NTS)' : 'Sumatif Akhir Semester'}">${f}</th>`;
  });
  const rows = list.map((s, ri) => {
    const n = nilaiRow(s.ID_Siswa, kode) || {};
    return `<tr data-sid="${s.ID_Siswa}" class="${s.ID_Siswa === sel ? 'sel' : ''}"><td class="sticky-1 muted">${esc(s.No_Presensi || ri + 1)}</td><td class="sticky-2"><div class="cell-name truncate" title="${esc(s.Nama_Siswa)}">${esc(s.Nama_Siswa)}</div></td>
      ${NF.map((f, ci) => { const v = n[f] ?? ''; const low = v !== '' && num(v) < kk; return `<td><input class="cell${low ? ' low' : ''}" inputmode="decimal" autocomplete="off" data-r="${ri}" data-c="${ci}" data-f="${f}" value="${esc(v)}" aria-label="${f} ${esc(s.Nama_Siswa)}" ${ro ? 'disabled' : ''}></td>`; }).join('')}
      ${calcCells(s, kode, kk)}</tr>`;
  }).join('');
  body.innerHTML = `<div class="grid g-side">
    <div class="card" style="overflow:hidden">
      <div class="legend"><span><span class="sw" style="background:var(--accent);border-radius:50%"></span>Titik teal = TP masuk NTS (bawaan TP1–TP4)</span><span><span class="sw" style="background:var(--danger-50);border:1px solid var(--danger)"></span>Nilai &lt; ${kk} (di bawah KKTP)</span>
        <span class="hide-sm" style="margin-left:auto">${ic('info', 'sm')} <kbd>Enter</kbd>/<kbd>↑</kbd><kbd>↓</kbd> pindah baris · tempel (Ctrl+V) langsung dari Excel</span></div>
      ${ro ? `<div class="notice ${isLocked(kode) ? 'warn' : 'info'}" style="margin:12px">${ic(isLocked(kode) ? 'lock' : 'eye')}<div>${isLocked(kode) ? 'Nilai mapel ini sudah dikunci. ' + (isWaliOf() ? 'Klik <b>Buka Kunci</b> untuk mengubah.' : 'Minta wali kelas/Admin membuka kunci.') : 'Mode baca saja.'}</div></div>` : ''}
      <div class="tbl-wrap" style="max-height:68vh"><table class="grid-tbl" id="gNilai">
        <thead><tr class="grp"><th rowspan="2" class="sticky-1">No</th><th rowspan="2" class="sticky-2">Nama Siswa</th><th colspan="8">FORMATIF</th>${th.slice(8).join('')}<th rowspan="2">NTS</th><th rowspan="2">Rapor</th><th rowspan="2">Pred.</th><th rowspan="2" style="text-align:left;padding-left:10px">Deskripsi Capaian (Max / Min)</th></tr>
        <tr>${th.slice(0, 8).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    </div>
    <div class="card preview-card" id="nPrev" style="align-self:start;position:sticky;top:76px"></div>
  </div>
  <div class="sticky-foot"><div style="min-width:220px" id="nProg"></div>
    <div class="row wrap"><button class="btn btn-outline" id="nXls">${ic('xls', 'sm')} Unduh Excel</button>
    ${canEditMapel(kode) ? (isLocked(kode) ? (isWaliOf() ? `<button class="btn btn-outline" id="nUnlock">${ic('unlock', 'sm')} Buka Kunci</button>` : '') : `<button class="btn btn-primary" id="nLock">${ic('lock', 'sm')} Simpan &amp; Kunci Nilai</button>`) : ''}</div></div>`;
  const tbl = $('#gNilai', body);
  const prev = () => renderNilaiPreview($('#nPrev', body), siswaById(ui('nilai', 'sel', sel)) || list[0], kode);
  const prog = () => { const lengkap = list.filter(s => calcN(s, kode).Nilai_Rapor != null).length; $('#nProg', body).innerHTML = `<div class="row between small"><b>${lengkap}/${list.length} siswa lengkap</b><span class="muted">${pct(lengkap, list.length)}%</span></div><div class="prog green mt-1"><i style="width:${pct(lengkap, list.length)}%"></i></div>`; };
  prev(); prog();
  const selectRow = tr => { if (!tr) return; $$('tr.sel', tbl).forEach(x => x.classList.remove('sel')); tr.classList.add('sel'); setUi('nilai', 'sel', tr.dataset.sid); prev(); };
  const focusCell = (r, c) => { const x = $(`input[data-r="${r}"][data-c="${c}"]`, tbl); if (x) { x.focus(); x.select(); } };
  const setVal = (inp, raw, pending) => {
    const s = siswaById(inp.closest('tr').dataset.sid), f = inp.dataset.f;
    let v = String(raw).trim().replace(',', '.');
    if (v !== '' && (isNaN(Number(v)) || Number(v) < 0 || Number(v) > 100)) { inp.classList.add('bad'); inp.title = 'Nilai harus angka 0–100'; return false; }
    inp.classList.remove('bad'); inp.title = '';
    if (v !== '') v = String(Math.round(Number(v) * 100) / 100);
    if (String(nilaiRow(s.ID_Siswa, kode)?.[f] ?? '') === v) return false;
    inp.classList.toggle('low', v !== '' && Number(v) < kk);
    pending.push({ ID_Siswa: s.ID_Siswa, [f]: v });
    return true;
  };
  const flushRows = rows => {
    if (!rows.length) return;
    const merged = new Map(); rows.forEach(r => merged.set(r.ID_Siswa, Object.assign(merged.get(r.ID_Siswa) || {}, r)));
    commit('nilai', { rombelId: S.ctx.rombelId, semester: S.ctx.semester, mapel: kode, rows: [...merged.values()] }, nilaiKey(kode), { render: false });
    merged.forEach((_, id) => { const tr = $(`tr[data-sid="${id}"]`, tbl); if (tr) patchCalc(tr, siswaById(id), kode, kk); });
    prev(); prog(); updateBell();
  };
  tbl.addEventListener('input', e => { const inp = e.target.closest('.cell'); if (!inp) return; const p = []; setVal(inp, inp.value, p); flushRows(p); });
  tbl.addEventListener('focusin', e => { const inp = e.target.closest('.cell'); if (inp) { const tr = inp.closest('tr'); if (!tr.classList.contains('sel')) selectRow(tr); } });
  tbl.addEventListener('click', e => { const tr = e.target.closest('tbody tr'); if (tr && !e.target.closest('.cell')) selectRow(tr); });
  tbl.addEventListener('keydown', e => {
    const inp = e.target.closest('.cell'); if (!inp) return;
    const r = +inp.dataset.r, c = +inp.dataset.c;
    if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); focusCell(r + 1, c); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(r - 1, c); }
    else if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) { e.preventDefault(); focusCell(r, c + 1); }
    else if (e.key === 'ArrowLeft' && inp.selectionStart === 0 && inp.selectionEnd === 0) { e.preventDefault(); focusCell(r, c - 1); }
  });
  tbl.addEventListener('paste', e => {
    const inp = e.target.closest('.cell'); if (!inp || ro) return;
    const text = (e.clipboardData || window.clipboardData).getData('text');
    if (!/[\t\n]/.test(text)) return;
    e.preventDefault();
    const r0 = +inp.dataset.r, c0 = +inp.dataset.c, p = []; let bad = 0;
    text.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach((line, dr) => line.split('\t').forEach((val, dc) => {
      const x = $(`input[data-r="${r0 + dr}"][data-c="${c0 + dc}"]`, tbl);
      if (x) { x.value = val.trim(); if (!setVal(x, val, p) && x.classList.contains('bad')) bad++; }
    }));
    flushRows(p);
    toast(`${p.length} sel ditempel${bad ? `, ${bad} sel tidak valid` : ''}.`, bad ? 'warn' : 'success');
  });
  $('#nXls', body).onclick = () => exportNilaiXlsx(kode);
  const lk = $('#nLock', body);
  if (lk) lk.onclick = async () => {
    const kosong = list.filter(s => calcN(s, kode).Nilai_Rapor == null).length;
    if (!(await confirmBox(`Kunci nilai <b>${esc(m.Nama_Rapor)}</b>?${kosong ? ` <br><span style="color:var(--warning-ink)">${kosong} siswa belum memiliki nilai rapor.</span>` : ''} Nilai yang dikunci tidak dapat diubah guru sampai wali kelas/Admin membuka kunci.`, { ok: 'Kunci Nilai' }))) return;
    commit('lockNilai', { rombelId: S.ctx.rombelId, semester: S.ctx.semester, mapel: kode, lock: true }); Q.flush(); toast('Nilai disimpan dan dikunci.');
  };
  const ul = $('#nUnlock', body);
  if (ul) ul.onclick = () => { commit('lockNilai', { rombelId: S.ctx.rombelId, semester: S.ctx.semester, mapel: kode, lock: false }); toast('Kunci dibuka.'); };
}
function calcCells(s, kode, kk) {
  const c = calcN(s, kode);
  return `<td class="calc" data-k="nts">${c.NTS ?? '–'}</td><td class="calc" data-k="rap" style="${c.Nilai_Rapor != null && c.Nilai_Rapor < kk ? 'color:var(--danger-ink)' : ''}">${c.Nilai_Rapor ?? '–'}</td><td class="calc" data-k="pred">${predBadge(c.Predikat)}</td>
    <td class="desc" data-k="desc"><div title="${esc(c.Deskripsi_Max)}">${esc(c.Deskripsi_Max)}</div>${c.Deskripsi_Min ? `<div title="${esc(c.Deskripsi_Min)}" style="margin-top:2px">${esc(c.Deskripsi_Min)}</div>` : ''}</td>`;
}
function patchCalc(tr, s, kode, kk) {
  const tmp = document.createElement('tbody'); tmp.innerHTML = `<tr>${calcCells(s, kode, kk)}</tr>`;
  const fresh = $$('td', tmp);
  ['nts', 'rap', 'pred', 'desc'].forEach((k, i) => { const old = $(`td[data-k="${k}"]`, tr); if (old) old.replaceWith(fresh[i]); });
}
function renderNilaiPreview(box, s, kode) {
  if (!box || !s) return;
  const c = calcN(s, kode), r = rombel();
  const tag = (i, v) => i ? `TP${i} · ${v} · ${RC.predikat(v, S.kktp)}` : '';
  box.innerHTML = `<div class="card-b stack">
    <div class="row between top"><div><div class="xs muted bold" style="letter-spacing:.05em">PRATINJAU CAPAIAN KOMPETENSI</div><h3 class="mt-1">${esc(s.Nama_Siswa)}</h3><div class="small muted">NIS: ${esc(s.NIS || '-')} · ${esc(rombelLabel(r))}</div></div>${c.Predikat ? `<span class="badge blue">Predikat ${c.Predikat}</span>` : ''}</div>
    ${c.TP_Maks ? `<div class="capaian"><h4><span>Capaian tertinggi · ${tag(c.TP_Maks, c.Nilai_Maks)}</span>${ic('tup', 'sm')}</h4><p class="small">${esc(c.Deskripsi_Max)}</p></div>` : `<div class="notice info">${ic('info')}<div>Belum ada nilai TP. Kolom deskripsi rapor akan berisi “-”.</div></div>`}
    ${c.Deskripsi_Min ? `<div class="capaian min"><h4><span>Capaian terendah · ${tag(c.TP_Min, c.Nilai_Min)}</span>${ic('tdown', 'sm')}</h4><p class="small">${esc(c.Deskripsi_Min)}</p></div>` : c.TP_Maks ? `<p class="xs muted">Nilai maksimal = minimal atau hanya satu TP → rapor cukup satu baris.</p>` : ''}
    <div class="panel row between"><span class="row gap-sm small bold">${ic('ccheck', 'sm')} Rapor TS (Tengah Semester)</span><span class="small bold" style="color:var(--primary-ink)">NTS ${c.NTS ?? '–'}${c.Kata_NTS ? ' · ' + esc(c.Kata_NTS) : ''}</span></div>
    <div class="panel row between"><span class="row gap-sm small bold">${ic('file', 'sm')} Nilai Rapor Akhir</span><span class="small bold" style="color:var(--primary-ink)">${c.Nilai_Rapor ?? '–'}</span></div>
  </div>`;
}

function renderBankTP(body, kode) {
  const m = mapelBy(kode), tp = tpCfg(kode).map(x => Object.assign({}, x)), fr = frasaMap(kode), ro = !canEditMapel(kode);
  const list = siswaUntukMapel(kode);
  let pv = ui('nilai', 'sel', list[0]?.ID_Siswa); if (!list.some(s => s.ID_Siswa === pv)) pv = list[0]?.ID_Siswa;
  body.innerHTML = `<div class="grid g-8-4">
    <div class="card"><div class="card-h"><h2>Bank Tujuan Pembelajaran — ${esc(m.Singkatan || m.Nama_Rapor)}</h2><span class="badge">Semester ${S.ctx.semester}</span></div>
      <div class="card-b"><p class="small muted mb-3">Tulis TP sebagai <b>lanjutan kalimat</b> setelah frasa predikat, mis. <i>“cara menanggapi bacaan secara lisan”</i>. Centang <b>Masuk NTS</b> untuk TP yang dihitung di Rapor Tengah Semester.</p>
      <div class="stack">${tp.map((t, i) => `<div class="row top" style="gap:10px"><span class="badge blue" style="margin-top:10px;min-width:44px;justify-content:center">${S.ctx.semester}.${i + 1}</span>
        <div class="grow"><textarea class="textarea" rows="2" data-tp="${i}" aria-label="Teks TP ${i + 1}" placeholder="TP ${i + 1} (kosongkan bila tidak dipakai)" ${ro ? 'disabled' : ''}>${esc(t.Teks_TP)}</textarea></div>
        <label class="chk" style="margin-top:6px;white-space:nowrap"><input type="checkbox" data-nts="${i}" ${RC.masukNTS(tp, i) ? 'checked' : ''} ${ro ? 'disabled' : ''}> Masuk NTS</label></div>`).join('')}</div></div></div>
    <div class="stack" style="gap:16px">
      <div class="card"><div class="card-h"><h2>Pilihan Frasa Deskripsi</h2></div><div class="card-b stack">
        ${['A', 'B', 'C', 'D'].map(p => { const it = fr[p] || {}; const p1 = it.Pilihan_1 || RC.FRASA_INTRA[p][0], p2 = it.Pilihan_2 || RC.FRASA_INTRA[p][1], ak = String(it.Pilihan_Aktif || '1');
          return `<div class="panel"><div class="row between mb-2">${predBadge(p)}<span class="xs muted">${p === 'A' ? S.kktp.Batas_A + '–100' : p === 'B' ? S.kktp.Batas_B + '–' + (S.kktp.Batas_A - 1) : p === 'C' ? S.kktp.Batas_C + '–' + (S.kktp.Batas_B - 1) : '0–' + (S.kktp.Batas_C - 1)}</span></div>
          ${[1, 2].map(k => `<label class="radio-row"><input type="radio" name="fr${p}" value="${k}" ${ak === String(k) ? 'checked' : ''} ${ro ? 'disabled' : ''}><input class="input" style="min-height:38px;padding:6px 10px;font-size:14px" data-fr="${p}" data-k="${k}" value="${esc(k === 1 ? p1 : p2)}" aria-label="Pilihan ${k} predikat ${p}" ${ro ? 'disabled' : ''}></label>`).join('')}</div>`; }).join('')}
      </div></div>
      <div class="card"><div class="card-h"><h2>Pratinjau Kalimat</h2></div><div class="card-b stack">
        <select class="select" id="tpSiswa" aria-label="Pilih siswa pratinjau">${list.map(s => opt(s.ID_Siswa, s.Nama_Siswa, pv)).join('')}</select><div id="tpPrev"></div></div></div>
    </div></div>`;
  const prevBox = $('#tpPrev', body);
  const prev = () => {
    const s = siswaById($('#tpSiswa', body)?.value); if (!s) { prevBox.innerHTML = '<p class="small muted">Belum ada siswa.</p>'; return; }
    const c = calcN(s, kode);
    prevBox.innerHTML = c.TP_Maks ? `<div class="para small">${esc(c.Deskripsi_Max)}${c.Deskripsi_Min ? '<br><br>' + esc(c.Deskripsi_Min) : ''}</div>` : `<p class="small muted">Siswa ini belum memiliki nilai TP.</p>`;
  };
  prev();
  $('#tpSiswa', body) && ($('#tpSiswa', body).onchange = e => { setUi('nilai', 'sel', e.target.value); prev(); });
  if (ro) return;
  const saveTP = () => {
    const tps = tp.map((_, i) => ({ No_TP: i + 1, Teks_TP: $(`[data-tp="${i}"]`, body).value.trim(), Masuk_NTS: $(`[data-nts="${i}"]`, body).checked ? 'Ya' : 'Tidak' }));
    commit('bankTP', { rombelId: S.ctx.rombelId, semester: S.ctx.semester, mapel: kode, tps }, ['tp', S.ctx.rombelId, S.ctx.semester, kode].join('|'), { render: false });
    prev();
  };
  const saveFr = () => {
    const items = ['A', 'B', 'C', 'D'].map(p => ({ Predikat: p, Pilihan_1: $(`[data-fr="${p}"][data-k="1"]`, body).value.trim(), Pilihan_2: $(`[data-fr="${p}"][data-k="2"]`, body).value.trim(), Pilihan_Aktif: ($(`input[name="fr${p}"]:checked`, body) || {}).value || '1' }));
    commit('frasa', { rombelId: S.ctx.rombelId, mapel: kode, items }, ['frasa', S.ctx.rombelId, kode].join('|'), { render: false });
    prev();
  };
  body.addEventListener('input', debounce(e => { if (e.target.matches('[data-tp]')) saveTP(); if (e.target.matches('[data-fr]')) saveFr(); }, 350));
  body.addEventListener('change', e => { if (e.target.matches('[data-nts]')) saveTP(); if (e.target.matches('input[type=radio]')) saveFr(); });
}
async function exportNilaiXlsx(kode) {
  const m = mapelBy(kode), list = siswaUntukMapel(kode);
  const aoa = [[`Nilai ${m.Nama_Rapor} — ${rombelLabel(rombel())} — Semester ${SEM_LABEL[S.ctx.semester]} — TP ${S.ctx.tahun}`], [],
    ['No', 'NIS', 'Nama Siswa', ...NF, 'NTS', 'Nilai Rapor', 'Predikat', 'Deskripsi Max', 'Deskripsi Min']];
  list.forEach((s, i) => { const n = nilaiRow(s.ID_Siswa, kode) || {}, c = calcN(s, kode); aoa.push([num(s.No_Presensi) || i + 1, s.NIS, s.Nama_Siswa, ...NF.map(f => num(n[f]) ?? ''), c.NTS ?? '', c.Nilai_Rapor ?? '', c.Predikat, c.Deskripsi_Max, c.Deskripsi_Min]); });
  aoa.push([], ['TP', 'Teks'], ...tpCfg(kode).map((t, i) => [`${S.ctx.semester}.${i + 1}`, t.Teks_TP]));
  await exportXlsx(`Nilai ${m.Singkatan || kode} ${rombelLabel(rombel())} Smt${S.ctx.semester}.xlsx`, [{ name: 'Nilai', aoa }]);
}

/* ===================== 12. KOKURIKULER ===================== */
function dimensiList() { const out = []; S.dpl.slice().sort((a, b) => (num(a.Urutan) || 99) - (num(b.Urutan) || 99)).forEach(d => { if (!out.includes(d.Dimensi)) out.push(d.Dimensi); }); return out; }
function subdimList(dim) { const f = fase(); const all = S.dpl.filter(d => d.Dimensi === dim); const pref = all.filter(d => d.Fase === f); const src = pref.length ? pref : all.filter(d => d.Fase === 'A').length ? all.filter(d => d.Fase === 'A') : all; return [...new Set(src.map(d => d.Subdimensi))]; }

RENDER.koku = el => {
  const tab = ui('koku', 'tab', 'nilai'), w = isWaliOf();
  el.innerHTML = `<div class="card"><div class="row between" style="padding-right:16px;flex-wrap:wrap"><div class="tabs grow" role="tablist">
    ${[['tema', 'Tema'], ['nilai', 'Penilaian']].map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-ktab="${k}" role="tab" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
    <span class="badge green" data-sync-status></span></div><div id="kBody"></div></div>`;
  $$('[data-ktab]', el).forEach(b => b.onclick = () => { setUi('koku', 'tab', b.dataset.ktab); RENDER.koku(el); });
  renderSync();
  const body = $('#kBody', el);
  if (tab === 'tema') renderTema(body, w); else renderKokuNilai(body, w);
};
function renderTema(body, w) {
  const ts = temaList();
  body.innerHTML = `<div class="card-b"><div class="row between wrap mb-4"><p class="small muted">Hingga 3 tema per semester. Tiap tema memuat sampai 8 pasangan Dimensi → Subdimensi.</p>
    ${w && ts.length < 3 ? `<button class="btn btn-primary btn-sm" id="tAdd">${ic('plus', 'sm')} Tambah Tema</button>` : ''}</div>
    <div class="grid g3">${ts.map(t => { const pas = temaPasangan(t).filter(p => p.Subdimensi); return `<div class="panel stack"><div class="row between top"><span class="badge blue">Tema ${esc(t.Slot)}</span>${w ? `<div class="row gap-sm"><button class="btn btn-icon" data-tedit="${t.ID_Tema}" aria-label="Ubah tema">${ic('edit')}</button><button class="btn btn-icon danger" data-tdel="${t.ID_Tema}" aria-label="Hapus tema">${ic('trash')}</button></div>` : ''}</div>
      <h3>${esc(t.Judul_Tema)}</h3><p class="small muted">${esc(t.Deskripsi || '')}</p>
      <ul class="small" style="margin:0;padding-left:18px">${pas.map(p => `<li><span class="muted">${esc(p.Dimensi)} ›</span> <b>${esc(p.Subdimensi)}</b></li>`).join('') || '<li class="muted">Belum ada subdimensi.</li>'}</ul>
      <button class="btn btn-soft btn-sm" data-tnilai="${t.ID_Tema}">${ic('pen', 'sm')} Nilai tema ini</button></div>`; }).join('') || `<div style="grid-column:1/-1">${emptyState('sparkles', 'Belum ada tema', w ? 'Klik <b>Tambah Tema</b> untuk membuat tema kokurikuler semester ini.' : 'Wali kelas belum membuat tema.')}</div>`}</div></div>`;
  const a = $('#tAdd', body); if (a) a.onclick = () => formTema();
  body.onclick = e => {
    const ed = e.target.closest('[data-tedit]'), d = e.target.closest('[data-tdel]'), n = e.target.closest('[data-tnilai]');
    if (ed) formTema(temaList().find(t => t.ID_Tema === ed.dataset.tedit));
    if (d) confirmBox('Hapus tema ini beserta seluruh skornya?', { ok: 'Hapus', danger: true }).then(ok => ok && commit('hapusTema', { ID_Tema: d.dataset.tdel }));
    if (n) { setUi('koku', 'tema', n.dataset.tnilai); setUi('koku', 'tab', 'nilai'); RENDER.koku($('#page-koku')); }
  };
}
function formTema(t) {
  const isNew = !t, slot = isNew ? ([1, 2, 3].find(x => !temaList().some(y => +y.Slot === x)) || temaList().length + 1) : t.Slot;
  const pas = temaPasangan(t), dims = dimensiList();
  const pairRow = (p, i) => `<div class="row wrap" style="gap:8px"><span class="badge" style="min-width:28px;justify-content:center">${i + 1}</span>
    <select class="select grow" style="min-width:200px" data-dim="${i}" aria-label="Dimensi ${i + 1}">${opt('', '— Dimensi —', p.Dimensi)}${dims.map(d => opt(d, d, p.Dimensi)).join('')}</select>
    <select class="select grow" style="min-width:200px" data-sub="${i}" aria-label="Subdimensi ${i + 1}">${opt('', '— Subdimensi —', p.Subdimensi)}${subdimList(p.Dimensi).map(s => opt(s, s, p.Subdimensi)).join('')}</select></div>`;
  const m = openModal({ title: isNew ? 'Tambah Tema Kokurikuler' : 'Ubah Tema', size: 'lg', body: `<div class="form-grid">
    ${fieldHTML({ name: 'Judul_Tema', label: 'Judul tema', value: t?.Judul_Tema || '', req: true, attrs: 'maxlength="200" placeholder="mis. Bangun Pagi, Beribadah dan Berolahraga yang Menyenangkan"' })}
    ${fieldHTML({ name: 'Deskripsi', label: 'Deskripsi kegiatan', value: t?.Deskripsi || '', type: 'textarea', rows: 2 })}
    <div class="form-sec">Pasangan Dimensi → Subdimensi (maks. 8)</div><div class="stack" style="gap:8px">${pas.map(pairRow).join('')}</div></div>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="tSave">${ic('save', 'sm')} Simpan Tema</button>` });
  m.el.addEventListener('change', e => { const d = e.target.closest('[data-dim]'); if (d) { const sub = $(`[data-sub="${d.dataset.dim}"]`, m.el); sub.innerHTML = opt('', '— Subdimensi —', '') + subdimList(d.value).map(s => opt(s, s, '')).join(''); } });
  $('#tSave', m.el).onclick = () => {
    const f = readForm(m.el); if (!f) return;
    const p = { ID_Tema: t?.ID_Tema || uid(), ID_Rombel: S.ctx.rombelId, Semester: S.ctx.semester, Slot: slot, Judul_Tema: f.Judul_Tema, Deskripsi: f.Deskripsi };
    let n = 0;
    for (let i = 0; i < 8; i++) { const d = $(`[data-dim="${i}"]`, m.el).value, s = $(`[data-sub="${i}"]`, m.el).value; p['Dimensi_' + (i + 1)] = s ? d : ''; p['Subdimensi_' + (i + 1)] = s; if (s) n++; }
    if (!n) return toast('Pilih minimal satu subdimensi.', 'warn');
    commit('tema', p); m.close(); setUi('koku', 'tema', p.ID_Tema); toast('Tema disimpan.');
  };
}
function renderKokuNilai(body, w) {
  const ts = temaList();
  let tid = ui('koku', 'tema', ts[0]?.ID_Tema); if (!ts.some(t => t.ID_Tema === tid)) tid = ts[0]?.ID_Tema;
  const kk = S.kktp, b = k => num(kk[k]);
  const bands = `<div class="bands mt-4"><div class="band bb"><span>0–${b('Batas_Berkembang') - 1}</span><span>BB · Belum Berkembang</span></div><div class="band b"><span>${b('Batas_Berkembang')}–${b('Batas_Cakap') - 1}</span><span>B · Berkembang</span></div><div class="band c"><span>${b('Batas_Cakap')}–${b('Batas_M') - 1}</span><span>C · Cakap</span></div><div class="band m"><span>${b('Batas_M')}–100</span><span>M · Mahir</span></div></div>`;
  const chips = `<div class="chips">${ts.map(t => `<button class="chip ${t.ID_Tema === tid ? 'on' : ''}" data-tchip="${t.ID_Tema}">${t.ID_Tema === tid ? '<span class="led" style="width:8px;height:8px;border-radius:50%;background:var(--accent)"></span>' : ''}Tema ${esc(t.Slot)}: ${esc(t.Judul_Tema.length > 48 ? t.Judul_Tema.slice(0, 46) + '…' : t.Judul_Tema)}</button>`).join('')}${w && ts.length < 3 ? `<button class="chip dashed" id="kAddT">${ic('plus', 'sm')} Tambah Tema</button>` : ''}</div>`;
  if (!tid) { body.innerHTML = `<div class="card-b">${chips}${emptyState('sparkles', 'Belum ada tema', w ? 'Buat tema terlebih dahulu, lalu beri skor 0–100 tiap subdimensi.' : 'Wali kelas belum membuat tema.')}</div>`; const a = $('#kAddT', body); if (a) a.onclick = () => formTema(); return; }
  const t = ts.find(x => x.ID_Tema === tid), pas = temaPasangan(t).map((p, i) => Object.assign({ i }, p)).filter(p => p.Subdimensi), list = siswaAktif();
  let sel = ui('koku', 'sel', list[0]?.ID_Siswa); if (!list.some(s => s.ID_Siswa === sel)) sel = list[0]?.ID_Siswa;
  const ro = !w, fr = frasaMap('KOKU');
  body.innerHTML = `<div class="card-b">${chips}${bands}
  <div class="grid g-side mt-4"><div class="card" style="box-shadow:none;border:1px solid var(--border);overflow:hidden"><div class="tbl-wrap" style="max-height:66vh"><table class="tbl" id="gKoku"><thead><tr><th class="c">No</th><th>Nama Siswa</th>
    ${pas.map(p => `<th style="white-space:normal;min-width:150px"><div style="color:var(--text);font-weight:600">${esc(p.Dimensi)} › ${esc(p.Subdimensi)}</div>${ro ? '' : `<input class="input mt-1" style="min-height:30px;padding:2px 8px;font-size:12.5px;max-width:110px" inputmode="numeric" placeholder="Isi semua…" data-all="${p.i}" aria-label="Isi semua ${esc(p.Subdimensi)}">`}</th>`).join('')}</tr></thead>
    <tbody>${list.map((s, ri) => { const k = calcK(s, t), sc = S.rd.koku?.[tid]?.[s.ID_Siswa] || {}; return `<tr data-sid="${s.ID_Siswa}" class="${s.ID_Siswa === sel ? 'sel' : ''}"><td class="c muted">${esc(s.No_Presensi || ri + 1)}</td><td class="cell-name">${esc(s.Nama_Siswa)}</td>
      ${pas.map(p => `<td><div class="row gap-sm" style="flex-wrap:nowrap"><input class="score" inputmode="numeric" data-r="${ri}" data-i="${p.i}" value="${esc(sc['Skor_' + (p.i + 1)] ?? '')}" aria-label="Skor ${esc(p.Subdimensi)} ${esc(s.Nama_Siswa)}" ${ro ? 'disabled' : ''}><span data-cap="${p.i}">${kapBadge(k.Capaian[p.i])}</span></div></td>`).join('')}</tr>`; }).join('')}</tbody></table></div></div>
    <div class="panel stack" style="align-self:start"><div class="row between"><h3>Pratinjau Paragraf Rapor</h3>${ic('file')}</div><div class="small muted" id="kSelName"></div><div class="para" id="kPara"></div>
      <div class="small bold mt-2">Pilihan Frasa per Tingkat</div>
      ${['M', 'C', 'B', 'BB'].map(c => { const it = fr[c] || {}; const ak = String(it.Pilihan_Aktif || '1'); return `<div class="card" style="box-shadow:none;border:1px solid var(--border)"><div class="card-b" style="padding:12px">${kapBadge(c)} <span class="small bold">${RC.NAMA_CAPAIAN[c]}</span>
        ${[1, 2].map(k => `<label class="radio-row small"><input type="radio" name="kf${c}" value="${k}" ${ak === String(k) ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>Pilihan ${k}: “${esc((k === 1 ? it.Pilihan_1 : it.Pilihan_2) || RC.FRASA_KOKU[c][k - 1])}”</span></label>`).join('')}</div></div>`; }).join('')}
    </div></div></div>`;
  const tbl = $('#gKoku', body);
  const prev = () => {
    const s = siswaById(ui('koku', 'sel', sel)) || list[0]; if (!s) return;
    const k = calcK(s, t);
    $('#kSelName', body).innerHTML = `Siswa terpilih: <b style="color:var(--primary-ink)">${esc(s.Nama_Siswa)}</b>`;
    let html = esc(k.Paragraf);
    ['Mahir', 'Cakap', 'Berkembang'].forEach(w_ => { html = html.replace(new RegExp('\\b' + w_ + '\\b'), `<mark>${w_}</mark>`); });
    $('#kPara', body).innerHTML = k.Paragraf === '-' ? '<span class="muted">Belum ada skor untuk siswa ini.</span>' : html;
  };
  prev();
  const a = $('#kAddT', body); if (a) a.onclick = () => formTema();
  $$('[data-tchip]', body).forEach(c => c.onclick = () => { setUi('koku', 'tema', c.dataset.tchip); RENDER.koku($('#page-koku')); });
  tbl.addEventListener('click', e => { const tr = e.target.closest('tbody tr'); if (tr) { $$('tr.sel', tbl).forEach(x => x.classList.remove('sel')); tr.classList.add('sel'); setUi('koku', 'sel', tr.dataset.sid); prev(); } });
  if (ro) return;
  const apply = rows => {
    if (!rows.length) return;
    commit('koku', { temaId: tid, rows }, 'koku|' + tid, { render: false });
    rows.forEach(r => { const tr = $(`tr[data-sid="${r.ID_Siswa}"]`, tbl), k = calcK(siswaById(r.ID_Siswa), t); pas.forEach(p => { const c = $(`[data-cap="${p.i}"]`, tr); if (c) c.innerHTML = kapBadge(k.Capaian[p.i]); }); });
    prev();
  };
  const valid = v => v === '' || (!isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100);
  tbl.addEventListener('input', e => {
    const inp = e.target.closest('.score'); if (!inp) return;
    const v = inp.value.trim().replace(',', '.');
    if (!valid(v)) { inp.classList.add('invalid'); return; } inp.classList.remove('invalid');
    apply([{ ID_Siswa: inp.closest('tr').dataset.sid, ['Skor_' + (+inp.dataset.i + 1)]: v === '' ? '' : String(Math.round(Number(v))) }]);
  });
  tbl.addEventListener('keydown', e => {
    const inp = e.target.closest('.score'); if (inp && (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); const nx = $(`.score[data-r="${+inp.dataset.r + (e.key === 'ArrowUp' ? -1 : 1)}"][data-i="${inp.dataset.i}"]`, tbl); if (nx) { nx.focus(); nx.select(); } }
    const all = e.target.closest('[data-all]'); if (all && e.key === 'Enter') { e.preventDefault(); all.blur(); }
  });
  tbl.addEventListener('change', e => {
    const all = e.target.closest('[data-all]'); if (!all) return;
    const v = all.value.trim(); if (v === '') return;
    if (!valid(v)) return toast('Skor harus 0–100.', 'warn');
    const i = +all.dataset.i, rows = list.map(s => ({ ID_Siswa: s.ID_Siswa, ['Skor_' + (i + 1)]: String(Math.round(Number(v))) }));
    $$(`.score[data-i="${i}"]`, tbl).forEach(x => { x.value = String(Math.round(Number(v))); });
    apply(rows); all.value = ''; toast(`Skor ${v} diisi untuk ${rows.length} siswa.`);
  });
  body.addEventListener('change', e => {
    if (!e.target.matches('input[type=radio][name^="kf"]')) return;
    const items = ['M', 'C', 'B', 'BB'].map(c => { const it = fr[c] || {}; return { Predikat: c, Pilihan_1: it.Pilihan_1 || RC.FRASA_KOKU[c][0], Pilihan_2: it.Pilihan_2 || RC.FRASA_KOKU[c][1], Pilihan_Aktif: ($(`input[name="kf${c}"]:checked`, body) || {}).value || '1' }; });
    commit('frasa', { rombelId: S.ctx.rombelId, mapel: 'KOKU', items }, 'frasa|' + S.ctx.rombelId + '|KOKU', { render: false }); prev();
  });
}


/* ===================== 13. REKAP SEMESTER ===================== */
function rekapKey() { return ['rekap', S.ctx.rombelId, S.ctx.semester].join('|'); }
function saveRekap(rows, render = false) { commit('rekap', { rombelId: S.ctx.rombelId, semester: S.ctx.semester, rows }, rekapKey(), { render }); }
function ekskulWajib() { return (S.ekskul.find(e => e.Jenis === 'Wajib' && e.Status !== 'Nonaktif') || { Nama: 'Pramuka' }).Nama; }
function kenaikanEfektif(s) {
  const r = rekapOf(s.ID_Siswa).Kenaikan, vi = rombel()?.Kelas === 'VI';
  if (r) return r;
  return vi ? 'Lulus' : 'Naik';
}
function frasaKenaikan(s) {
  const k = kenaikanEfektif(s), r = rombel(), kls = RC.ejaanKelas(r?.Kelas), nx = RC.ejaanKelas(RC.kelasBerikut(r?.Kelas));
  const map = { Naik: S.setting.Frasa_Naik || 'Naik ke kelas {kelas_berikut}', Tinggal: S.setting.Frasa_Tinggal || 'Tinggal di kelas {kelas}', Lulus: S.setting.Frasa_Lulus || 'Lulus dari Sekolah Dasar', 'Tidak Lulus': S.setting.Frasa_Tidak_Lulus || 'Belum lulus dari Sekolah Dasar' };
  return (map[k] || '').replace('{kelas_berikut}', nx).replace('{kelas}', kls);
}
RENDER.rekap = el => {
  const sem2 = S.ctx.semester === '2';
  let tab = ui('rekap', 'tab', 'hadir'); if (tab === 'naik' && !sem2) tab = 'hadir';
  const w = isWaliOf();
  el.innerHTML = `<div class="card"><div class="row between" style="padding-right:16px;flex-wrap:wrap"><div class="tabs grow" role="tablist">
    ${[['hadir', 'Kehadiran'], ['ekskul', 'Ekstrakurikuler'], ['catatan', 'Catatan Wali Kelas'], ['naik', 'Kenaikan']].map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-rtab="${k}" role="tab" aria-selected="${tab === k}" ${k === 'naik' && !sem2 ? 'disabled title="Hanya di Semester 2"' : ''}>${k === 'naik' && !sem2 ? ic('lock', 'sm') : ''}${l}${k === 'naik' && !sem2 ? ' <span class="badge">Hanya di Semester 2</span>' : ''}</button>`).join('')}
    </div><span class="badge green" data-sync-status></span></div><div id="rBody"></div></div>`;
  $$('[data-rtab]', el).forEach(b => b.onclick = () => { if (b.disabled) return; setUi('rekap', 'tab', b.dataset.rtab); RENDER.rekap(el); });
  renderSync();
  const body = $('#rBody', el), list = siswaAktif();
  if (!list.length) { body.innerHTML = emptyState('users', 'Belum ada siswa', 'Tambahkan siswa di menu Data Siswa.'); return; }
  ({ hadir: rekapHadir, ekskul: rekapEkskul, catatan: rekapCatatan, naik: rekapNaik })[tab](body, list, w);
};
function rekapHadir(body, list, w) {
  const tot = () => { const r = rekapStats(); return r; };
  const cards = () => { const r = tot(); return [['Sakit', r.S, 'plusc', 'var(--primary)'], ['Izin', r.I, 'ccheck', 'var(--accent-ink)'], ['Tanpa Keterangan', r.A, 'x', 'var(--text)']].map(([l, v, i, c]) => `<div class="panel row between" style="background:var(--surface)"><div><div class="small bold">${l}</div><div style="font-family:var(--font-h);font-size:28px;font-weight:700" class="tnum">${v} <span class="small muted" style="font-family:var(--font);font-weight:400">hari</span></div></div><span style="width:56px;height:56px;border-radius:50%;border:3px solid ${c};display:grid;place-items:center;color:${c}">${ic(i)}</span></div>`).join(''); };
  const step = (s, f) => { const v = rekapOf(s.ID_Siswa)[f] ?? ''; return `<div class="row gap-sm" style="flex-wrap:nowrap;justify-content:center"><div class="stepper"><button type="button" data-step="-1" data-f="${f}" aria-label="Kurangi ${f}" ${w ? '' : 'disabled'}>−</button><input inputmode="numeric" data-f="${f}" value="${esc(v)}" aria-label="${f} ${esc(s.Nama_Siswa)}" ${w ? '' : 'disabled'}><button type="button" data-step="1" data-f="${f}" aria-label="Tambah ${f}" ${w ? '' : 'disabled'}>+</button></div><span class="small muted">hari</span></div>`; };
  const total = s => { const r = rekapOf(s.ID_Siswa); return (num(r.Sakit) || 0) + (num(r.Izin) || 0) + (num(r.Tanpa_Keterangan) || 0); };
  body.innerHTML = `<div class="card-b"><div class="grid g3" id="hCards">${cards()}</div></div>
    <div class="tbl-wrap"><table class="tbl" id="tHadir"><thead><tr><th class="c">No</th><th>Nama Siswa</th><th class="c">Sakit</th><th class="c">Izin</th><th class="c">Tanpa Keterangan</th><th class="c">Total</th></tr></thead><tbody>
    ${list.map((s, i) => { const a = num(rekapOf(s.ID_Siswa).Tanpa_Keterangan) || 0; return `<tr data-sid="${s.ID_Siswa}" class="${a > 3 ? 'hl' : ''}"><td class="c muted">${esc(s.No_Presensi || i + 1)}</td><td><span class="cell-name">${esc(s.Nama_Siswa)}</span> ${a > 3 ? '<span class="badge amber" data-warn>Perlu Perhatian</span>' : ''}</td><td class="c">${step(s, 'Sakit')}</td><td class="c">${step(s, 'Izin')}</td><td class="c">${step(s, 'Tanpa_Keterangan')}</td><td class="c bold" data-total>${total(s)} hari</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="card-f" style="justify-content:space-between"><span class="small muted row gap-sm"><span style="width:12px;height:12px;border-radius:3px;background:var(--warning-50);border:1px solid var(--warning)"></span>Sorotan kuning: tanpa keterangan &gt; 3 hari.</span>${w ? `<button class="btn btn-primary" id="hSave">${ic('save', 'sm')} Simpan Perubahan</button>` : ''}</div>`;
  if (!w) return;
  const tbl = $('#tHadir', body);
  const upd = (tr, f, v) => {
    const id = tr.dataset.sid; v = String(v).trim();
    if (v !== '' && (isNaN(Number(v)) || Number(v) < 0 || Number(v) > 200)) return toast('Jumlah hari harus angka 0–200.', 'warn');
    saveRekap([{ ID_Siswa: id, [f]: v === '' ? '' : String(Math.round(Number(v))) }]);
    const s = siswaById(id), a = num(rekapOf(id).Tanpa_Keterangan) || 0;
    $('[data-total]', tr).textContent = total(s) + ' hari';
    tr.classList.toggle('hl', a > 3);
    const nm = $('td:nth-child(2)', tr); const bw = $('[data-warn]', nm);
    if (a > 3 && !bw) nm.insertAdjacentHTML('beforeend', ' <span class="badge amber" data-warn>Perlu Perhatian</span>'); if (a <= 3 && bw) bw.remove();
    $('#hCards', body).innerHTML = cards();
  };
  tbl.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b) return; const inp = $(`input[data-f="${b.dataset.f}"]`, b.parentElement); const v = Math.max(0, (num(inp.value) || 0) + Number(b.dataset.step)); inp.value = v; upd(b.closest('tr'), b.dataset.f, v); });
  tbl.addEventListener('input', debounce(e => { const inp = e.target.closest('input[data-f]'); if (inp) upd(inp.closest('tr'), inp.dataset.f, inp.value); }, 300));
  $('#hSave', body).onclick = () => { Q.flush(); toast('Perubahan kehadiran dikirim ke server.'); };
}
function ekskulSlots(r) { const out = []; for (let i = 2; i <= 11; i++) if (r['Ekskul_' + i]) out.push({ i, n: r['Ekskul_' + i], k: r['Ket_Ekskul_' + i] }); return out; }
function rekapEkskul(body, list, w) {
  const wajib = ekskulWajib();
  body.innerHTML = `<div class="card-b row between wrap"><p class="small muted">Slot 1 = ekstrakurikuler wajib (<b>${esc(wajib)}</b>). Slot 2–11 = pilihan. Keterangan bebas, mis. “Sudah Mahir” atau “Latihan Dasar”.</p>
    ${w ? `<div class="row wrap"><input class="input" id="eAllKet" placeholder="Keterangan ${esc(wajib)} untuk semua…" style="min-width:240px;max-width:320px" aria-label="Keterangan untuk semua"><button class="btn btn-outline btn-sm" id="eAllBtn">Terapkan ke semua</button></div>` : ''}</div>
    <div class="tbl-wrap"><table class="tbl" id="tEks"><thead><tr><th class="c">No</th><th>Nama Siswa</th><th>${esc(wajib)} (wajib) — keterangan</th><th>Ekskul Pilihan</th><th class="r">Aksi</th></tr></thead><tbody>
    ${list.map((s, i) => { const r = rekapOf(s.ID_Siswa); const pil = ekskulSlots(r); return `<tr data-sid="${s.ID_Siswa}"><td class="c muted">${esc(s.No_Presensi || i + 1)}</td><td class="cell-name">${esc(s.Nama_Siswa)}</td>
      <td style="min-width:240px"><input class="input" data-ket1 value="${esc(r.Ket_Ekskul_1 || '')}" placeholder="mis. Baik, aktif mengikuti latihan" aria-label="Keterangan ${esc(wajib)} ${esc(s.Nama_Siswa)}" ${w ? '' : 'disabled'}></td>
      <td><div class="chips">${pil.map(p => `<span class="badge teal" title="${esc(p.k || '')}">${esc(p.n)}${p.k ? ' · ' + esc(p.k.length > 18 ? p.k.slice(0, 16) + '…' : p.k) : ''}</span>`).join('') || '<span class="muted small">—</span>'}</div></td>
      <td class="r">${w ? `<button class="btn btn-xs btn-soft" data-eatur="${s.ID_Siswa}">${ic('edit', 'sm')} Atur</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  if (!w) return;
  const tbl = $('#tEks', body);
  tbl.addEventListener('input', debounce(e => { const x = e.target.closest('[data-ket1]'); if (x) saveRekap([{ ID_Siswa: x.closest('tr').dataset.sid, Ekskul_1: wajib, Ket_Ekskul_1: x.value.trim() }]); }, 400));
  tbl.addEventListener('click', e => { const b = e.target.closest('[data-eatur]'); if (b) aturEkskul(siswaById(b.dataset.eatur)); });
  $('#eAllBtn', body).onclick = () => { const v = $('#eAllKet', body).value.trim(); if (!v) return toast('Isi keterangan terlebih dahulu.', 'warn'); saveRekap(list.map(s => ({ ID_Siswa: s.ID_Siswa, Ekskul_1: wajib, Ket_Ekskul_1: v })), true); toast(`Keterangan diterapkan ke ${list.length} siswa.`); };
}
function aturEkskul(s) {
  const r = rekapOf(s.ID_Siswa), pil = S.ekskul.filter(e => e.Status !== 'Nonaktif' && e.Jenis !== 'Wajib');
  const rows = []; for (let i = 2; i <= 11; i++) rows.push(`<div class="row wrap" style="gap:8px"><span class="badge" style="min-width:34px;justify-content:center">${i}</span>
    <select class="select" style="flex:1 1 180px" data-en="${i}" aria-label="Ekskul slot ${i}">${opt('', '— Kosong —', r['Ekskul_' + i])}${pil.map(e => opt(e.Nama, e.Nama, r['Ekskul_' + i])).join('')}${r['Ekskul_' + i] && !pil.some(e => e.Nama === r['Ekskul_' + i]) ? opt(r['Ekskul_' + i], r['Ekskul_' + i], r['Ekskul_' + i]) : ''}</select>
    <input class="input" style="flex:2 1 220px" data-ek="${i}" value="${esc(r['Ket_Ekskul_' + i] || '')}" placeholder="Keterangan" aria-label="Keterangan slot ${i}"></div>`);
  const m = openModal({ title: 'Ekstrakurikuler Pilihan — ' + esc(s.Nama_Siswa), size: 'lg', body: `<div class="stack" style="gap:8px">${rows.join('')}</div>`, foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="eSave">${ic('save', 'sm')} Simpan</button>` });
  $('#eSave', m.el).onclick = () => { const row = { ID_Siswa: s.ID_Siswa }; for (let i = 2; i <= 11; i++) { const n = $(`[data-en="${i}"]`, m.el).value; row['Ekskul_' + i] = n; row['Ket_Ekskul_' + i] = n ? $(`[data-ek="${i}"]`, m.el).value.trim() : ''; } saveRekap([row], true); m.close(); toast('Ekstrakurikuler disimpan.'); };
}
function saranCatatan(s) {
  const vals = mapelSiswa(s).map(m => calcN(s, m.Kode).Nilai_Rapor).filter(v => v != null);
  const p = RC.panggilan(s);
  if (!vals.length) return `${p}, teruslah semangat belajar dan rajin membaca di rumah.`;
  const avg = sum(vals) / vals.length, pr = RC.predikat(avg, S.kktp);
  const lemah = mapelSiswa(s).map(m => ({ m, c: calcN(s, m.Kode) })).filter(x => x.c.Nilai_Rapor != null).sort((a, b) => a.c.Nilai_Rapor - b.c.Nilai_Rapor)[0];
  return {
    A: `Prestasi ${p} sangat membanggakan. Pertahankan semangat belajar dan teruslah menjadi teladan bagi teman-teman.`,
    B: `${p} menunjukkan perkembangan yang baik. Tingkatkan lagi ketekunan belajar, terutama pada ${lemah ? lemah.m.Singkatan || lemah.m.Nama_Rapor : 'mapel yang masih kurang'}.`,
    C: `${p} perlu lebih rajin berlatih di rumah, khususnya ${lemah ? lemah.m.Nama_Rapor : 'materi yang belum dikuasai'}. Dukungan orang tua sangat diharapkan.`,
    D: `${p} memerlukan pendampingan belajar yang lebih intensif. Mohon orang tua membantu mengulang pelajaran di rumah.`
  }[pr];
}
function rekapCatatan(body, list, w) {
  const showRank = S.setting.Cetak_Peringkat !== 'Tidak';
  body.innerHTML = `<div class="card-b row between wrap"><p class="small muted">Catatan wali kelas dicetak di rapor akhir semester.${showRank ? ' Peringkat terisi otomatis dari leger.' : ''}</p>
    ${w ? `<button class="btn btn-outline btn-sm" id="cAll">${ic('wand', 'sm')} Isi saran untuk catatan kosong</button>` : ''}</div>
    <div class="tbl-wrap"><table class="tbl" id="tCat"><thead><tr><th class="c">No</th><th>Nama Siswa</th>${showRank ? '<th class="c">Peringkat</th>' : ''}<th style="min-width:340px">Catatan Wali Kelas</th><th></th></tr></thead><tbody>
    ${list.map((s, i) => `<tr data-sid="${s.ID_Siswa}"><td class="c muted">${esc(s.No_Presensi || i + 1)}</td><td class="cell-name">${esc(s.Nama_Siswa)}</td>${showRank ? `<td class="c">${rankOf(s.ID_Siswa) ? `<span class="badge blue">${rankOf(s.ID_Siswa)}</span>` : '–'}</td>` : ''}
      <td><textarea class="textarea" rows="2" data-cat aria-label="Catatan ${esc(s.Nama_Siswa)}" maxlength="1500" ${w ? '' : 'disabled'}>${esc(rekapOf(s.ID_Siswa).Catatan_Wali_Kelas || '')}</textarea></td>
      <td>${w ? `<button class="btn btn-icon" data-saran title="Isi saran otomatis" aria-label="Saran catatan ${esc(s.Nama_Siswa)}">${ic('wand')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  if (!w) return;
  const tbl = $('#tCat', body);
  tbl.addEventListener('input', debounce(e => { const t = e.target.closest('[data-cat]'); if (t) saveRekap([{ ID_Siswa: t.closest('tr').dataset.sid, Catatan_Wali_Kelas: t.value.trim() }]); }, 500));
  tbl.addEventListener('click', e => { const b = e.target.closest('[data-saran]'); if (!b) return; const tr = b.closest('tr'), ta = $('[data-cat]', tr); ta.value = saranCatatan(siswaById(tr.dataset.sid)); saveRekap([{ ID_Siswa: tr.dataset.sid, Catatan_Wali_Kelas: ta.value }]); ta.focus(); });
  $('#cAll', body).onclick = () => { const rows = list.filter(s => !String(rekapOf(s.ID_Siswa).Catatan_Wali_Kelas || '').trim()).map(s => ({ ID_Siswa: s.ID_Siswa, Catatan_Wali_Kelas: saranCatatan(s) })); if (!rows.length) return toast('Semua catatan sudah terisi.', 'info'); saveRekap(rows, true); toast(`${rows.length} catatan diisi dengan saran otomatis. Silakan sesuaikan.`); };
}
function rekapNaik(body, list, w) {
  const vi = rombel()?.Kelas === 'VI', opsiK = vi ? [['Lulus', 'Lulus'], ['Tidak Lulus', 'Tidak Lulus']] : [['Naik', 'Naik'], ['Tinggal', 'Tinggal']];
  body.innerHTML = `<div class="card-b row between wrap"><p class="small muted">Keputusan dicetak pada Rapor Semester 2. Bunyi frasa dapat diatur di Pengaturan → Kop &amp; Tanda Tangan.</p>
    ${w ? `<button class="btn btn-outline btn-sm" id="nkAllBtn">${ic('checkc', 'sm')} Tetapkan semua ${vi ? 'Lulus' : 'Naik'}</button>` : ''}</div>
    <div class="tbl-wrap"><table class="tbl" id="tNaik"><thead><tr><th class="c">No</th><th>Nama Siswa</th><th class="c">Rata-rata</th><th>Keputusan</th><th>Tercetak di rapor</th></tr></thead><tbody>
    ${list.map((s, i) => { const lr = leger().rows.find(r => r.s.ID_Siswa === s.ID_Siswa); return `<tr data-sid="${s.ID_Siswa}"><td class="c muted">${esc(s.No_Presensi || i + 1)}</td><td class="cell-name">${esc(s.Nama_Siswa)}</td><td class="c tnum">${fmt1(lr?.rata)}</td>
      <td><div class="seg" role="radiogroup" aria-label="Keputusan ${esc(s.Nama_Siswa)}">${opsiK.map(([v, l]) => `<button type="button" class="${kenaikanEfektif(s) === v ? 'on' : ''}" data-nk="${v}" ${w ? '' : 'disabled'}>${l}</button>`).join('')}</div></td>
      <td class="small" data-frasa>${esc(frasaKenaikan(s))}</td></tr>`; }).join('')}</tbody></table></div>`;
  if (!w) return;
  $('#tNaik', body).addEventListener('click', e => { const b = e.target.closest('[data-nk]'); if (!b) return; const tr = b.closest('tr'); saveRekap([{ ID_Siswa: tr.dataset.sid, Kenaikan: b.dataset.nk }]); $$('[data-nk]', tr).forEach(x => x.classList.toggle('on', x === b)); $('[data-frasa]', tr).textContent = frasaKenaikan(siswaById(tr.dataset.sid)); });
  $('#nkAllBtn', body).onclick = () => { saveRekap(list.map(s => ({ ID_Siswa: s.ID_Siswa, Kenaikan: vi ? 'Lulus' : 'Naik' })), true); toast('Keputusan ditetapkan untuk semua siswa.'); };
}

/* ===================== 14. LEGER & PERINGKAT ===================== */
function nomorPiagam(no) {
  const d = new Date(), f = S.setting.Format_Nomor_Piagam || '400.3.10/{no}/SDN-PK/{bulan}/{tahun}';
  return f.replace('{no}', no).replace('{bulan}', BULAN_ROMAWI[d.getMonth()]).replace('{tahun}', d.getFullYear());
}
function piagamList(n) {
  return leger().rows.filter(r => r.rank && r.rank <= n).sort((a, b) => a.rank - b.rank || byPresensi(a.s, b.s)).slice(0, 10).map((r, i) => {
    const saved = S.rd?.piagam?.[i + 1];
    return { pos: i + 1, r, nomor: saved && saved.ID_Siswa === r.s.ID_Siswa && saved.Nomor_Surat ? saved.Nomor_Surat : nomorPiagam(i + 1) };
  });
}
RENDER.leger = el => {
  const lg = leger(), hide = ui('leger', 'hide', true), topN = ui('leger', 'top', 5), pN = ui('leger', 'piagam', 3), w = isWaliOf();
  const vis = lg.cols.map((c, i) => !hide || lg.colStats[i].n > 0);
  const nums = lg.rows.flatMap(r => r.vals.filter(v => typeof v === 'number'));
  const rata = nums.length ? sum(nums) / nums.length : null;
  const medal = r => r === 1 ? 'background:#FEF3C7;color:#92400E' : r === 2 ? 'background:#E5E7EB;color:#374151' : r === 3 ? 'background:#FDE7D3;color:#9A3412' : '';
  const rankB = r => r ? `<span class="badge" style="${medal(r)}">${r <= 3 ? ic('award', 'sm') : ''}${r}</span>` : '–';
  const cell = v => v === undefined ? '<span class="faint">-</span>' : v == null ? '<span class="faint">–</span>' : v;
  el.innerHTML = `<div class="card"><div class="card-b row wrap between">
      <div class="row wrap gap-sm">
        <div class="panel row gap-sm" style="padding:10px 14px"><span class="small muted">Rata-rata Kelas</span><b style="font-size:20px;color:var(--primary-ink)" class="tnum">${fmt1(rata)}</b></div>
        <div class="panel row gap-sm" style="padding:10px 14px;background:var(--success-50)"><span class="small muted">Nilai Tertinggi</span><b style="font-size:20px;color:var(--success-ink)" class="tnum">${nums.length ? Math.max(...nums) : '–'}</b></div>
        <div class="panel row gap-sm" style="padding:10px 14px;background:var(--danger-50)"><span class="small muted">Nilai Terendah</span><b style="font-size:20px;color:var(--danger-ink)" class="tnum">${nums.length ? Math.min(...nums) : '–'}</b></div>
        <div class="panel row gap-sm" style="padding:10px 14px"><span class="small muted">Jumlah Siswa</span><b style="font-size:20px" class="tnum">${lg.rows.length}</b></div>
      </div>
      <div class="row wrap"><label class="switch"><input type="checkbox" id="lgHide" ${hide ? 'checked' : ''}><span class="tr"></span>Sembunyikan mapel kosong</label>
        <button class="btn btn-outline btn-sm" id="lgXls">${ic('xls', 'sm')} Unduh Excel</button><button class="btn btn-outline btn-sm" id="lgPdf">${ic('download', 'sm')} Unduh PDF</button><button class="btn btn-primary btn-sm" id="lgPrint">${ic('printer', 'sm')} Cetak Leger (Lanskap)</button></div>
    </div>
    <div class="tbl-wrap" style="max-height:70vh"><table class="tbl"><thead><tr><th class="c">No</th><th style="position:sticky;left:0;z-index:3">Nama Siswa</th>${lg.cols.map((c, i) => vis[i] ? `<th class="c" title="${esc(c.nama)}">${esc(c.label)}</th>` : '').join('')}<th class="c">Jumlah</th><th class="c">Ranking</th></tr></thead>
    <tbody>${lg.rows.map((r, i) => `<tr><td class="c muted">${esc(r.s.No_Presensi || i + 1)}</td><td class="cell-name nowrap" style="position:sticky;left:0;background:var(--surface)">${esc(r.s.Nama_Siswa)}</td>${r.vals.map((v, ci) => vis[ci] ? `<td class="c">${cell(v)}</td>` : '').join('')}<td class="c bold">${r.jumlah ?? '–'}</td><td class="c">${rankB(r.rank)}</td></tr>`).join('') || `<tr><td colspan="${lg.cols.length + 4}" class="center muted">Belum ada siswa.</td></tr>`}</tbody>
    <tfoot>${[['Nilai Tertinggi', 'max', 'var(--success-ink)'], ['Nilai Terendah', 'min', 'var(--danger-ink)'], ['Rata-rata', 'avg', 'var(--primary-ink)']].map(([l, k, c]) => `<tr><td></td><td style="position:sticky;left:0;background:var(--surface-3)">${l}</td>${lg.colStats.map((st, ci) => vis[ci] ? `<td class="c" style="color:${c}">${st[k] == null ? '-' : k === 'avg' ? fmt1(st[k]) : st[k]}</td>` : '').join('')}<td class="c">${lg.jStat[k] == null ? '-' : k === 'avg' ? fmt1(lg.jStat[k]) : lg.jStat[k]}</td><td class="c">-</td></tr>`).join('')}</tfoot></table></div></div>
  <div class="grid g2 mt-4">
    <div class="card"><div class="card-h"><h2 class="row gap-sm">${ic('chart')} Ranking Berurutan</h2><select class="select" id="lgTop" style="width:auto;min-height:36px" aria-label="Jumlah peringkat">${[5, 10, 999].map(n => opt(n, n === 999 ? 'Semua' : 'Peringkat 1–' + n, topN)).join('')}</select></div>
      <div class="card-b"><table class="tbl"><thead><tr><th class="c">No</th><th>Nama</th><th class="c">Jumlah</th><th class="c">Ranking</th></tr></thead><tbody>
      ${lg.rows.filter(r => r.rank && r.rank <= topN).sort((a, b) => a.rank - b.rank).map((r, i) => `<tr><td class="c muted">${i + 1}</td><td>${esc(r.s.Nama_Siswa)}</td><td class="c bold">${r.jumlah}</td><td class="c">${rankB(r.rank)}</td></tr>`).join('') || '<tr><td colspan="4" class="center muted">Belum ada nilai.</td></tr>'}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2 class="row gap-sm">${ic('medal')} Piagam Penghargaan</h2><label class="row gap-sm small">Rentang: <select class="select" id="lgPiagam" style="width:auto;min-height:36px">${[3, 5, 10].map(n => opt(n, 'Peringkat 1–' + n, pN)).join('')}</select></label></div>
      <div class="card-b stack">${piagamList(pN).map(p => `<div class="panel row wrap"><span class="avatar" style="background:#FEF3C7;color:#92400E">${ic('award', 'sm')}</span><div class="grow" style="min-width:160px"><div class="xs muted">Peringkat ${RC.urutanKata(p.r.rank)}</div><div class="bold">${esc(p.r.s.Nama_Siswa)}</div><div class="xs" style="color:var(--primary-ink)">Jumlah Nilai: ${p.r.jumlah}</div></div>
        <input class="input" style="flex:1 1 220px;font-family:ui-monospace,Consolas,monospace;font-size:13.5px" data-nomor="${p.pos}" value="${esc(p.nomor)}" aria-label="Nomor surat piagam ${esc(p.r.s.Nama_Siswa)}" ${w ? '' : 'disabled'}>
        <button class="btn btn-outline btn-sm" data-piagam="${p.pos}">${ic('printer', 'sm')} Cetak Piagam</button></div>`).join('') || emptyState('award', 'Belum ada peringkat', 'Isi nilai terlebih dahulu.')}
        ${piagamList(pN).length ? `<div class="row" style="justify-content:flex-end;border-top:1px solid var(--border);padding-top:12px"><button class="btn btn-primary" id="lgAllPiagam">${ic('printer', 'sm')} Cetak Semua Piagam</button></div>` : ''}</div></div>
  </div>`;
  $('#lgHide', el).onchange = e => { setUi('leger', 'hide', e.target.checked); RENDER.leger(el); };
  $('#lgTop', el).onchange = e => { setUi('leger', 'top', +e.target.value); RENDER.leger(el); };
  $('#lgPiagam', el).onchange = e => { setUi('leger', 'piagam', +e.target.value); RENDER.leger(el); };
  $('#lgXls', el).onclick = exportLegerXlsx;
  $('#lgPdf', el).onclick = () => { toast('Pilih “Simpan sebagai PDF” pada dialog cetak.', 'info', 5000); printDoc(buildDoc('leger', {})); };
  $('#lgPrint', el).onclick = () => printDoc(buildDoc('leger', {}));
  const savePiagam = () => { const rows = piagamList(pN).map(p => ({ Peringkat: p.pos, ID_Siswa: p.r.s.ID_Siswa, Jumlah_Nilai: p.r.jumlah, Nomor_Surat: ($(`[data-nomor="${p.pos}"]`, el) || {}).value || p.nomor })); if (w) commit('piagam', { rombelId: S.ctx.rombelId, semester: S.ctx.semester, rows }, 'piagam|' + S.ctx.rombelId + '|' + S.ctx.semester, { render: false }); return rows; };
  el.querySelectorAll('[data-nomor]').forEach(i => i.addEventListener('change', savePiagam));
  el.onclick = e => {
    const b = e.target.closest('[data-piagam]'); if (b) { savePiagam(); printDoc(buildDoc('piagam', { posisi: [+b.dataset.piagam] })); }
    if (e.target.closest('#lgAllPiagam')) { savePiagam(); printDoc(buildDoc('piagam', { posisi: piagamList(pN).map(p => p.pos) })); }
  };
};
async function exportLegerXlsx() {
  const lg = leger(), r = rombel();
  const aoa = [[`LEGER NILAI RAPOR — ${S.setting.Nama_Sekolah || ''}`], [`${rombelLabel(r)} · Semester ${SEM_LABEL[S.ctx.semester]} · Tahun Ajaran ${S.ctx.tahun}`], [],
    ['No', 'NIS', 'Nama Siswa', ...lg.cols.map(c => c.label), 'Jumlah', 'Ranking Kelas']];
  lg.rows.forEach((x, i) => aoa.push([num(x.s.No_Presensi) || i + 1, x.s.NIS, x.s.Nama_Siswa, ...x.vals.map(v => v === undefined ? '-' : v ?? ''), x.jumlah ?? '', x.rank]));
  [['Nilai Tertinggi', 'max'], ['Nilai Terendah', 'min'], ['Rata-rata', 'avg']].forEach(([l, k]) => aoa.push(['', '', l, ...lg.colStats.map(s => s[k] == null ? '' : k === 'avg' ? Math.round(s[k] * 10) / 10 : s[k]), lg.jStat[k] == null ? '' : Math.round(lg.jStat[k] * 10) / 10, '']));
  const rk = [['Ranking Berurutan'], ['Ranking', 'Nama Siswa', 'Jumlah']]; lg.rows.filter(x => x.rank).sort((a, b) => a.rank - b.rank).forEach(x => rk.push([x.rank, x.s.Nama_Siswa, x.jumlah]));
  await exportXlsx(`Leger ${rombelLabel(r)} Smt${S.ctx.semester} ${S.ctx.tahun.replace('/', '-')}.xlsx`, [{ name: 'Leger', aoa }, { name: 'Ranking', aoa: rk }]);
}


/* ===================== 15. MESIN CETAK (tata letak mengikuti sheet cetak Excel) ===================== */
const DOCS = [
  { id: 'sampul', label: 'Sampul Rapor', sub: '3 halaman (judul & identitas)', icon: 'book', per: true },
  { id: 'ts', label: 'Rapor Tengah Semester', sub: 'Rekap capaian tengah semester', icon: 'clist', per: true },
  { id: 'akhir1', label: 'Rapor Akhir Semester Ganjil', sub: 'Laporan hasil belajar lengkap', icon: 'file', per: true, sem: '1' },
  { id: 'akhir2', label: 'Rapor Akhir Semester Genap', sub: 'Dengan keterangan kenaikan kelas', icon: 'ccheck', per: true, sem: '2' },
  { id: 'leger', label: 'Leger Nilai (lanskap)', sub: 'Rekap nilai seluruh siswa', icon: 'table', per: false },
  { id: 'induk', label: 'Buku Induk', sub: 'Arsip induk peserta didik', icon: 'book2', per: true },
  { id: 'piagam', label: 'Piagam Penghargaan', sub: 'Sertifikat prestasi siswa', icon: 'award', per: false },
  { id: 'pindah', label: 'Keterangan Pindah Sekolah', sub: 'Surat mutasi peserta didik', icon: 'walk', per: true },
  { id: 'p5', label: 'Rapor P5', sub: 'Projek Penguatan Profil Pelajar', icon: 'archive', per: true, arsip: true }
];
const PAPER = { A4: [210, 297], F4: [215, 330] };
function printCss(kertas = 'A4', land = false) {
  const [w0, h0] = PAPER[kertas] || PAPER.A4, w = land ? h0 : w0, h = land ? w0 : h0;
  return `<style>
  @page { size: ${w}mm ${h}mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #000; line-height: 1.3; }
  .page { width: ${w}mm; min-height: ${h}mm; padding: 11mm 13mm 11mm 15mm; position: relative; page-break-after: always; break-after: page; overflow: hidden; background: #fff; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  @media screen { body { background: #E6EBF2; padding: 14px 0; } .page { margin: 0 auto 16px; box-shadow: 0 2px 14px rgba(15,23,42,.18); } }
  table { border-collapse: collapse; width: 100%; }
  .b td, .b th { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
  .b th { background: #E9EDF3; font-weight: bold; text-align: center; vertical-align: middle; }
  .c { text-align: center; } .r { text-align: right; } .bold { font-weight: bold; } .u { text-decoration: underline; } .sm { font-size: 9pt; }
  .kop td { vertical-align: middle; } .kop img { max-width: 21mm; max-height: 23mm; }
  .kop .t1 { font-size: 12pt; font-weight: bold; } .kop .t2 { font-size: 13pt; font-weight: bold; } .kop .t3 { font-size: 15pt; font-weight: bold; letter-spacing: .5px; } .kop .t4 { font-size: 9pt; }
  .kop-line { border-top: 3px solid #000; border-bottom: 1px solid #000; height: 4px; margin: 4px 0 10px; }
  .title { text-align: center; font-weight: bold; font-size: 12.5pt; margin: 4px 0 2px; }
  .subtitle { text-align: center; font-weight: bold; font-size: 10.5pt; margin-bottom: 10px; }
  .idt td { padding: 1.5px 3px; vertical-align: top; }
  .box { border: 1px solid #000; padding: 6px 8px; margin-top: 8px; }
  .box-h { font-weight: bold; margin-bottom: 4px; }
  .ttd { margin-top: 14px; page-break-inside: avoid; break-inside: avoid; }
  .ttd td { text-align: center; vertical-align: top; padding: 0 4px; width: 33%; }
  .sp { height: 58px; } .nm { font-weight: bold; text-decoration: underline; }
  .avoid { page-break-inside: avoid; break-inside: avoid; }
  .page2hdr { font-size: 9pt; border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 10px; display: flex; justify-content: space-between; }
  .cover { text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; min-height: ${h - 30}mm; }
  .cover h1 { font-size: 22pt; margin: 0; letter-spacing: 1px; } .cover h2 { font-size: 15pt; margin: 4px 0; }
  .cover .nbox { border: 1.5px solid #000; padding: 8px 12px; min-width: 120mm; font-size: 13pt; font-weight: bold; margin: 4px auto 14px; }
  .photo { width: 30mm; height: 40mm; border: 1px solid #000; display: flex; align-items: center; justify-content: center; font-size: 9pt; }
  .frame { border: 6px double #1E4D8C; outline: 2px solid #17B5C9; outline-offset: -14px; padding: 16mm 20mm; min-height: ${h - 26}mm; text-align: center; }
  .piagam-title { font-size: 30pt; font-weight: bold; color: #1E4D8C; letter-spacing: 3px; margin: 6mm 0 2mm; }
  .piagam-name { font-size: 24pt; font-weight: bold; margin: 4mm 0; font-family: Georgia, 'Times New Roman', serif; }
  .lg th, .lg td { font-size: 8.5pt; padding: 3px 3px; }
  .muted { color: #555; }
  </style>`;
}
const P = {
  st: () => S.setting,
  kelas: r => `${RC.ejaanKelas(r?.Kelas)} ${r?.Nama_Kelas || ''}`.trim(),
  sem: s => SEM_LABEL[s] || s,
  titi: d => `${esc(S.setting.Tempat_Titi_Mangsa || 'Tangerang')}, ${esc(tglID(d) || '....................')}`,
  img: src => src ? `<img src="${esc(src)}" alt="">` : '',
  kop() {
    const st = S.setting;
    const alamat = [st.Alamat, st.Desa ? 'Desa ' + st.Desa : '', st.Kecamatan ? 'Kec. ' + st.Kecamatan : '', st.Kabupaten, st.Kode_Pos].filter(Boolean).join(', ');
    const kontak = [st.No_Telepon ? 'Telp. ' + st.No_Telepon : '', st.Email ? 'E-mail: ' + st.Email : '', st.NPSN ? 'NPSN: ' + st.NPSN : ''].filter(Boolean).join(' · ');
    return `<table class="kop"><tr><td style="width:24mm" class="c">${P.img(st.Logo_Kiri)}</td><td class="c">
      <div class="t1">${esc(st.Kop_Pemerintah || '')}</div><div class="t2">${esc(st.Kop_Dinas || '')}</div><div class="t3">${esc(String(st.Nama_Sekolah || '').toUpperCase())}</div>
      <div class="t4">${esc(alamat)}</div>${kontak ? `<div class="t4">${esc(kontak)}</div>` : ''}</td><td style="width:24mm" class="c">${P.img(st.Logo_Kanan)}</td></tr></table><div class="kop-line"></div>`;
  },
  ortu(s, mode) {
    const n = mode === 'ayah' ? s.Nama_Ayah : mode === 'ibu' ? s.Nama_Ibu : mode === 'wali' ? (s.Nama_Wali || s.Nama_Ayah) : '';
    return n ? `<div class="nm">${esc(n)}</div>` : `<div>(.......................................)</div>`;
  },
  ttdRapor(s, o, withKepsek = true) {
    const r = rombel(), st = S.setting;
    return `<table class="ttd"><tr>
      <td>Mengetahui,<br>Orang Tua/Wali<div class="sp"></div>${P.ortu(s, o.ttd)}</td><td></td>
      <td>${P.titi(o.titi)}<br>Wali Kelas<div class="sp"></div><div class="nm">${esc(r?.Nama_Guru_Kelas || '.......................................')}</div><div>NIP. ${esc(r?.NIP_Guru_Kelas || '-')}</div></td></tr>
      ${withKepsek ? `<tr><td></td><td style="padding-top:6px">Mengetahui,<br>Kepala Sekolah<div class="sp"></div><div class="nm">${esc(st.Nama_Kepala_Sekolah || '.......................................')}</div><div>NIP. ${esc(st.NIP_Kepala_Sekolah || '-')}</div></td><td></td></tr>` : ''}</table>`;
  },
  idRapor(s, semester) {
    const r = rombel(), st = S.setting;
    return `<table class="idt"><tr><td style="width:24%">Nama Peserta Didik</td><td style="width:2%">:</td><td style="width:38%" class="bold">${esc(s.Nama_Siswa)}</td><td style="width:15%">Kelas</td><td style="width:2%">:</td><td>${esc(P.kelas(r))}</td></tr>
      <tr><td>NIS / NISN</td><td>:</td><td>${esc(s.NIS || '-')} / ${esc(s.NISN || '-')}</td><td>Fase</td><td>:</td><td>${esc(r?.Fase || '')}</td></tr>
      <tr><td>Sekolah</td><td>:</td><td>${esc(st.Nama_Sekolah || '')}</td><td>Semester</td><td>:</td><td>${esc(P.sem(semester))}</td></tr>
      <tr><td>Alamat</td><td>:</td><td>${esc(st.Alamat || '')}</td><td>Tahun Ajaran</td><td>:</td><td>${esc(r?.Tahun_Pelajaran || S.ctx.tahun)}</td></tr></table>`;
  },
  ekskulRows(s) {
    const r = rekapOf(s.ID_Siswa), rows = [];
    for (let i = 1; i <= 11; i++) { const n = r['Ekskul_' + i] || (i === 1 && r.Ket_Ekskul_1 ? ekskulWajib() : ''); if (n) rows.push([n, r['Ket_Ekskul_' + i] || '']); }
    return rows;
  },
  absen(s) { const r = rekapOf(s.ID_Siswa); const v = x => (x === undefined || x === '' ? '-' : x) + ' hari'; return [['Sakit', v(r.Sakit)], ['Izin', v(r.Izin)], ['Tanpa Keterangan', v(r.Tanpa_Keterangan)]]; },
  mapelCetak(s, o) { return mapelSiswa(s).filter(m => !o.hideEmpty || calcN(s, m.Kode).Nilai_Rapor != null || calcN(s, m.Kode).NTS != null); }
};

const TPL = {
  sampul(s, o) {
    const st = S.setting, r = rombel();
    const rowsSek = [['Nama Sekolah', st.Nama_Sekolah], ['NPSN', st.NPSN], ['NSS', st.NSS], ['Alamat Sekolah', [st.Alamat, st.Kode_Pos ? 'Kode Pos ' + st.Kode_Pos : '', st.No_Telepon ? 'Telp. ' + st.No_Telepon : ''].filter(Boolean).join(', ')],
      ['Kelurahan / Desa', st.Desa], ['Kecamatan', st.Kecamatan], ['Kabupaten / Kota', st.Kabupaten], ['Provinsi', st.Provinsi], ['Website', st.Website], ['E-mail', st.Email]];
    const alamatOrtu = [s.Alamat_Ortu_Jalan, s.Alamat_Ortu_Kelurahan, s.Alamat_Ortu_Kecamatan, s.Alamat_Ortu_Kota, s.Alamat_Ortu_Provinsi];
    const it = [
      ['1.', 'Nama Peserta Didik (Lengkap)', s.Nama_Siswa], ['2.', 'Nomor Induk / NISN', `${s.NIS || '-'} / ${s.NISN || '-'}`],
      ['3.', 'Tempat, Tanggal Lahir', [s.Tempat_Lahir, tglID(s.Tanggal_Lahir)].filter(Boolean).join(', ')], ['4.', 'Jenis Kelamin', s.Jenis_Kelamin === 'P' ? 'Perempuan' : s.Jenis_Kelamin === 'L' ? 'Laki-laki' : ''],
      ['5.', 'Agama', AGAMA[s.Kode_Agama] || s.Agama], ['6.', 'Pendidikan Sebelumnya', s.Pendidikan_Sebelumnya], ['7.', 'Alamat Peserta Didik', s.Alamat_Peserta_Didik],
      ['8.', 'Nama Orang Tua', ''], ['', 'a. Ayah', s.Nama_Ayah], ['', 'b. Ibu', s.Nama_Ibu],
      ['9.', 'Pekerjaan Orang Tua', ''], ['', 'a. Ayah', s.Pekerjaan_Ayah], ['', 'b. Ibu', s.Pekerjaan_Ibu],
      ['10.', 'Alamat Orang Tua', ''], ['', 'Jalan / Kampung / RT / RW', alamatOrtu[0]], ['', 'Kelurahan / Desa', alamatOrtu[1]], ['', 'Kecamatan', alamatOrtu[2]], ['', 'Kabupaten / Kota', alamatOrtu[3]], ['', 'Provinsi', alamatOrtu[4]],
      ['11.', 'Wali Peserta Didik', ''], ['', 'a. Nama', s.Nama_Wali], ['', 'b. Pekerjaan', s.Pekerjaan_Wali], ['', 'c. Alamat', s.Alamat_Wali]];
    return `<div class="page"><div class="cover"><div style="margin-top:14mm">${st.Logo_Kanan || st.Logo_Kiri ? `<div style="margin-bottom:10mm">${P.img(st.Logo_Kanan || st.Logo_Kiri).replace('<img', '<img style="width:34mm"')}</div>` : ''}
      <h1>RAPOR</h1><h2>PESERTA DIDIK</h2><h2>SEKOLAH DASAR (SD)</h2></div>
      <div><div>Nama Peserta Didik</div><div class="nbox">${esc(String(s.Nama_Siswa).toUpperCase())}</div><div>NIS / NISN</div><div class="nbox">${esc(s.NIS || '-')} / ${esc(s.NISN || '-')}</div></div>
      <div style="margin-bottom:10mm" class="bold"><div style="font-size:13pt">KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH</div><div style="font-size:13pt">REPUBLIK INDONESIA</div></div></div></div>
    <div class="page"><div class="title" style="margin-top:8mm">RAPOR PESERTA DIDIK</div><div class="subtitle">SEKOLAH DASAR (SD)</div><div class="title" style="margin:12mm 0 8mm">IDENTITAS SEKOLAH</div>
      <table class="idt" style="font-size:11.5pt">${rowsSek.map(([l, v]) => `<tr><td style="width:36%;padding:5px 3px">${l}</td><td style="width:3%">:</td><td style="padding:5px 3px">${esc(v || '')}</td></tr>`).join('')}</table></div>
    <div class="page"><div class="title" style="margin-top:4mm;margin-bottom:8mm">IDENTITAS PESERTA DIDIK</div>
      <table class="idt">${it.map(([n, l, v]) => `<tr><td style="width:6%">${n}</td><td style="width:38%">${esc(l)}</td><td style="width:3%">${l ? ':' : ''}</td><td>${esc(v || '')}</td></tr>`).join('')}</table>
      <table style="margin-top:12mm"><tr><td style="width:45%"><div class="photo" style="margin-left:20mm">Pas Foto<br>3 × 4</div></td>
      <td class="c">${P.titi(r?.Titi_Mangsa_Awal_Masuk)}<br>Kepala Sekolah<div class="sp"></div><div class="nm">${esc(st.Nama_Kepala_Sekolah || '.......................................')}</div><div>NIP. ${esc(st.NIP_Kepala_Sekolah || '-')}</div></td></tr></table></div>`;
  },
  ts(s, o) {
    const rows = P.mapelCetak(s, o).map((m, i) => { const c = calcN(s, m.Kode); return `<tr><td class="c">${i + 1}</td><td>${esc(m.Nama_Rapor)}</td><td class="c">${c.NTS ?? '-'}</td><td>${esc(c.Kata_NTS || '-')}</td></tr>`; }).join('');
    return `<div class="page">${P.kop()}<div class="title">LAPORAN HASIL BELAJAR TENGAH SEMESTER</div><div class="subtitle">SEMESTER ${esc(P.sem(S.ctx.semester).toUpperCase())} TAHUN PELAJARAN ${esc(rombel()?.Tahun_Pelajaran || '')}</div>
      ${P.idRapor(s, S.ctx.semester)}
      <table class="b" style="margin-top:10px"><thead><tr><th style="width:7%">No</th><th style="width:48%">Mata Pelajaran</th><th style="width:15%">Nilai Akhir</th><th>Capaian Kompetensi</th></tr></thead><tbody>${rows}</tbody></table>
      <table class="b avoid" style="margin-top:10px;width:55%"><tr><th colspan="2">Ketidakhadiran</th></tr>${P.absen(s).map(([l, v]) => `<tr><td>${l}</td><td class="r" style="width:30%">${v}</td></tr>`).join('')}</table>
      ${P.ttdRapor(s, o)}</div>`;
  },
  akhir(s, o) {
    const sem = S.ctx.semester, r = rombel();
    const ms = P.mapelCetak(s, o);
    const rows = ms.map((m, i) => {
      const c = calcN(s, m.Kode), two = c.Deskripsi_Min && !c.Satu_Baris;
      return `<tr class="avoid"><td class="c" ${two ? 'rowspan="2"' : ''}>${i + 1}</td><td ${two ? 'rowspan="2"' : ''}>${esc(m.Nama_Rapor)}</td><td class="c" ${two ? 'rowspan="2"' : ''}>${c.Nilai_Rapor ?? '-'}</td><td>${esc(c.Deskripsi_Max || '-')}</td></tr>${two ? `<tr><td>${esc(c.Deskripsi_Min)}</td></tr>` : ''}`;
    }).join('');
    const koku = temaList().map(t => calcK(s, t)).filter(k => k.Paragraf !== '-').map(k => `<p style="margin:0 0 4px">${esc(k.Paragraf)}</p>`).join('') || '-';
    const eks = P.ekskulRows(s), cat = rekapOf(s.ID_Siswa).Catatan_Wali_Kelas || '', rk = S.setting.Cetak_Peringkat !== 'Tidak' ? rankOf(s.ID_Siswa) : '';
    return `<div class="page">${P.kop()}<div class="title">LAPORAN HASIL BELAJAR (RAPOR)</div><div style="height:6px"></div>${P.idRapor(s, sem)}
      <table class="b" style="margin-top:10px"><thead><tr><th style="width:6%">No</th><th style="width:25%">Mata Pelajaran</th><th style="width:10%">Nilai Akhir</th><th>Capaian Kompetensi</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="page"><div class="page2hdr"><span>${esc(s.Nama_Siswa)} · NIS ${esc(s.NIS || '-')}</span><span>Kelas ${esc(P.kelas(r))} · Semester ${esc(P.sem(sem))} · ${esc(r?.Tahun_Pelajaran || '')}</span></div>
      <table class="b avoid"><tr><th style="text-align:left">Kokurikuler</th></tr><tr><td style="text-align:justify">${koku}</td></tr></table>
      <table class="b avoid" style="margin-top:10px"><thead><tr><th style="width:6%">No</th><th style="width:34%">Ekstrakurikuler</th><th>Keterangan</th></tr></thead><tbody>${(eks.length ? eks : [['-', '-']]).map((e, i) => `<tr><td class="c">${eks.length ? i + 1 : ''}</td><td>${esc(e[0])}</td><td>${esc(e[1])}</td></tr>`).join('')}</tbody></table>
      <table class="avoid" style="margin-top:10px"><tr><td style="width:42%;vertical-align:top;padding-right:8px"><table class="b"><tr><th colspan="2" style="text-align:left">Ketidakhadiran</th></tr>${P.absen(s).map(([l, v]) => `<tr><td>${l}</td><td class="r" style="width:36%">${v}</td></tr>`).join('')}</table></td>
        <td style="vertical-align:top"><table class="b"><tr><th style="text-align:left">Catatan Wali Kelas</th></tr><tr><td style="height:24mm">${esc(cat) || '&nbsp;'}${rk ? `<div style="margin-top:6px" class="bold">Peringkat ke-${rk} dari ${siswaAktif().length} peserta didik.</div>` : ''}</td></tr></table></td></tr></table>
      <table class="b avoid" style="margin-top:10px"><tr><th style="text-align:left">Tanggapan Orang Tua/Wali</th></tr><tr><td style="height:20mm"></td></tr></table>
      ${sem === '2' ? `<table class="b avoid" style="margin-top:10px"><tr><td><b>Keputusan:</b><br>Berdasarkan pencapaian seluruh kompetensi, peserta didik dinyatakan:<br><span class="bold" style="font-size:12pt">${esc(frasaKenaikan(s))}</span></td></tr></table>` : ''}
      ${P.ttdRapor(s, o)}</div>`;
  },
  induk(s, o) {
    const ms = P.mapelCetak(s, o), r = rombel(), lr = leger().rows.find(x => x.s.ID_Siswa === s.ID_Siswa);
    return `<div class="page">${P.kop()}<div class="title">BUKU INDUK PESERTA DIDIK</div><div class="subtitle">LAPORAN PENILAIAN SEMESTER ${esc(P.sem(S.ctx.semester).toUpperCase())} · TAHUN PELAJARAN ${esc(r?.Tahun_Pelajaran || '')}</div>
      <table class="idt"><tr><td style="width:24%">Nama Peserta Didik</td><td style="width:2%">:</td><td class="bold">${esc(s.Nama_Siswa)}</td><td style="width:16%">Kelas</td><td style="width:2%">:</td><td>${esc(P.kelas(r))}</td></tr>
      <tr><td>NIS / NISN</td><td>:</td><td>${esc(s.NIS || '-')} / ${esc(s.NISN || '-')}</td><td>Fase</td><td>:</td><td>${esc(r?.Fase || '')}</td></tr>
      <tr><td>Tempat, Tgl Lahir</td><td>:</td><td>${esc([s.Tempat_Lahir, tglID(s.Tanggal_Lahir)].filter(Boolean).join(', '))}</td><td>Jenis Kelamin</td><td>:</td><td>${s.Jenis_Kelamin === 'P' ? 'Perempuan' : 'Laki-laki'}</td></tr>
      <tr><td>Agama</td><td>:</td><td>${esc(AGAMA[s.Kode_Agama] || '')}</td><td>Nama Orang Tua</td><td>:</td><td>${esc(s.Nama_Ayah || s.Nama_Ibu || '-')}</td></tr></table>
      <table class="b" style="margin-top:10px"><thead><tr><th style="width:7%">No</th><th>Mata Pelajaran</th><th style="width:14%">Nilai Akhir</th><th style="width:14%">Predikat</th></tr></thead><tbody>
      ${ms.map((m, i) => { const c = calcN(s, m.Kode); return `<tr><td class="c">${i + 1}</td><td>${esc(m.Nama_Rapor)}</td><td class="c">${c.Nilai_Rapor ?? '-'}</td><td class="c">${c.Predikat || '-'}</td></tr>`; }).join('')}
      <tr><td></td><td class="bold">Jumlah Nilai</td><td class="c bold">${lr?.jumlah ?? '-'}</td><td></td></tr><tr><td></td><td class="bold">Rata-rata</td><td class="c bold">${fmt1(lr?.rata)}</td><td></td></tr>
      ${S.setting.Cetak_Peringkat !== 'Tidak' ? `<tr><td></td><td class="bold">Peringkat Kelas</td><td class="c bold">${lr?.rank || '-'}</td><td class="c">dari ${siswaAktif().length}</td></tr>` : ''}</tbody></table>
      <table class="avoid" style="margin-top:10px"><tr><td style="width:50%;vertical-align:top;padding-right:6px"><table class="b"><thead><tr><th>Ekstrakurikuler</th><th>Keterangan</th></tr></thead><tbody>${(P.ekskulRows(s).length ? P.ekskulRows(s) : [['-', '-']]).map(e => `<tr><td>${esc(e[0])}</td><td>${esc(e[1])}</td></tr>`).join('')}</tbody></table></td>
        <td style="vertical-align:top"><table class="b"><tr><th colspan="2">Ketidakhadiran</th></tr>${P.absen(s).map(([l, v]) => `<tr><td>${l}</td><td class="r">${v}</td></tr>`).join('')}</table></td></tr></table>
      <table class="b avoid" style="margin-top:10px"><tr><th style="text-align:left">Catatan Wali Kelas</th></tr><tr><td style="height:16mm">${esc(rekapOf(s.ID_Siswa).Catatan_Wali_Kelas || '')}</td></tr></table>
      ${S.ctx.semester === '2' ? `<p><b>Keputusan:</b> ${esc(frasaKenaikan(s))}</p>` : ''}
      <table class="ttd"><tr><td>Mengetahui,<br>Kepala Sekolah<div class="sp"></div><div class="nm">${esc(S.setting.Nama_Kepala_Sekolah || '.......................................')}</div><div>NIP. ${esc(S.setting.NIP_Kepala_Sekolah || '-')}</div></td><td></td>
      <td>${P.titi(o.titi)}<br>Wali Kelas<div class="sp"></div><div class="nm">${esc(r?.Nama_Guru_Kelas || '.......................................')}</div><div>NIP. ${esc(r?.NIP_Guru_Kelas || '-')}</div></td></tr></table></div>`;
  },
  pindah(s) {
    const mt = (S.rd?.mutasi || []).filter(m => m.ID_Siswa === s.ID_Siswa || m.Nama_Siswa === s.Nama_Siswa);
    const kel = mt.filter(m => m.Jenis === 'Keluar').slice(0, 3), mas = mt.filter(m => m.Jenis === 'Masuk').slice(0, 3);
    const st = S.setting, pad = (a, n) => a.concat(Array(Math.max(0, n - a.length)).fill(null));
    const ttdK = `<div class="sm">${esc(st.Tempat_Titi_Mangsa || '')}, ....................<br>Kepala Sekolah,<div style="height:34px"></div><span class="u">${esc(st.Nama_Kepala_Sekolah || '..............................')}</span><br>NIP. ${esc(st.NIP_Kepala_Sekolah || '-')}<br><br>Orang Tua/Wali,<div style="height:30px"></div>(..............................)</div>`;
    return `<div class="page"><div class="title">KETERANGAN PINDAH SEKOLAH</div><div class="subtitle" style="font-weight:normal">Nama Peserta Didik: <b>${esc(s.Nama_Siswa)}</b> · NIS/NISN: ${esc(s.NIS || '-')} / ${esc(s.NISN || '-')}</div>
      <div class="bold" style="margin:6px 0 4px">KELUAR</div>
      <table class="b"><thead><tr><th style="width:15%">Tanggal</th><th style="width:20%">Kelas yang Ditinggalkan</th><th style="width:28%">Sebab-sebab Keluar atau Atas Permintaan (Tertulis)</th><th>Tanda Tangan Kepala Sekolah, Stempel Sekolah, dan Tanda Tangan Orang Tua/Wali</th></tr></thead>
      <tbody>${pad(kel, 3).map(m => `<tr><td>${m ? esc(tglID(m.Tanggal)) : '&nbsp;'}</td><td>${m ? esc(m.Kelas) : ''}</td><td>${m ? esc(m.Sebab || '') + (m.Nama_Sekolah ? '<br>Pindah ke: ' + esc(m.Nama_Sekolah) : '') : ''}</td><td>${ttdK}</td></tr>`).join('')}</tbody></table>
      <div class="bold" style="margin:12px 0 4px">MASUK</div>
      <table class="b"><thead><tr><th style="width:5%">No</th><th style="width:20%">Nama Siswa</th><th style="width:12%">Nomor Induk</th><th style="width:18%">Nama Sekolah</th><th style="width:18%">Masuk di Sekolah Ini<br>(Tanggal / Di Kelas)</th><th style="width:10%">Tahun Pelajaran</th><th>Tanda Tangan Kepala Sekolah dan Stempel</th></tr></thead>
      <tbody>${pad(mas, 3).map((m, i) => `<tr style="height:30mm"><td class="c">${i + 1}</td><td>${m ? esc(m.Nama_Siswa) : ''}</td><td>${m ? esc(m.Nomor_Induk || '') : ''}</td><td>${m ? esc(m.Nama_Sekolah || '') : ''}</td><td>${m ? esc(tglID(m.Tanggal)) + '<br>' + esc(m.Kelas) : ''}</td><td>${m ? esc(m.Tahun_Pelajaran || '') : ''}</td><td class="sm">${esc(st.Tempat_Titi_Mangsa || '')}, ..............<br>Kepala Sekolah,<div style="height:30px"></div>(..............................)</td></tr>`).join('')}</tbody></table></div>`;
  },
  p5(s) {
    const rows = (S.rd?.p5 || []).filter(p => p.ID_Siswa === s.ID_Siswa);
    return `<div class="page">${P.kop()}<div class="title">RAPOR PROJEK PENGUATAN PROFIL PELAJAR PANCASILA</div><div class="subtitle">(ARSIP FORMAT P5)</div>${P.idRapor(s, S.ctx.semester)}
      ${rows.length ? `<table class="b" style="margin-top:10px"><thead><tr><th style="width:6%">No</th><th style="width:30%">Projek</th><th style="width:14%">Capaian</th><th>Catatan Proses</th></tr></thead><tbody>${rows.map((p, i) => `<tr><td class="c">${i + 1}</td><td>${esc(p.Proyek)}</td><td class="c">${esc(p.Capaian)}</td><td>${esc(p.Catatan)}</td></tr>`).join('')}</tbody></table>
      <p class="sm muted">Keterangan: BB = Belum Berkembang · MB = Mulai Berkembang · BSH = Berkembang Sesuai Harapan · SB = Sangat Berkembang</p>` : `<div class="box c muted" style="margin-top:20mm">Tidak ada data P5 arsip untuk peserta didik ini.<br>Format P5 lama hanya dipakai untuk melihat data tahun-tahun sebelumnya.</div>`}
      ${P.ttdRapor(s, { ttd: 'garis', titi: S.setting.Titi_Mangsa_Akhir })}</div>`;
  },
  leger(o) {
    const lg = leger(), r = rombel(), st = S.setting, vis = lg.cols.map((c, i) => !o.hideEmpty || lg.colStats[i].n > 0);
    return `<div class="page">${P.kop()}<div class="title">LEGER NILAI RAPOR PESERTA DIDIK</div><div class="subtitle">Kelas ${esc(P.kelas(r))} · Semester ${esc(P.sem(S.ctx.semester))} · Tahun Pelajaran ${esc(r?.Tahun_Pelajaran || '')}</div>
      <table class="b lg"><thead><tr><th style="width:4%">No</th><th style="width:20%">Nama Siswa</th>${lg.cols.map((c, i) => vis[i] ? `<th>${esc(c.label)}</th>` : '').join('')}<th>Jumlah</th><th>Ranking Kelas</th></tr></thead><tbody>
      ${lg.rows.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.s.Nama_Siswa)}</td>${x.vals.map((v, ci) => vis[ci] ? `<td class="c">${v === undefined ? '-' : v ?? ''}</td>` : '').join('')}<td class="c bold">${x.jumlah ?? ''}</td><td class="c bold">${x.rank}</td></tr>`).join('')}
      ${[['Nilai Tertinggi', 'max'], ['Nilai Terendah', 'min'], ['Rata-rata', 'avg']].map(([l, k]) => `<tr><td></td><td class="bold">${l}</td>${lg.colStats.map((s_, ci) => vis[ci] ? `<td class="c">${s_[k] == null ? '-' : k === 'avg' ? fmt1(s_[k]) : s_[k]}</td>` : '').join('')}<td class="c">${lg.jStat[k] == null ? '-' : k === 'avg' ? fmt1(lg.jStat[k]) : lg.jStat[k]}</td><td></td></tr>`).join('')}</tbody></table>
      <table class="ttd"><tr><td>Mengetahui,<br>Kepala Sekolah<div class="sp"></div><div class="nm">${esc(st.Nama_Kepala_Sekolah || '.......................................')}</div><div>NIP. ${esc(st.NIP_Kepala_Sekolah || '-')}</div></td><td></td>
      <td>${P.titi(o.titi)}<br>Wali Kelas<div class="sp"></div><div class="nm">${esc(r?.Nama_Guru_Kelas || '.......................................')}</div><div>NIP. ${esc(r?.NIP_Guru_Kelas || '-')}</div></td></tr></table></div>`;
  },
  piagam(p, o) {
    const st = S.setting, r = rombel();
    return `<div class="page" style="padding:9mm"><div class="frame">${P.kop()}
      <div class="piagam-title">PIAGAM PENGHARGAAN</div><div>Nomor: ${esc(p.nomor)}</div>
      <div style="margin-top:7mm">Diberikan Kepada:</div><div class="piagam-name">${esc(p.r.s.Nama_Siswa)}</div>
      <div style="font-size:13pt">Sebagai <b>Peringkat ${esc(RC.urutanKata(p.r.rank))}</b></div>
      <div style="margin-top:3mm">di Kelas ${esc(P.kelas(r))} Semester ${esc(P.sem(S.ctx.semester))} Tahun Ajaran ${esc(r?.Tahun_Pelajaran || '')}</div>
      <div>dengan jumlah nilai <b>${p.r.jumlah}</b></div>
      <div style="margin:5mm auto 0;max-width:180mm;font-style:italic">${esc(st.Kalimat_Piagam || '')}</div>
      <table class="ttd" style="margin-top:8mm"><tr><td>Mengetahui,<br>Kepala Sekolah<div class="sp"></div><div class="nm">${esc(st.Nama_Kepala_Sekolah || '.......................................')}</div><div>NIP. ${esc(st.NIP_Kepala_Sekolah || '-')}</div></td><td></td>
      <td>${P.titi(o.titi)}<br>Wali Kelas<div class="sp"></div><div class="nm">${esc(r?.Nama_Guru_Kelas || '.......................................')}</div><div>NIP. ${esc(r?.NIP_Guru_Kelas || '-')}</div></td></tr></table></div></div>`;
  }
};
function cetakOpts() {
  return {
    doc: ui('cetak', 'doc', S.ctx.semester === '2' ? 'akhir2' : 'akhir1'), siswa: ui('cetak', 'siswa', 'all'),
    titi: ui('cetak', 'titi_' + S.ctx.semester, ''), ttd: ui('cetak', 'ttd', S.setting.TTD_Ortu || 'garis'), kertas: ui('cetak', 'kertas', S.setting.Kertas_Default || 'A4'),
    hideEmpty: ui('cetak', 'hide', true), format: ui('cetak', 'format', 'bundel'), zoom: ui('cetak', 'zoom', 70)
  };
}
function defaultTiti(doc) { return doc === 'ts' ? S.setting.Titi_Mangsa_TS : doc === 'sampul' ? rombel()?.Titi_Mangsa_Awal_Masuk : S.setting.Titi_Mangsa_Akhir; }
/** Rakit dokumen dari data (bukan VLOOKUP antar-sheet). */
function buildDoc(docId, o = {}) {
  const base = cetakOpts();
  o = Object.assign({}, base, o, { doc: docId });
  o.titi = o.titi || defaultTiti(docId) || todayISO();
  const d = DOCS.find(x => x.id === docId), land = docId === 'leger' || docId === 'piagam';
  let pages = '', label = '';
  if (docId === 'leger') { pages = TPL.leger(o); label = 'Leger ' + rombelLabel(rombel()); }
  else if (docId === 'piagam') {
    const pl = piagamList(10).filter(p => !o.posisi || o.posisi.includes(p.pos));
    pages = pl.map(p => TPL.piagam(p, o)).join(''); label = pl.map(p => p.r.s.Nama_Siswa).join(', ');
    if (!pl.length) pages = `<div class="page c"><p style="margin-top:40mm">Belum ada peringkat. Isi nilai terlebih dahulu.</p></div>`;
  } else {
    const ids = o.siswaIds || (o.siswa === 'all' ? siswaAktif().map(s => s.ID_Siswa) : [o.siswa]);
    const list = ids.map(siswaById).filter(Boolean);
    const fn = docId === 'akhir1' || docId === 'akhir2' ? TPL.akhir : TPL[docId];
    pages = list.map(s => fn(s, o)).join('');
    label = o.siswa === 'all' && !o.siswaIds ? 'Semua siswa' : list.map(s => s.Nama_Siswa).join(', ');
    if (!list.length) pages = `<div class="page c"><p style="margin-top:40mm">Belum ada siswa.</p></div>`;
  }
  const title = `${d.label} - ${rombelLabel(rombel())} - Smt ${S.ctx.semester}`;
  return { html: `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${esc(title)}</title>${printCss(o.kertas, land)}</head><body>${pages}</body></html>`, title, label, doc: d };
}
/** Cetak lewat iframe tersembunyi (CSS terisolasi); cadangan: window.print() area khusus. */
function printDoc(built) {
  const fr = $('#printFrame');
  const fallback = () => {
    let area = $('#printArea'); if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
    const m = built.html.match(/<head>([\s\S]*)<\/head><body>([\s\S]*)<\/body>/);
    area.innerHTML = m ? m[1].replace(/<title>[\s\S]*?<\/title>|<meta[^>]*>/g, '') + m[2] : built.html;
    document.body.classList.add('printing');
    setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing'); area.innerHTML = ''; }, 500); }, 60);
  };
  try {
    fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { fallback(); } fr.onload = null; };
    fr.srcdoc = built.html.replace('</body>', '<' + '!-- ' + Date.now() + ' --' + '></body>');
  } catch (e) { fallback(); }
}

/* ===================== 16. PUSAT CETAK ===================== */
RENDER.cetak = el => {
  const o = cetakOpts(), d = DOCS.find(x => x.id === o.doc) || DOCS[2], w = isWaliOf();
  const semMismatch = d.sem && d.sem !== S.ctx.semester;
  const list = siswaAktif();
  if (o.siswa !== 'all' && !list.some(s => s.ID_Siswa === o.siswa)) { o.siswa = 'all'; setUi('cetak', 'siswa', 'all'); }
  const titiVal = o.titi || defaultTiti(d.id) || todayISO();
  const riwayat = (S.rd?.cetak || []).slice().sort((a, b) => String(b.Waktu).localeCompare(a.Waktu)).slice(0, 15);
  el.innerHTML = `<div class="grid g-cetak">
    <div class="card"><div class="card-h"><h2>Pilih Dokumen</h2><span class="small muted">${DOCS.length} jenis</span></div><div class="card-b stack" style="gap:10px">
      ${DOCS.map(x => `<button class="doc-item ${x.id === d.id ? 'on' : ''}" data-doc="${x.id}" aria-pressed="${x.id === d.id}"><span class="doc-ic">${ic(x.icon)}</span><span class="grow"><b>${x.label}${x.arsip ? ' <span class="badge" style="font-size:11px">Arsip</span>' : ''}</b><span>${x.sub}</span></span>${x.id === d.id ? ic('checkc') : ''}</button>`).join('')}</div></div>
    <div class="card"><div class="card-h"><h2>Opsi Cetak</h2><span class="badge blue">${esc(o.kertas)} ${d.id === 'leger' || d.id === 'piagam' ? 'Lanskap' : 'Potret'}</span></div><div class="card-b stack">
      <div class="field"><span class="label">Rombel</span><div class="input" style="background:var(--surface-3)">${esc(rombelLabel(rombel(), true))}</div></div>
      ${d.per ? `<div class="field"><label class="label" for="cSiswa">Siswa</label><select class="select" id="cSiswa">${opt('all', `Semua siswa (${list.length})`, o.siswa)}${list.map(s => opt(s.ID_Siswa, `${s.No_Presensi || ''}. ${s.Nama_Siswa}`, o.siswa)).join('')}</select></div>` : ''}
      <div class="field"><label class="label" for="cTiti">Titi Mangsa</label><input class="input" type="date" id="cTiti" value="${esc(titiVal)}"><span class="hint">${esc(S.setting.Tempat_Titi_Mangsa || 'Tangerang')}, ${esc(tglID(titiVal))}</span></div>
      ${['akhir1', 'akhir2', 'ts', 'induk'].includes(d.id) ? `<div class="field"><label class="label" for="cTtd">Penanda Tangan Orang Tua</label><select class="select" id="cTtd">${[['garis', 'Garis titik-titik'], ['ayah', 'Nama Ayah'], ['ibu', 'Nama Ibu'], ['wali', 'Nama Wali']].map(x => opt(x[0], x[1], o.ttd)).join('')}</select></div>` : ''}
      <div class="field"><span class="label">Ukuran Kertas</span><div class="seg" role="radiogroup">${['A4', 'F4'].map(k => `<button type="button" class="${o.kertas === k ? 'on' : ''}" data-kertas="${k}" style="flex:1">${k}</button>`).join('')}</div></div>
      <label class="switch"><input type="checkbox" id="cHide" ${o.hideEmpty ? 'checked' : ''}><span class="tr"></span>Sembunyikan mapel tanpa nilai</label>
      ${d.per ? `<div class="field"><span class="label">Format arsip Drive</span><label class="chk"><input type="radio" name="cFmt" value="per" ${o.format === 'per' ? 'checked' : ''}> PDF per siswa</label><label class="chk"><input type="radio" name="cFmt" value="bundel" ${o.format === 'bundel' ? 'checked' : ''}> Satu bundel per rombel</label></div>` : ''}
      ${semMismatch ? `<div class="notice warn">${ic('warn')}<div>Dokumen ini memakai data Semester ${d.sem}. <button class="link" id="cSwitchSem">Pindah ke Semester ${d.sem}</button></div></div>` : ''}
      <button class="btn btn-primary btn-block" id="cPrint" ${semMismatch ? 'disabled' : ''}>${ic('printer', 'sm')} Cetak / Simpan PDF</button>
      ${w && !isKepsek() ? `<button class="btn btn-outline btn-block" id="cDrive" ${semMismatch ? 'disabled' : ''}>${ic('cloud', 'sm')} Arsipkan PDF ke Google Drive</button>` : ''}
      <p class="xs muted">Cetak/Simpan PDF memakai dialog cetak browser (tata letak paling presisi). Arsip Drive menyimpan PDF ke folder ${esc(String(rombel()?.Tahun_Pelajaran || '').replace('/', '-'))}/Kelas-${esc(rombel()?.Kelas)}-${esc(rombel()?.Nama_Kelas)}/Semester-${S.ctx.semester}.</p>
    </div></div>
    <div class="card"><div class="card-h"><h2>Pratinjau Dokumen</h2><div class="row gap-sm"><span class="badge" id="cPages"></span><button class="btn btn-icon" id="zOut" aria-label="Perkecil">${ic('minus')}</button><span class="small bold tnum" id="zVal">${o.zoom}%</span><button class="btn btn-icon" id="zIn" aria-label="Perbesar">${ic('plus')}</button><button class="btn btn-icon show-sm" id="cFull" aria-label="Pratinjau layar penuh">${ic('eye')}</button></div></div>
      <div class="card-b"><div class="doc-preview"><iframe id="cPrev" title="Pratinjau dokumen"></iframe></div>${d.per && o.siswa === 'all' && list.length > 1 ? `<p class="xs muted mt-2">Pratinjau menampilkan siswa pertama. Cetak & arsip memuat ${list.length} siswa.</p>` : ''}</div></div>
  </div>
  <div class="card mt-4"><div class="card-h"><div><h2>Riwayat Cetak</h2><p class="small muted">Dokumen yang dicetak atau diarsipkan ke Google Drive sekolah</p></div></div>
    <div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Dokumen</th><th class="hide-sm">Siswa</th><th>Oleh</th><th>Waktu</th><th class="r">Google Drive</th></tr></thead><tbody>
    ${riwayat.map(c => `<tr><td class="cell-name">${esc(c.Dokumen)}</td><td class="hide-sm small truncate" style="max-width:260px" title="${esc(c.Siswa)}">${esc(c.Siswa)}</td><td class="muted">${esc(c.Dicetak_Oleh || '-')}</td><td class="nowrap">${esc(waktuID(c.Waktu))}</td><td class="r">${/^https?:/.test(c.Tautan_PDF || '') ? `<button class="link" data-drive="${esc(c.Tautan_PDF)}" data-dn="${esc(c.Dokumen)}">${ic('ext', 'sm')} Buka di Drive</button>` : '<span class="small muted">Cetak browser</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="center muted">Belum ada riwayat cetak.</td></tr>'}
    </tbody></table></div></div></div>`;
  const preview = () => {
    const oo = cetakOpts(); const built = buildDoc(d.id, d.per && oo.siswa === 'all' && list.length ? { siswaIds: [list[0].ID_Siswa] } : {});
    const fr = $('#cPrev', el);
    fr.onload = () => { try { const doc = fr.contentDocument; doc.body.style.zoom = (ui('cetak', 'zoom', 70) / 100); $('#cPages', el).textContent = doc.querySelectorAll('.page').length + ' hal.'; } catch (e) { } };
    fr.srcdoc = built.html;
  };
  preview();
  el.onclick = e => { const x = e.target.closest('[data-doc]'); if (x) { setUi('cetak', 'doc', x.dataset.doc); RENDER.cetak(el); } const k = e.target.closest('[data-kertas]'); if (k) { setUi('cetak', 'kertas', k.dataset.kertas); RENDER.cetak(el); } const dv = e.target.closest('[data-drive]'); if (dv) previewDrive(dv.dataset.drive, dv.dataset.dn); };
  const cs = $('#cSiswa', el); if (cs) cs.onchange = e => { setUi('cetak', 'siswa', e.target.value); preview(); };
  $('#cTiti', el).onchange = e => { setUi('cetak', 'titi_' + S.ctx.semester, e.target.value); RENDER.cetak(el); };
  const ct = $('#cTtd', el); if (ct) ct.onchange = e => { setUi('cetak', 'ttd', e.target.value); preview(); };
  $('#cHide', el).onchange = e => { setUi('cetak', 'hide', e.target.checked); preview(); };
  $$('input[name=cFmt]', el).forEach(r => r.onchange = () => setUi('cetak', 'format', r.value));
  const zoom = dz => { const z = Math.max(40, Math.min(150, ui('cetak', 'zoom', 70) + dz)); setUi('cetak', 'zoom', z); $('#zVal', el).textContent = z + '%'; try { $('#cPrev', el).contentDocument.body.style.zoom = z / 100; } catch (e) { } };
  $('#zIn', el).onclick = () => zoom(10); $('#zOut', el).onclick = () => zoom(-10);
  $('#cFull', el).onclick = () => { const b = buildDoc(d.id, d.per && cetakOpts().siswa === 'all' && list.length ? { siswaIds: [list[0].ID_Siswa] } : {}); const m = openModal({ title: esc(d.label), size: 'xl', body: `<div class="doc-preview"><iframe id="mPrev" title="Pratinjau" style="height:70vh"></iframe></div>`, foot: `<button class="btn btn-outline" data-close>Tutup</button><button class="btn btn-primary" id="mPrint">${ic('printer', 'sm')} Cetak</button>` }); const f = $('#mPrev', m.el); f.onload = () => { try { f.contentDocument.body.style.zoom = .5; } catch (e) { } }; f.srcdoc = b.html; $('#mPrint', m.el).onclick = () => $('#cPrint', el).click(); };
  const sw = $('#cSwitchSem', el); if (sw) sw.onclick = () => setCtx({ semester: d.sem });
  $('#cPrint', el).onclick = () => {
    const built = buildDoc(d.id);
    printDoc(built);
    commit('logCetak', { Dokumen: d.label, ID_Rombel: S.ctx.rombelId, Siswa: built.label.slice(0, 280), Semester: S.ctx.semester, Tautan_PDF: 'Cetak browser' }, null, { render: false });
  };
  const dr = $('#cDrive', el); if (dr) dr.onclick = () => arsipDrive(d);
};
function previewDrive(url, name) {
  const id = (String(url).match(/\/d\/([A-Za-z0-9_-]+)/) || [])[1];
  openModal({ title: esc(name || 'Dokumen'), size: 'xl', body: id ? `<div class="doc-preview"><iframe src="https:\/\/drive.google.com/file/d/${esc(id)}/preview" title="Pratinjau PDF" style="height:70vh" allow="autoplay"></iframe></div><p class="xs muted mt-2">Jika pratinjau tidak tampil, pastikan Anda masuk dengan akun Google yang memiliki akses ke folder arsip.</p>` : '<p>Tautan tidak valid.</p>',
    foot: `<button class="btn btn-outline" data-close>Tutup</button><a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener">${ic('ext', 'sm')} Buka di Drive</a>` });
}
async function arsipDrive(d) {
  const o = cetakOpts(), list = d.per ? (o.siswa === 'all' ? siswaAktif() : [siswaById(o.siswa)]).filter(Boolean) : [null];
  const per = d.per && o.format === 'per';
  const jobs = [];
  if (!d.per) jobs.push({ ids: null, name: `${d.label} ${rombelLabel(rombel())} Smt${S.ctx.semester}` });
  else if (per) list.forEach(s => jobs.push({ ids: [s.ID_Siswa], name: `${d.label} - ${s.No_Presensi || ''} ${s.Nama_Siswa}` }));
  else for (let i = 0; i < list.length; i += 30) jobs.push({ ids: list.slice(i, i + 30).map(s => s.ID_Siswa), name: `${d.label} ${rombelLabel(rombel())} Smt${S.ctx.semester}${list.length > 30 ? ' bagian ' + (i / 30 + 1) : ''}` });
  if (!(await confirmBox(`Buat <b>${jobs.length} file PDF</b> di Google Drive untuk ${esc(d.label)}? Proses berjalan bertahap agar tidak melewati batas 6 menit Apps Script.`, { ok: 'Buat PDF' }))) return;
  let stop = false, done = 0;
  const m = openModal({ title: 'Mengarsipkan ke Google Drive', dismissible: false, body: `<div class="stack"><div class="row between small"><span id="aMsg">Menyiapkan…</span><b id="aCnt">0/${jobs.length}</b></div><div class="prog teal"><i id="aBar" style="width:0%"></i></div><ul class="small" id="aLog" style="max-height:200px;overflow:auto;padding-left:18px;margin:0"></ul></div>`, foot: `<button class="btn btn-outline" id="aStop">Hentikan</button>` });
  $('#aStop', m.el).onclick = () => { stop = true; m.close(); };
  for (const j of jobs) {
    if (stop) break;
    $('#aMsg', m.el) && ($('#aMsg', m.el).textContent = 'Memproses: ' + j.name);
    try {
      const built = buildDoc(d.id, j.ids ? { siswaIds: j.ids } : {});
      const r = await api('pdf.buat', { dokumen: d.label, rombelId: S.ctx.rombelId, semester: S.ctx.semester, html: built.html, fileName: j.name, siswaLabel: built.label.slice(0, 280) });
      S.rd.cetak.push({ Dokumen: d.label, Siswa: built.label.slice(0, 280), Tautan_PDF: r.url, Dicetak_Oleh: S.user.Nama_Lengkap || S.user.Username, Waktu: new Date().toISOString().slice(0, 19), Semester: S.ctx.semester });
      done++;
      $('#aLog', m.el) && $('#aLog', m.el).insertAdjacentHTML('beforeend', `<li>✔ ${esc(r.name)}</li>`);
    } catch (e) { $('#aLog', m.el) && $('#aLog', m.el).insertAdjacentHTML('beforeend', `<li style="color:var(--danger-ink)">✖ ${esc(j.name)}: ${esc(e.message)}</li>`); if (e.code === 'AUTH') break; }
    if ($('#aCnt', m.el)) { $('#aCnt', m.el).textContent = `${done}/${jobs.length}`; $('#aBar', m.el).style.width = pct(done, jobs.length) + '%'; }
  }
  if (!stop) { $('#aMsg', m.el).textContent = 'Selesai.'; $('#aStop', m.el).textContent = 'Tutup'; $('#aStop', m.el).onclick = () => m.close(); }
  touch(); persistLocal(); toast(`${done} PDF tersimpan di Google Drive.`, done ? 'success' : 'warn');
  if (S.page === 'cetak') RENDER.cetak($('#page-cetak'));
}


/* ===================== 17. PENGATURAN (Admin) ===================== */
const SET_MENU = [
  ['profil', 'Profil Sekolah', 'building'], ['rombel', 'Rombel & Guru Kelas', 'users'], ['tahun', 'Tahun Pelajaran & Semester', 'cal2'],
  ['mapel', 'Mata Pelajaran', 'book'], ['kktp', 'KKTP & Predikat', 'listcheck'], ['ekskul', 'Ekstrakurikuler', 'star'],
  ['dpl', 'Master DPL', 'grid'], ['kop', 'Kop & Tanda Tangan', 'stamp'], ['login', 'Tampilan Login', 'image'], ['migrasi', 'Migrasi & Sinkronisasi', 'merge'], ['data', 'Data Contoh & Info', 'db']
];
RENDER.pengaturan = el => {
  if (!isAdmin()) { el.innerHTML = `<div class="card">${emptyState('lock', 'Khusus Admin', 'Halaman ini hanya untuk Admin/Operator.')}</div>`; return; }
  const sec = ui('set', 'sec', 'profil');
  el.innerHTML = `<div class="grid g-set"><div class="card"><div class="card-b side-menu" style="padding:10px">${SET_MENU.map(([k, l, i]) => `<button class="${sec === k ? 'on' : ''}" data-sec="${k}">${ic(i)}${l}</button>`).join('')}</div></div><div class="card" id="setBody"></div></div>`;
  $$('[data-sec]', el).forEach(b => b.onclick = () => { setUi('set', 'sec', b.dataset.sec); RENDER.pengaturan(el); });
  ({ profil: setProfil, rombel: setRombel, tahun: setTahun, mapel: setMapel, kktp: setKktp, ekskul: setEkskul, dpl: setDpl, kop: setKop, login: setLogin, migrasi: setMigrasi, data: setData })[sec]($('#setBody', el));
};
/** Form key-value generik dengan bilah simpan (deteksi perubahan). */
function kvForm(box, { title, desc, badge = '', fields, target = 'setting', src = S.setting, extra = '' }) {
  box.innerHTML = `<div class="card-h"><div><h2>${title}</h2><p class="small muted mt-1">${desc}</p></div>${badge}</div>
    <div class="card-b"><form class="form-grid c2" id="kvF" novalidate>${fields.map(f => f.sec ? `<div class="form-sec">${f.sec}</div>` : fieldHTML(Object.assign({ value: src[f.name] ?? '' }, f))).join('')}</form>${extra}</div>
    <div class="card-f" style="justify-content:space-between"><span class="small muted row gap-sm" id="kvDirty"></span><div class="row"><button class="btn btn-outline" id="kvCancel">Batal</button><button class="btn btn-primary" id="kvSave">${ic('save', 'sm')} Simpan Perubahan</button></div></div>`;
  const form = $('#kvF', box);
  const dirty = () => $$('[name]', form).some(i => String(i.value) !== String(src[i.name] ?? ''));
  form.addEventListener('input', () => { $('#kvDirty', box).innerHTML = dirty() ? `<span style="width:8px;height:8px;border-radius:50%;background:var(--warning);display:inline-block"></span> Ada perubahan yang belum disimpan` : ''; });
  $('#kvCancel', box).onclick = () => RENDER.pengaturan($('#page-pengaturan'));
  $('#kvSave', box).onclick = () => {
    const f = readForm(form); if (!f) return;
    const ch = {}; Object.keys(f).forEach(k => { if (String(f[k]) !== String(src[k] ?? '')) ch[k] = f[k]; });
    if (!Object.keys(ch).length) return toast('Tidak ada perubahan.', 'info');
    commit(target, ch, target, { render: false }); renderShell(); $('#kvDirty', box).innerHTML = ''; toast('Pengaturan disimpan.');
  };
}
function setProfil(box) {
  kvForm(box, { title: 'Profil Sekolah', desc: 'Informasi resmi sekolah yang tampil di sampul rapor, kop, dan leger.', badge: '<span class="badge green">Identitas</span>', fields: [
    { name: 'Nama_Sekolah', label: 'Nama Sekolah', req: true, cls: 'span2' }, { name: 'NPSN', label: 'NPSN', attrs: 'inputmode="numeric"' }, { name: 'NSS', label: 'NSS' },
    { name: 'No_Telepon', label: 'No. Telepon' }, { name: 'Kode_Pos', label: 'Kode Pos', attrs: 'inputmode="numeric"' }, { name: 'Alamat', label: 'Alamat', cls: 'span2' },
    { name: 'Desa', label: 'Desa/Kelurahan' }, { name: 'Kecamatan', label: 'Kecamatan' }, { name: 'Kabupaten', label: 'Kabupaten/Kota' }, { name: 'Provinsi', label: 'Provinsi' },
    { name: 'Website', label: 'Website', type: 'url' }, { name: 'Email', label: 'E-mail', type: 'email' },
    { sec: 'Penanggung Jawab Satuan Pendidikan' }, { name: 'Nama_Kepala_Sekolah', label: 'Nama Kepala Sekolah' }, { name: 'NIP_Kepala_Sekolah', label: 'NIP Kepala Sekolah' }] });
}
function setTahun(box) {
  kvForm(box, { title: 'Tahun Pelajaran & Semester', desc: 'Tahun & semester aktif menjadi bawaan saat guru masuk. Titi mangsa dipakai pada tanda tangan dokumen.', fields: [
    { name: 'Tahun_Pelajaran', label: 'Tahun Pelajaran aktif', req: true, attrs: 'pattern="\\d{4}/\\d{4}" placeholder="2026/2027"', err: 'Format: 2026/2027' },
    { name: 'Semester_Aktif', label: 'Semester aktif', opts: [['1', '1 (Ganjil)'], ['2', '2 (Genap)']] },
    { name: 'Tempat_Titi_Mangsa', label: 'Tempat titi mangsa', hint: 'mis. Tangerang' }, { name: 'Titi_Mangsa_TS', label: 'Titi mangsa Tengah Semester', type: 'date' },
    { name: 'Titi_Mangsa_Akhir', label: 'Titi mangsa Akhir Semester', type: 'date' }] });
}
function setKktp(box) {
  const k = S.kktp;
  kvForm(box, { title: 'KKTP & Predikat', desc: 'Mode KKTP Tunggal memakai satu KKM; mode Multi memakai KKTP per mapel (kolom KKTP di Mata Pelajaran).', target: 'kktp', src: k, fields: [
    { name: 'Mode', label: 'Mode KKTP', opts: [['Tunggal', 'KKM Tunggal'], ['Multi', 'Multi KKM (per mapel)']] }, { name: 'KKM_Tunggal', label: 'KKM Tunggal', type: 'number', attrs: 'min="0" max="100"' },
    { sec: 'Interval predikat intrakurikuler (nilai minimal)' }, { name: 'Batas_A', label: 'A mulai', type: 'number', attrs: 'min="0" max="100"' }, { name: 'Batas_B', label: 'B mulai', type: 'number', attrs: 'min="0" max="100"' },
    { name: 'Batas_C', label: 'C mulai', type: 'number', attrs: 'min="0" max="100"', hint: 'Di bawah batas C = predikat D' },
    { sec: 'Kata predikat (Rapor Tengah Semester)' }, { name: 'Kata_A', label: 'Kata A' }, { name: 'Kata_B', label: 'Kata B' }, { name: 'Kata_C', label: 'Kata C' }, { name: 'Kata_D', label: 'Kata D' },
    { sec: 'Konversi kokurikuler (nilai minimal)' }, { name: 'Batas_M', label: 'M · Mahir mulai', type: 'number', attrs: 'min="0" max="100"' }, { name: 'Batas_Cakap', label: 'C · Cakap mulai', type: 'number', attrs: 'min="0" max="100"' },
    { name: 'Batas_Berkembang', label: 'B · Berkembang mulai', type: 'number', attrs: 'min="0" max="100"', hint: 'Di bawahnya = BB' }] });
}
function setKop(box) {
  kvForm(box, { title: 'Kop & Tanda Tangan', desc: 'Pengaturan tampilan dokumen cetak. Jawaban atas “pertanyaan terbuka” PRD dapat diatur di sini.', fields: [
    { name: 'Kop_Pemerintah', label: 'Baris kop 1', hint: 'mis. PEMERINTAH KABUPATEN TANGERANG' }, { name: 'Kop_Dinas', label: 'Baris kop 2', hint: 'mis. DINAS PENDIDIKAN' },
    { sec: 'Format cetak' },
    { name: 'TTD_Ortu', label: 'Tanda tangan orang tua (bawaan)', opts: [['garis', 'Garis titik-titik'], ['ayah', 'Nama Ayah'], ['ibu', 'Nama Ibu'], ['wali', 'Nama Wali']] },
    { name: 'Kertas_Default', label: 'Ukuran kertas bawaan', opts: [['A4', 'A4 (210 × 297 mm)'], ['F4', 'F4 (215 × 330 mm)']] },
    { name: 'Cetak_Seni', label: 'Baris Seni di rapor', opts: [['dipilih', 'Hanya seni yang dipilih siswa'], ['semua', 'Kelima baris seni seperti Excel']] },
    { name: 'Cetak_Peringkat', label: 'Tampilkan peringkat di catatan', opts: [['Ya', 'Ya'], ['Tidak', 'Tidak']] },
    { name: 'Teks_Kokurikuler', label: 'Teks deskripsi kokurikuler', opts: [['subdimensi', 'Nama subdimensi'], ['deskriptor', 'Deskriptor DPL sesuai capaian']] },
    { name: 'Bagikan_PDF', label: 'PDF di Drive dapat dibuka via tautan', opts: [['Tidak', 'Tidak (privat)'], ['Ya', 'Ya (siapa pun dengan tautan)']] },
    { sec: 'Frasa keputusan (Rapor Semester 2)' }, { name: 'Frasa_Naik', label: 'Naik', hint: '{kelas_berikut} → II (Dua)' }, { name: 'Frasa_Tinggal', label: 'Tinggal', hint: '{kelas} → I (Satu)' },
    { name: 'Frasa_Lulus', label: 'Lulus (Kelas VI)' }, { name: 'Frasa_Tidak_Lulus', label: 'Tidak lulus (Kelas VI)' },
    { sec: 'Piagam penghargaan' }, { name: 'Format_Nomor_Piagam', label: 'Format nomor surat', hint: '{no} {bulan} {tahun} diganti otomatis', cls: 'span2' },
    { name: 'Kalimat_Piagam', label: 'Kalimat motivasi', type: 'textarea', rows: 2, cls: 'span2' }],
  extra: `<div class="form-sec mt-4">Logo kop</div><div class="grid g2 mt-3">${['Logo_Kiri', 'Logo_Kanan'].map(k => `<div class="panel row"><div style="width:64px;height:64px;border-radius:10px;background:var(--surface);border:1px solid var(--border);display:grid;place-items:center;overflow:hidden">${S.setting[k] ? `<img src="${esc(S.setting[k])}" alt="" style="max-width:100%;max-height:100%">` : ic('image', 'lg')}</div><div class="grow"><b>${k === 'Logo_Kiri' ? 'Logo kiri (pemerintah/sekolah)' : 'Logo kanan (opsional)'}</b><div class="xs muted">PNG/JPG, otomatis diperkecil.</div></div><label class="btn btn-outline btn-sm">${ic('upload', 'sm')} Unggah<input type="file" accept="image/png,image/jpeg,image/webp" data-logo="${k}" class="sr-only"></label>${S.setting[k] ? `<button class="btn btn-icon danger" data-logodel="${k}" aria-label="Hapus logo">${ic('trash')}</button>` : ''}</div>`).join('')}</div>` });
  box.addEventListener('change', async e => {
    const inp = e.target.closest('[data-logo]'); if (!inp || !inp.files[0]) return;
    try {
      const url = await resizeImage(inp.files[0], 220);
      await api('logo.unggah', { slot: inp.dataset.logo, dataUrl: url });
      S.setting[inp.dataset.logo] = url; persistLocal(); renderShell(); setKop(box); toast('Logo diunggah.');
    } catch (err) { toast(err.message, 'error'); }
  });
  box.addEventListener('click', e => { const b = e.target.closest('[data-logodel]'); if (b) { commit('setting', { [b.dataset.logodel]: '' }, 'setting', { render: false }); renderShell(); setKop(box); } });
}
/* ---------- Tampilan Login: wallpaper + opacity/blur (Admin) ---------- */
function setLogin(box) {
  const st = S.setting, url0 = st.Wallpaper_URL || '';
  const op0 = num(st.Wallpaper_Opacity) === null ? 35 : num(st.Wallpaper_Opacity), bl0 = num(st.Wallpaper_Blur) || 0;
  const f = { url: url0, op: op0, bl: bl0 };
  box.innerHTML = `<div class="card-h"><div><h2>Tampilan Login</h2><p class="small muted mt-1">Gambar latar layar masuk. Atur tingkat kejelasan (opacity) agar formulir tetap mudah dibaca.</p></div></div>
  <div class="card-b"><div class="grid g-wp">
    <div class="stack">
      <div class="panel stack">
        <b>Gambar latar</b>
        <div class="row wrap" style="gap:8px">
          <label class="btn btn-primary btn-sm">${ic('upload', 'sm')} Unggah gambar<input type="file" accept="image/png,image/jpeg,image/webp" id="wpFile" class="sr-only"></label>
          <button class="btn btn-outline btn-sm danger" id="wpDel" ${url0 ? '' : 'disabled'}>${ic('trash', 'sm')} Hapus</button>
        </div>
        <div class="xs muted">JPG/PNG/WebP. Otomatis diperkecil ke lebar ±1600 px lalu disimpan di folder Drive <i>Aset</i> (dapat dibuka publik baca-saja karena tampil sebelum login).</div>
        ${fieldHTML({ name: 'wpUrl', label: 'atau tempel URL gambar publik (https)', value: url0, type: 'url', attrs: 'placeholder="https:\/\/…" inputmode="url"' })}
      </div>
      <div class="panel stack">
        <div class="row between"><label class="label" for="wpOp">Opacity wallpaper</label><b id="wpOpV">${op0}%</b></div>
        <input type="range" id="wpOp" min="0" max="100" step="5" value="${op0}" aria-describedby="wpOpH">
        <div class="xs muted" id="wpOpH">0% = tidak terlihat · 100% = penuh. Disarankan 25–50%.</div>
        <div class="row between mt-2"><label class="label" for="wpBl">Blur</label><b id="wpBlV">${bl0} px</b></div>
        <input type="range" id="wpBl" min="0" max="12" step="1" value="${bl0}">
      </div>
      <div class="row" style="gap:8px"><button class="btn btn-primary" id="wpSave" disabled>${ic('save', 'sm')} Simpan tampilan</button><span class="xs muted" id="wpState"></span></div>
    </div>
    <div><div class="label mb-1">Pratinjau langsung</div><div class="wp-prev" id="wpPrev"><div class="wp-prev-art"><span></span><span></span><span></span></div><div class="wp-prev-card"><b>Masuk</b><i></i><i></i><em></em></div></div></div>
  </div></div>`;
  const prev = $('#wpPrev', box), dirty = () => f.op !== op0 || f.bl !== bl0 || f.url !== url0;
  const sync = () => { setWallpaper(prev, { url: f.url, opacity: f.op, blur: f.bl }); $('#wpOpV', box).textContent = f.op + '%'; $('#wpBlV', box).textContent = f.bl + ' px'; $('#wpSave', box).disabled = !dirty(); $('#wpState', box).textContent = dirty() ? 'Ada perubahan belum disimpan.' : ''; };
  sync();
  $('#wpOp', box).oninput = e => { f.op = +e.target.value; sync(); };
  $('#wpBl', box).oninput = e => { f.bl = +e.target.value; sync(); };
  $('[name="wpUrl"]', box).oninput = debounce(e => { const v = e.target.value.trim(); if (!v || /^https:/.test(v)) { f.url = v; sync(); } }, 300);
  $('#wpSave', box).onclick = () => {
    const ch = { Wallpaper_Opacity: String(f.op), Wallpaper_Blur: String(f.bl) };
    if (f.url !== url0) Object.assign(ch, { Wallpaper_URL: f.url, Wallpaper_File_ID: '' });
    if (commit('setting', ch, 'setting', { render: false })) { setLogin(box); toast('Tampilan login disimpan.'); }
  };
  $('#wpDel', box).onclick = () => confirmBox('Hapus wallpaper layar login?', { ok: 'Hapus', danger: true }).then(async ok => {
    if (!ok) return;
    try { await api('wallpaper.unggah', { dataUrl: '__HAPUS__' }); Object.assign(S.setting, { Wallpaper_URL: '', Wallpaper_File_ID: '' }); persistLocal(); setLogin(box); toast('Wallpaper dihapus.'); }
    catch (err) { toast(err.message, 'error'); }
  });
  $('#wpFile', box).onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const lbl = e.target.closest('label'); lbl.classList.add('is-loading');
    try {
      const dataUrl = await resizeWallpaper(file, 1600);
      f.url = dataUrl; sync();
      const r = await api('wallpaper.unggah', { dataUrl });
      Object.assign(S.setting, { Wallpaper_URL: r.url, Wallpaper_File_ID: r.fileId }); persistLocal();
      setLogin(box); toast('Wallpaper diunggah.');
    } catch (err) { toast(err.message, 'error'); f.url = url0; sync(); }
    finally { lbl.classList.remove('is-loading'); }
  };
}
function resizeWallpaper(file, max) {
  return new Promise((res, rej) => {
    if (file.size > 15e6) return rej(new Error('File terlalu besar (maks. 15 MB).'));
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      let q = .82, d = c.toDataURL('image/jpeg', q);
      while (d.length > 1400000 && q > .45) { q -= .1; d = c.toDataURL('image/jpeg', q); }
      res(d);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Gambar tidak dapat dibaca.')); };
    img.src = u;
  });
}
function resizeImage(file, max) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); let u = c.toDataURL('image/png'); if (u.length > 46000) u = c.toDataURL('image/jpeg', .85); if (u.length > 46000) return rej(new Error('Logo terlalu besar setelah diperkecil.')); res(u); }; img.onerror = () => rej(new Error('Gambar tidak dapat dibaca.')); img.src = r.result; };
    r.onerror = () => rej(new Error('Gagal membaca file.')); r.readAsDataURL(file);
  });
}
function setRombel(box) {
  const list = S.rombels.slice().sort((a, b) => String(b.Tahun_Pelajaran).localeCompare(a.Tahun_Pelajaran) || RC.ROMAWI.indexOf(a.Kelas) - RC.ROMAWI.indexOf(b.Kelas) || String(a.Nama_Kelas).localeCompare(b.Nama_Kelas));
  box.innerHTML = `<div class="card-h"><div><h2>Rombel &amp; Guru Kelas</h2><p class="small muted mt-1">Satu rombel = satu kelas pada satu tahun pelajaran (mis. 2026/2027 · Kelas I A).</p></div><button class="btn btn-primary btn-sm" id="rAdd">${ic('plus', 'sm')} Tambah Rombel</button></div>
    <div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tahun</th><th>Rombel</th><th>Fase</th><th>Wali Kelas</th><th class="hide-sm">Akun</th><th class="hide-sm">Awal Masuk</th><th class="r">Aksi</th></tr></thead><tbody>
    ${list.map(r => `<tr><td>${esc(r.Tahun_Pelajaran)}</td><td class="cell-name">${esc(rombelLabel(r))}</td><td><span class="badge teal">Fase ${esc(r.Fase)}</span></td><td>${esc(r.Nama_Guru_Kelas || '-')}<div class="sub">NIP ${esc(r.NIP_Guru_Kelas || '-')}</div></td><td class="hide-sm">${esc(r.Username_Wali || '-')}</td><td class="hide-sm">${esc(tglID(r.Titi_Mangsa_Awal_Masuk) || '-')}</td>
      <td class="r nowrap"><button class="btn btn-icon" data-redit="${esc(r.ID_Rombel)}" aria-label="Ubah">${ic('edit')}</button><button class="btn btn-icon danger" data-rdel="${esc(r.ID_Rombel)}" aria-label="Hapus">${ic('trash')}</button></td></tr>`).join('') || `<tr><td colspan="7">${emptyState('users', 'Belum ada rombel', 'Tambahkan rombel pertama.')}</td></tr>`}</tbody></table></div></div>`;
  $('#rAdd', box).onclick = () => formRombel();
  box.onclick = e => {
    const ed = e.target.closest('[data-redit]'), d = e.target.closest('[data-rdel]');
    if (ed) formRombel(S.rombels.find(r => r.ID_Rombel === ed.dataset.redit));
    if (d) confirmBox('Hapus rombel ini? Rombel yang masih berisi siswa tidak dapat dihapus.', { ok: 'Hapus', danger: true }).then(ok => { if (ok) { commit('hapusRombel', { ID_Rombel: d.dataset.rdel }, null, { render: false }); renderHeroCtx(); setRombel(box); } });
  };
}
function formRombel(r) {
  const isNew = !r; r = r || { Tahun_Pelajaran: S.setting.Tahun_Pelajaran, Kelas: 'I', Nama_Kelas: 'A', Status: 'Aktif' };
  const walis = S.users.filter(u => u.Peran === ROLE.WALI);
  const m = openModal({ title: isNew ? 'Tambah Rombel' : 'Ubah Rombel', size: 'lg', body: `<form class="form-grid c2" id="fR" novalidate>
    ${fieldHTML({ name: 'Tahun_Pelajaran', label: 'Tahun pelajaran', value: r.Tahun_Pelajaran, req: true, attrs: 'pattern="\\d{4}/\\d{4}"' + (isNew ? '' : ' readonly'), err: 'Format 2026/2027' })}
    ${fieldHTML({ name: 'Kelas', label: 'Kelas', value: r.Kelas, opts: RC.ROMAWI.map(k => [k, RC.ejaanKelas(k)]), attrs: isNew ? '' : 'disabled' })}
    ${fieldHTML({ name: 'Nama_Kelas', label: 'Nama kelas paralel', value: r.Nama_Kelas, req: true, attrs: 'maxlength="3"' + (isNew ? '' : ' readonly'), hint: 'A, B, C…' })}
    ${fieldHTML({ name: 'Fase', label: 'Fase', value: r.Fase || RC.faseKelas(r.Kelas), opts: [['A', 'Fase A (Kelas I–II)'], ['B', 'Fase B (Kelas III–IV)'], ['C', 'Fase C (Kelas V–VI)']] })}
    ${fieldHTML({ name: 'Nama_Guru_Kelas', label: 'Nama wali kelas (untuk tanda tangan)', value: r.Nama_Guru_Kelas || '' })}
    ${fieldHTML({ name: 'NIP_Guru_Kelas', label: 'NIP wali kelas', value: r.NIP_Guru_Kelas || '' })}
    ${fieldHTML({ name: 'Username_Wali', label: 'Akun wali kelas', value: r.Username_Wali || '', opts: [['', '— Belum ditentukan —']].concat(walis.map(u => [u.Username, (u.Nama_Lengkap || u.Username) + ' (' + u.Username + ')'])) })}
    ${fieldHTML({ name: 'Titi_Mangsa_Awal_Masuk', label: 'Titi mangsa awal masuk (Sampul)', type: 'date', value: r.Titi_Mangsa_Awal_Masuk || '' })}</form>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="rSave">${ic('save', 'sm')} Simpan</button>` });
  const kel = $('[name=Kelas]', m.el); kel.onchange = () => { $('[name=Fase]', m.el).value = RC.faseKelas(kel.value); };
  $('#rSave', m.el).onclick = () => {
    const f = readForm($('#fR', m.el)); if (!f) return;
    f.Kelas = kel.value; f.Nama_Kelas = f.Nama_Kelas.toUpperCase();
    const id = r.ID_Rombel || (f.Tahun_Pelajaran.slice(0, 4) + '-' + f.Kelas + '-' + f.Nama_Kelas);
    if (isNew && S.rombels.some(x => x.ID_Rombel === id)) return toast('Rombel tersebut sudah ada.', 'warn');
    const p = Object.assign({}, r, f, { ID_Rombel: id, Ejaan_Kelas: RC.EJAAN[f.Kelas], Status: 'Aktif' });
    commit('rombel', p, null, { render: false }); renderHeroCtx(); m.close(); setRombel($('#setBody')); toast('Rombel disimpan.');
    if (!S.ctx.rombelId) setCtx({ tahun: p.Tahun_Pelajaran, rombelId: id });
  };
}
function setMapel(box) {
  const ms = S.mapel.slice().sort((a, b) => (num(a.Urutan) || 99) - (num(b.Urutan) || 99) || a.Kode.localeCompare(b.Kode));
  const multi = S.kktp.Mode === 'Multi';
  box.innerHTML = `<div class="card-h"><div><h2>Mata Pelajaran</h2><p class="small muted mt-1">Urutan cetak mengikuti Excel. Mapel <b>Nonaktif</b> atau fase yang tidak dicentang tidak tampil di rapor. ${multi ? '' : 'Kolom KKTP dipakai bila mode Multi KKM.'}</p></div></div>
    <div class="tbl-wrap"><table class="tbl" id="tMap"><thead><tr><th>Kode</th><th style="min-width:260px">Nama di Rapor</th><th>Singkatan</th><th>Kelompok</th><th class="c">Fase A</th><th class="c">Fase B</th><th class="c">Fase C</th><th class="c">KKTP</th><th class="c">Urutan</th><th class="c">Aktif</th></tr></thead><tbody>
    ${ms.map(m => { const f = String(m.Fase_Aktif || ''); return `<tr data-kode="${esc(m.Kode)}"><td class="small bold nowrap">${esc(m.Kode)}</td><td><input class="input" data-f="Nama_Rapor" value="${esc(m.Nama_Rapor)}" aria-label="Nama ${esc(m.Kode)}"></td><td><input class="input" style="width:110px" data-f="Singkatan" value="${esc(m.Singkatan)}" aria-label="Singkatan ${esc(m.Kode)}"></td><td class="small">${esc(m.Kelompok)}</td>
      ${['A', 'B', 'C'].map(x => `<td class="c"><input type="checkbox" class="chk" style="width:18px;height:18px;accent-color:var(--primary)" data-fase="${x}" ${f.includes(x) ? 'checked' : ''} aria-label="Fase ${x} ${esc(m.Kode)}"></td>`).join('')}
      <td class="c"><input class="input" style="width:70px;text-align:center" type="number" min="0" max="100" data-f="KKTP" value="${esc(m.KKTP)}" aria-label="KKTP ${esc(m.Kode)}"></td><td class="c"><input class="input" style="width:64px;text-align:center" type="number" data-f="Urutan" value="${esc(m.Urutan)}" aria-label="Urutan ${esc(m.Kode)}"></td>
      <td class="c"><label class="switch"><input type="checkbox" data-aktif ${m.Status !== 'Nonaktif' ? 'checked' : ''}><span class="tr"></span><span class="sr-only">Aktif ${esc(m.Kode)}</span></label></td></tr>`; }).join('')}</tbody></table></div>
    <div class="card-f"><button class="btn btn-primary" id="mapSave">${ic('save', 'sm')} Simpan Mata Pelajaran</button></div>`;
  $('#mapSave', box).onclick = () => {
    const rows = [];
    $$('#tMap tbody tr', box).forEach(tr => {
      const m = mapelBy(tr.dataset.kode), o = Object.assign({}, m);
      $$('[data-f]', tr).forEach(i => { o[i.dataset.f] = i.value.trim(); });
      o.Fase_Aktif = $$('[data-fase]:checked', tr).map(c => c.dataset.fase).join(',');
      o.Status = $('[data-aktif]', tr).checked ? 'Aktif' : 'Nonaktif';
      if (JSON.stringify(o) !== JSON.stringify(m)) rows.push(o);
    });
    if (!rows.length) return toast('Tidak ada perubahan.', 'info');
    commit('mapel', { rows }, 'mapel', { render: false }); toast(rows.length + ' mapel diperbarui.');
  };
}
function setEkskul(box) {
  const list = S.ekskul.slice();
  box.innerHTML = `<div class="card-h"><div><h2>Ekstrakurikuler</h2><p class="small muted mt-1">Satu ekskul <b>Wajib</b> (Pramuka) mengisi slot 1; lainnya Pilihan (slot 2–11).</p></div><button class="btn btn-primary btn-sm" id="ekAdd">${ic('plus', 'sm')} Tambah</button></div>
    <div class="tbl-wrap"><table class="tbl" id="tEk"><thead><tr><th>Nama</th><th>Singkatan</th><th>Jenis</th><th class="c">Aktif</th><th class="r"></th></tr></thead><tbody>
    ${list.map(e => `<tr data-id="${esc(e.ID)}"><td><input class="input" data-f="Nama" value="${esc(e.Nama)}" aria-label="Nama ekskul"></td><td><input class="input" style="width:140px" data-f="Singkatan" value="${esc(e.Singkatan)}" aria-label="Singkatan"></td><td><select class="select" data-f="Jenis" style="width:130px">${['Wajib', 'Pilihan'].map(j => opt(j, j, e.Jenis)).join('')}</select></td><td class="c"><label class="switch"><input type="checkbox" data-aktif ${e.Status !== 'Nonaktif' ? 'checked' : ''}><span class="tr"></span><span class="sr-only">Aktif</span></label></td><td class="r"><button class="btn btn-icon danger" data-ekdel="${esc(e.ID)}" aria-label="Hapus">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>
    <div class="card-f"><button class="btn btn-primary" id="ekSave">${ic('save', 'sm')} Simpan</button></div>`;
  $('#ekAdd', box).onclick = () => { commit('ekskul', { rows: [{ ID: uid(), Nama: 'Ekskul Baru', Singkatan: '', Jenis: 'Pilihan', Status: 'Aktif' }] }, null, { render: false }); setEkskul(box); };
  $('#ekSave', box).onclick = () => { const rows = $$('#tEk tbody tr', box).map(tr => ({ ID: tr.dataset.id, Nama: $('[data-f=Nama]', tr).value.trim(), Singkatan: $('[data-f=Singkatan]', tr).value.trim(), Jenis: $('[data-f=Jenis]', tr).value, Status: $('[data-aktif]', tr).checked ? 'Aktif' : 'Nonaktif' })); commit('ekskul', { rows }, 'ekskul', { render: false }); toast('Ekstrakurikuler disimpan.'); };
  box.onclick = e => { const d = e.target.closest('[data-ekdel]'); if (d) confirmBox('Hapus ekskul ini dari master?', { ok: 'Hapus', danger: true }).then(ok => { if (ok) { commit('hapusEkskul', { ID: d.dataset.ekdel }, null, { render: false }); setEkskul(box); } }); };
}
function setDpl(box) {
  const f = ui('set', 'dplFase', 'A');
  const rows = S.dpl.filter(d => d.Fase === f).sort((a, b) => (num(a.Urutan) || 99) - (num(b.Urutan) || 99));
  box.innerHTML = `<div class="card-h"><div><h2>Master DPL — 8 Dimensi Profil Lulusan</h2><p class="small muted mt-1">Dimensi, subdimensi, dan deskriptor Berkembang / Cakap / Mahir per fase. Deskriptor dipakai bila “Teks deskripsi kokurikuler = Deskriptor DPL”.</p></div>
    <div class="seg">${['A', 'B', 'C'].map(x => `<button type="button" class="${x === f ? 'on' : ''}" data-dfase="${x}">Fase ${x}</button>`).join('')}</div></div>
    <div class="card-b">${!rows.length ? `<div class="notice info">${ic('info')}<div>Belum ada deskriptor untuk Fase ${f}. Fase ini otomatis memakai daftar Fase A. <button class="link" id="dplCopy">Salin dari Fase A untuk disesuaikan</button></div></div>` : ''}
    <div class="tbl-wrap mt-3"><table class="tbl" id="tDpl"><thead><tr><th>Dimensi</th><th>Subdimensi</th><th style="min-width:200px">Berkembang</th><th style="min-width:200px">Cakap</th><th style="min-width:200px">Mahir</th></tr></thead><tbody>
    ${rows.map(d => `<tr data-id="${esc(d.ID)}"><td class="small bold" style="min-width:160px">${esc(d.Dimensi)}</td><td><input class="input" data-f="Subdimensi" value="${esc(d.Subdimensi)}" aria-label="Subdimensi"></td>${['Berkembang', 'Cakap', 'Mahir'].map(k => `<td><textarea class="textarea" rows="2" data-f="${k}" aria-label="${k}">${esc(d[k])}</textarea></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div class="card-f"><span class="small muted" style="margin-right:auto">${rows.length} subdimensi</span><button class="btn btn-primary" id="dplSave" ${rows.length ? '' : 'disabled'}>${ic('save', 'sm')} Simpan DPL Fase ${f}</button></div>`;
  $$('[data-dfase]', box).forEach(b => b.onclick = () => { setUi('set', 'dplFase', b.dataset.dfase); setDpl(box); });
  const cp = $('#dplCopy', box); if (cp) cp.onclick = () => { const src = S.dpl.filter(d => d.Fase === 'A'); commit('dpl', { rows: src.map(d => Object.assign({}, d, { ID: 'DPL-' + f + '-' + String(d.ID).replace(/^DPL-A-/, ''), Fase: f })) }, null, { render: false }); setDpl(box); toast(src.length + ' subdimensi disalin ke Fase ' + f + '.'); };
  $('#dplSave', box).onclick = () => { const out = $$('#tDpl tbody tr', box).map(tr => { const d = Object.assign({}, S.dpl.find(x => x.ID === tr.dataset.id)); $$('[data-f]', tr).forEach(i => { d[i.dataset.f] = i.value.trim(); }); return d; }); commit('dpl', { rows: out }, 'dpl', { render: false }); toast('Master DPL Fase ' + f + ' disimpan.'); };
}
function setMigrasi(box) {
  const tables = ['Master_Rombel', 'Master_Siswa', 'Bank_TP', 'Frasa_Deskripsi', 'Nilai_Intrakurikuler', 'Tema_Kokurikuler', 'Nilai_Kokurikuler', 'Rekap_Semester_Siswa', 'Mutasi_Siswa', 'Arsip_Piagam', 'Arsip_Cetak', 'Arsip_P5', 'Users_RBAC', 'Master_Sekolah_Setting', 'Setting_KKTP_Predikat', 'Master_Mapel', 'Master_DPL', 'Master_Ekskul'];
  box.innerHTML = `<div class="card-h"><div><h2>Migrasi &amp; Sinkronisasi Database</h2><p class="small muted mt-1">Salin data dari spreadsheet SiRapor-KO versi lama ke aplikasi ini tanpa mengubah spreadsheet lama.</p></div></div>
    <div class="card-b stack">
      <div class="notice info">${ic('info')}<div><b>Aman diulang.</b> Pencocokan berdasarkan nama kolom &amp; kunci unik (upsert idempoten). Baris dengan kolom <i>Waktu</i> hanya diperbarui bila data lama lebih baru (delta-sync). Pengaturan, mapel, DPL, dan akun di aplikasi ini tidak ditimpa. Jalankan <b>Pindai</b> dulu, lalu <b>Jalankan Migrasi</b>; ulangi sesaat sebelum peralihan untuk menangkap data terbaru.</div></div>
      ${fieldHTML({ name: 'src', label: 'ID atau URL spreadsheet lama', attrs: 'placeholder="https:\/\/docs.google.com/spreadsheets/d/…" id="migSrc"', hint: 'Harus milik akun Google yang sama dengan pemilik aplikasi.' })}
      <div><div class="row between"><span class="label">Tabel</span><label class="chk"><input type="checkbox" id="migAll" checked> Pilih semua</label></div>
      <div class="grid g3 mt-2">${tables.map(t => `<label class="chk"><input type="checkbox" class="migT" value="${t}" checked> ${t.replace(/_/g, ' ')}</label>`).join('')}</div></div>
      <div class="row wrap"><button class="btn btn-outline" id="migScan">${ic('search', 'sm')} Pindai (dry-run)</button><button class="btn btn-primary" id="migRun">${ic('merge', 'sm')} Jalankan Migrasi</button></div>
      <div id="migOut"></div></div>`;
  $('#migAll', box).onchange = e => $$('.migT', box).forEach(c => { c.checked = e.target.checked; });
  const go_ = async dry => {
    const source = $('#migSrc', box).value.trim(); if (!source) return toast('Isi ID/URL spreadsheet lama.', 'warn');
    const tbl = $$('.migT:checked', box).map(c => c.value); if (!tbl.length) return toast('Pilih minimal satu tabel.', 'warn');
    if (!dry && !(await confirmBox('Jalankan migrasi sekarang? Data baru akan ditulis ke database aplikasi ini.', { ok: 'Jalankan' }))) return;
    const out = $('#migOut', box); out.innerHTML = `<div class="row gap-sm small muted">${ic('loader', 'spin')} ${dry ? 'Memindai' : 'Memigrasikan'}… (bisa 1–4 menit untuk data besar)</div>`;
    try {
      const r = await api('migrasi.jalankan', { source, tables: tbl, dryRun: dry });
      out.innerHTML = `<div class="notice ${dry ? 'info' : 'ok'}">${ic(dry ? 'search' : 'checkc')}<div><b>${dry ? 'Hasil pindai (belum ada yang ditulis)' : 'Migrasi selesai'}</b> — sumber: ${esc(r.sumber)}</div></div>
        <div class="tbl-wrap mt-3"><table class="tbl"><thead><tr><th>Tabel</th><th class="c">Baru</th><th class="c">Diperbarui</th><th class="c">Dilewati</th><th>Catatan</th></tr></thead><tbody>${Object.entries(r.laporan).map(([t, x]) => `<tr><td>${esc(t)}</td><td class="c">${x.insert ?? '-'}</td><td class="c">${x.update ?? '-'}</td><td class="c">${x.lewati ?? '-'}</td><td class="small muted">${x.tidakAda ? 'Sheet tidak ada di sumber' : x.tertunda ? 'Tertunda (batas waktu) — jalankan lagi' : ''}</td></tr>`).join('')}</tbody></table></div>`;
      if (!dry) { toast('Migrasi selesai. Memuat ulang data…'); reloadAll(true); }
    } catch (e) { out.innerHTML = `<div class="notice err">${ic('alert')}<div>${esc(e.message)}</div></div>`; }
  };
  $('#migScan', box).onclick = () => go_(true); $('#migRun', box).onclick = () => go_(false);
}
function setData(box) {
  const demo = (S.rd?.siswa || []).filter(s => String(s.ID_Siswa).startsWith('demo-')).length;
  box.innerHTML = `<div class="card-h"><h2>Data Contoh &amp; Info Aplikasi</h2></div><div class="card-b stack">
    <div class="panel row between wrap"><div><b>Data contoh</b><div class="small muted">Setup awal mengisi 4 siswa contoh, nilai, tema, dan rekap di rombel 2026/2027 · I A.</div></div><button class="btn btn-danger btn-sm" id="dDemo">${ic('trash', 'sm')} Hapus data contoh</button></div>
    <div class="panel"><b>Versi</b><div class="small muted">SiRapor-KO SD v${esc(BOOT.version || '')} · Rumus nilai sama dengan Excel (ROUND 0,5 ke atas, sel kosong diabaikan, TP pertama bila kembar).</div></div>
    <div class="panel"><b>Penyimpanan perangkat</b><div class="small muted">Antrean sinkron: ${Q.items.length} perubahan. Cache data rombel di browser membuat aplikasi terbuka instan.</div><button class="btn btn-outline btn-sm mt-2" id="dClear">${ic('refresh', 'sm')} Bersihkan cache &amp; muat ulang</button></div></div>`;
  $('#dDemo', box).onclick = () => confirmBox(`Hapus seluruh data contoh (siswa “demo-…”, nilai, tema, rekap)?${demo ? '' : ' Tidak terdeteksi data contoh di rombel aktif, namun rombel lain akan dicek di server.'}`, { ok: 'Hapus', danger: true }).then(ok => { if (ok) { commit('hapusDemo', {}); toast('Data contoh dihapus.'); } });
  $('#dClear', box).onclick = () => { (SS.get('rd_idx', []) || []).forEach(k => SS.del(k)); SS.del('rd_idx'); reloadAll(); };
}

/* ===================== 18. PENGGUNA & PENUGASAN ===================== */
RENDER.pengguna = el => {
  const q = ui('user', 'q', ''), role = ui('user', 'role', '');
  const list = S.users.filter(u => (!role || u.Peran === role) && (!q || [u.Nama_Lengkap, u.Username, u.NIP].join(' ').toLowerCase().includes(q.toLowerCase())));
  const roleCls = { [ROLE.ADMIN]: 'solid', [ROLE.WALI]: 'teal', [ROLE.GURU]: 'blue', [ROLE.KEPSEK]: 'amber' };
  const tugas = u => u.Peran === ROLE.ADMIN ? 'Akses Penuh' : u.Peran === ROLE.KEPSEK ? 'Mode Pantau' : u.Peran === ROLE.WALI ? (S.rombels.filter(r => String(r.Username_Wali).toLowerCase() === u.Username.toLowerCase()).map(r => 'Wali ' + r.Kelas + ' ' + r.Nama_Kelas + ' (' + r.Tahun_Pelajaran.slice(0, 4) + ')').join(', ') || toks(u.Penugasan_Rombel).join(', ') || '—') : `${toks(u.Penugasan_Mapel).map(k => mapelBy(k)?.Singkatan ? (mapelBy(k).Kelompok === 'Agama' ? 'Agama ' + AGAMA[mapelBy(k).Kode_Agama] : mapelBy(k).Singkatan) : k).join(', ') || '—'} · ${toks(u.Penugasan_Rombel).join(', ') || '—'}`;
  el.innerHTML = `<div class="card"><div class="card-b row wrap between">
    <div class="input-ic" style="min-width:240px;flex:1 1 260px;max-width:420px">${ic('search')}<input class="input" id="uq" placeholder="Cari nama atau username…" value="${esc(q)}" aria-label="Cari pengguna"></div>
    <div class="chips">${[['', 'Semua Peran'], [ROLE.ADMIN, 'Admin'], [ROLE.WALI, 'Wali Kelas'], [ROLE.GURU, 'Guru Mapel'], [ROLE.KEPSEK, 'Kepala Sekolah']].map(([v, l]) => `<button class="chip ${role === v ? 'on' : ''}" data-role="${esc(v)}">${l}</button>`).join('')}</div>
    <button class="btn btn-primary" id="uAdd">${ic('userplus', 'sm')} Tambah Pengguna</button></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Username / NIP</th><th>Peran</th><th class="hide-sm">Penugasan</th><th class="c">Status Aktif</th><th class="r">Aksi</th></tr></thead><tbody>
    ${list.map(u => `<tr><td><div class="row gap-sm"><span class="avatar">${esc(initials(u.Nama_Lengkap || u.Username))}</span><div><div class="cell-name">${esc(u.Nama_Lengkap || '-')}</div><div class="sub">${esc(u.Email || '')}</div></div></div></td>
      <td><div>${esc(u.Username)}</div><div class="sub">NIP. ${esc(u.NIP || '-')}</div></td><td><span class="badge ${roleCls[u.Peran] || ''}">${esc(u.Peran)}</span></td><td class="hide-sm small" style="max-width:260px">${esc(tugas(u))}</td>
      <td class="c"><label class="switch"><input type="checkbox" data-ustat="${esc(u.Username)}" ${u.Status !== 'Nonaktif' ? 'checked' : ''} ${u.Username === S.user.Username ? 'disabled' : ''}><span class="tr"></span><span class="sr-only">Aktif</span></label></td>
      <td class="r nowrap"><button class="btn btn-icon" data-uedit="${esc(u.Username)}" aria-label="Ubah">${ic('edit')}</button><button class="btn btn-icon" data-ureset="${esc(u.Username)}" aria-label="Reset sandi" title="Reset kata sandi">${ic('rotate')}</button>${u.Username !== S.user.Username ? `<button class="btn btn-icon danger" data-udel="${esc(u.Username)}" aria-label="Hapus">${ic('trash')}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="6" class="center muted">Tidak ada pengguna.</td></tr>`}</tbody></table></div>
    <div class="card-f" style="justify-content:flex-start"><span class="small muted">Menampilkan <b>${list.length}</b> dari <b>${S.users.length}</b> pengguna terdaftar</span></div></div>`;
  $('#uq', el).oninput = debounce(e => { setUi('user', 'q', e.target.value); RENDER.pengguna(el); setTimeout(() => { const i = $('#uq', el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 0); }, 250);
  $$('[data-role]', el).forEach(b => b.onclick = () => { setUi('user', 'role', b.dataset.role); RENDER.pengguna(el); });
  $('#uAdd', el).onclick = () => formUser();
  el.onclick = async e => {
    const ed = e.target.closest('[data-uedit]'), rs = e.target.closest('[data-ureset]'), d = e.target.closest('[data-udel]');
    if (ed) formUser(S.users.find(u => u.Username === ed.dataset.uedit));
    if (d && await confirmBox(`Hapus akun <b>${esc(d.dataset.udel)}</b>?`, { ok: 'Hapus', danger: true })) commit('hapusUser', { Username: d.dataset.udel });
    if (rs && await confirmBox(`Buat kata sandi baru untuk <b>${esc(rs.dataset.ureset)}</b>? Sandi lama tidak berlaku lagi.`, { ok: 'Reset Sandi' })) {
      try { const r = await api('user.resetSandi', { username: rs.dataset.ureset }); openModal({ title: 'Kata Sandi Baru', body: `<p>Sampaikan kata sandi ini kepada <b>${esc(r.Username)}</b>. Kata sandi hanya ditampilkan sekali.</p><div class="panel mt-3 row between"><code style="font-size:20px;letter-spacing:1px">${esc(r.Password)}</code><button class="btn btn-soft btn-sm" id="cpPw">${ic('copy', 'sm')} Salin</button></div>`, foot: '<button class="btn btn-primary" data-close>Selesai</button>', onOpen: m => { $('#cpPw', m).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(r.Password).then(() => toast('Disalin.')); }; } }); }
      catch (err) { toast(err.message, 'error'); }
    }
  };
  el.onchange = e => { const s = e.target.closest('[data-ustat]'); if (s) { const u = S.users.find(x => x.Username === s.dataset.ustat); commit('user', Object.assign({}, u, { Status: s.checked ? 'Aktif' : 'Nonaktif' }), null, { render: false }); toast('Status ' + u.Username + ': ' + (s.checked ? 'Aktif' : 'Nonaktif')); } };
};
function formUser(u) {
  const isNew = !u; u = u || { Peran: ROLE.WALI, Status: 'Aktif' };
  const rTok = toks(u.Penugasan_Rombel), mTok = toks(u.Penugasan_Mapel);
  const rombelOpts = [['ALL', 'Semua rombel']].concat(RC.ROMAWI.map(k => [k, 'Semua Kelas ' + k])).concat(S.rombels.filter(r => r.Tahun_Pelajaran === S.setting.Tahun_Pelajaran).map(r => [r.ID_Rombel, rombelLabel(r) + ' (' + r.Tahun_Pelajaran + ')']));
  const mapelOpts = [['ALL', 'Semua mapel'], ['AGAMA', 'Semua mapel agama']].concat(S.mapel.slice().sort((a, b) => (num(a.Urutan) || 99) - (num(b.Urutan) || 99)).map(m => [m.Kode, m.Nama_Rapor]));
  const checks = (cls, opts, sel) => `<div class="grid g2" style="gap:2px 12px;max-height:200px;overflow:auto;border:1px solid var(--border);border-radius:var(--r);padding:8px 12px">${opts.map(([v, l]) => `<label class="chk small"><input type="checkbox" class="${cls}" value="${esc(v)}" ${sel.includes(v) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>`;
  const m = openModal({ title: isNew ? 'Tambah Pengguna' : 'Ubah Pengguna', size: 'lg', body: `<form class="form-grid c2" id="fU" novalidate>
    ${fieldHTML({ name: 'Nama_Lengkap', label: 'Nama lengkap', value: u.Nama_Lengkap || '', req: true })}
    ${fieldHTML({ name: 'Username', label: 'Username', value: u.Username || '', req: true, attrs: (isNew ? '' : 'readonly ') + 'pattern="[a-z0-9._\\-]{3,40}" autocomplete="off"', hint: 'Huruf kecil/angka/titik, 3–40 karakter.', err: 'Gunakan huruf kecil, angka, titik (3–40).' })}
    ${fieldHTML({ name: 'NIP', label: 'NIP', value: u.NIP || '' })}${fieldHTML({ name: 'Email', label: 'E-mail', type: 'email', value: u.Email || '' })}
    ${fieldHTML({ name: 'Peran', label: 'Peran', value: u.Peran, opts: Object.values(ROLE).map(r => [r, r]) })}
    ${fieldHTML({ name: 'Password', label: isNew ? 'Kata sandi awal' : 'Kata sandi baru (opsional)', type: 'password', req: isNew, attrs: 'autocomplete="new-password" minlength="8"', hint: 'Minimal 8 karakter.' })}
    <div class="field span2" id="uRom"><span class="label">Penugasan rombel</span>${checks('urom', rombelOpts, rTok)}<span class="hint">Wali kelas juga otomatis memegang rombel yang mencantumkan akunnya di Pengaturan → Rombel.</span></div>
    <div class="field span2" id="uMap"><span class="label">Penugasan mapel (Guru Mapel)</span>${checks('umap', mapelOpts, mTok)}<span class="hint">Guru agama: pilih mapel agamanya; ia hanya melihat siswa berkode agama yang sama.</span></div></form>`,
    foot: `<button class="btn btn-outline" data-close>Batal</button><button class="btn btn-primary" id="uSave">${ic('save', 'sm')} Simpan</button>` });
  const vis = () => { const p = $('[name=Peran]', m.el).value; $('#uMap', m.el).classList.toggle('hidden', p !== ROLE.GURU); $('#uRom', m.el).classList.toggle('hidden', p === ROLE.ADMIN || p === ROLE.KEPSEK); };
  vis(); $('[name=Peran]', m.el).onchange = vis;
  $('#uSave', m.el).onclick = () => {
    const f = readForm($('#fU', m.el)); if (!f) return;
    f.Username = f.Username.toLowerCase();
    if (isNew && S.users.some(x => x.Username === f.Username)) return toast('Username sudah dipakai.', 'warn');
    if (f.Password && f.Password.length < 8) return toast('Kata sandi minimal 8 karakter.', 'warn');
    const p = Object.assign({}, u, f, { Penugasan_Rombel: $$('.urom:checked', m.el).map(c => c.value).join(','), Penugasan_Mapel: f.Peran === ROLE.GURU ? $$('.umap:checked', m.el).map(c => c.value).join(',') : (f.Peran === ROLE.ADMIN ? 'ALL' : '') });
    if (!p.Password) delete p.Password;
    commit('user', p); m.close(); toast(isNew ? 'Pengguna ditambahkan.' : 'Pengguna diperbarui.');
  };
}

/* ===================== 19. EXCEL: impor (SheetJS, lazy) & ekspor ===================== */
let XLSX_P = null;
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (XLSX_P) return XLSX_P;
  XLSX_P = new Promise((res, rej) => { const s = document.createElement('script'); s.src = './js/vendor/xlsx.full.min.js'; s.onload = () => res(window.XLSX); s.onerror = () => { XLSX_P = null; rej(new Error('Pustaka Excel gagal dimuat. Periksa koneksi internet.')); }; document.head.appendChild(s); });
  return XLSX_P;
}
function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
async function exportXlsx(name, sheets) {
  try {
    const X = await loadXLSX(), wb = X.utils.book_new();
    sheets.forEach(sh => { const ws = X.utils.aoa_to_sheet(sh.aoa); ws['!cols'] = (sh.aoa[3] || sh.aoa[0] || []).map((_, i) => ({ wch: i === 2 ? 28 : i > 12 ? 40 : 10 })); X.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31)); });
    const out = X.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name.replace(/[\\/:*?"<>|]+/g, '-'));
    toast('File Excel diunduh.');
  } catch (e) { toast(e.message, 'error'); }
}
const SISWA_COLS = ['No_Presensi', 'NISN', 'NIS', 'Nama_Siswa', 'Nama_Panggilan', 'Tempat_Lahir', 'Tanggal_Lahir', 'Jenis_Kelamin', 'Kode_Agama', 'Agama', 'Pendidikan_Sebelumnya', 'Alamat_Peserta_Didik',
  'Nama_Ayah', 'Nama_Ibu', 'Pekerjaan_Ayah', 'Pekerjaan_Ibu', 'Alamat_Ortu_Jalan', 'Alamat_Ortu_Kelurahan', 'Alamat_Ortu_Kecamatan', 'Alamat_Ortu_Kota', 'Alamat_Ortu_Provinsi', 'Nama_Wali', 'Pekerjaan_Wali', 'Alamat_Wali'];
async function unduhTemplateSiswa() {
  const head = ['No. Presensi', 'NISN', 'NIS', 'Nama Siswa', 'Nama Panggilan', 'Tempat Lahir', 'Tanggal Lahir (YYYY-MM-DD)', 'Jenis Kelamin (L/P)', 'Kode Agama (1-7)', 'Agama', 'Pendidikan Sebelumnya', 'Alamat Peserta Didik', 'Nama Ayah', 'Nama Ibu', 'Pekerjaan Ayah', 'Pekerjaan Ibu', 'Alamat Ortu (Jalan/Kp/RT/RW)', 'Kelurahan', 'Kecamatan', 'Kota/Kabupaten', 'Provinsi', 'Nama Wali', 'Pekerjaan Wali', 'Alamat Wali'];
  const aoa = [['DATA SISWA — ' + (S.setting.Nama_Sekolah || '')], ['Isi mulai baris 5 (maks. 60 siswa). Kode agama: 1 Islam, 2 Kristen, 3 Katolik, 4 Hindu, 5 Buddha, 6 Khonghucu, 7 Kepercayaan.'], [], head,
    [1, '0161234567', '2601001', 'Contoh Nama Siswa', 'Contoh', 'Tangerang', '2019-05-14', 'L', 1, 'Islam', 'TK', 'Kp. Pondok Kelor RT 01/02', 'Nama Ayah', 'Nama Ibu', 'Wiraswasta', 'Ibu Rumah Tangga', 'Kp. Pondok Kelor RT 01/02', 'Pondok Kelor', 'Sepatan Timur', 'Kabupaten Tangerang', 'Banten', '', '', '']];
  await exportXlsx('Template Data Siswa SiRapor-KO.xlsx', [{ name: 'Data Siswa', aoa }]);
}
const MAPEL_GUESS = [[/ISLAM/, '1-ISLAM'], [/KRISTEN/, '1-KRISTEN'], [/KATOLIK/, '1-KATOLIK'], [/HINDU/, '1-HINDU'], [/BUD+HA/, '1-BUDDHA'], [/K(H)?ONG/, '1-KHONGHUCU'], [/PERCAYA/, '1-KEPERCAYAAN'],
  [/PANCASILA|PKN|PPKN/, '2-PANCASILA'], [/INDO/, '3-B.INDO'], [/MAT|MTK/, '4-MATEMATIKA'], [/IPAS/, '5-IPAS'], [/IPS/, '5-IPS'], [/INFORM|TIK/, '5-INFORMATIKA'], [/PJOK|PENJAS|OLAH/, '6-PJOK'],
  [/MUSIK/, '7-MUSIK'], [/RUPA/, '7-RUPA'], [/TEATER/, '7-TEATER'], [/TARI/, '7-TARI'], [/PRAKARYA/, '7-PRAKARYA'], [/INGG/, '8-B.INGGRIS'], [/MULOK\s*1|MULOK1/, '9-MULOK1'], [/MULOK\s*2|MULOK2/, '9-MULOK2'],
  [/MULOK\s*3|MULOK3/, '9-MULOK3'], [/MULOK\s*4|MULOK4/, '9-MULOK4'], [/MULOK\s*5|MULOK5/, '9-MULOK5'], [/MULOK\s*6|MULOK6/, '9-MULOK6']];
function guessMapel(sheet) { const n = sheet.toUpperCase(); if (mapelBy(n)) return n; const g = MAPEL_GUESS.find(([re]) => re.test(n)); return g ? g[1] : ''; }
function cellV(ws, r, c) { const cell = ws[window.XLSX.utils.encode_cell({ r, c })]; if (!cell || cell.t === 'e') return ''; if (cell.v instanceof Date) { const d = cell.v; return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } return String(cell.v ?? '').trim(); }
function renderImpor(body, w) {
  if (!w) { body.innerHTML = `<div class="card-b">${emptyState('lock', 'Khusus wali kelas & Admin', 'Impor Excel hanya dapat dilakukan oleh wali kelas rombel ini atau Admin.')}</div>`; return; }
  body.innerHTML = `<div class="card-b stack">
    <div class="notice info">${ic('info')}<div>Impor file rapor Excel lama (mis. <i>RAPOR - KO KLS 1 GANJIL 2026</i>) ke <b>${esc(rombelLabel(rombel()))} · Semester ${SEM_LABEL[S.ctx.semester]}</b>. Dibaca: <b>Data Siswa</b> (baris 5–64, kolom A–X), <b>Bank TP</b> tiap sheet mapel (D2:D9), dan <b>nilai</b> (baris 14–73, kolom C–L: TP1–TP8, PTS, SUM). Aman diulang — siswa dicocokkan via NISN/NIS/nama.</div></div>
    <label class="panel row" style="border-style:dashed;cursor:pointer;justify-content:center;padding:28px"><span class="row gap-sm">${ic('fileup', 'lg')}<span><b>Pilih file Excel (.xlsx)</b><br><span class="small muted">File diproses di browser Anda, tidak diunggah utuh ke server.</span></span></span><input type="file" id="impFile" accept=".xlsx,.xlsm,.xls" class="sr-only"></label>
    <div id="impOut"></div></div>`;
  $('#impFile', body).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const out = $('#impOut', body); out.innerHTML = `<div class="row gap-sm small muted">${ic('loader', 'spin')} Membaca ${esc(f.name)}…</div>`;
    try {
      const X = await loadXLSX();
      const wb = X.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
      const ds = wb.SheetNames.find(n => /data\s*siswa/i.test(n));
      const siswa = [];
      if (ds) { const ws = wb.Sheets[ds]; for (let r = 4; r <= 63; r++) { const row = {}; SISWA_COLS.forEach((k, c) => { row[k] = cellV(ws, r, c); }); if (row.Nama_Siswa) siswa.push(row); } }
      const sheets = wb.SheetNames.filter(n => /^\d+\s*-/.test(n.trim())).map(n => {
        const ws = wb.Sheets[n], tp = [], nilai = [];
        for (let r = 1; r <= 8; r++) tp.push(cellV(ws, r, 3));
        for (let r = 13; r <= 72; r++) { const vals = {}; let any = false; ['TP1', 'TP2', 'TP3', 'TP4', 'TP5', 'TP6', 'TP7', 'TP8', 'PTS', 'SUM'].forEach((k, i) => { const v = cellV(ws, r, 2 + i); vals[k] = v; if (v !== '' && !isNaN(Number(v))) any = true; }); if (any) nilai.push(Object.assign({ No_Presensi: cellV(ws, r, 0) || (r - 12), Nama: cellV(ws, r, 1) }, vals)); }
        return { name: n, kode: guessMapel(n.replace(/^\d+\s*-\s*/, '')) || guessMapel(n), tp, nilai };
      });
      const st = { siswa, sheets };
      out.innerHTML = `<div class="panel stack"><div class="row wrap gap-lg"><div><div class="small muted">Data Siswa</div><b>${siswa.length} siswa</b>${ds ? '' : ' <span class="badge amber">sheet tidak ditemukan</span>'}</div><div><div class="small muted">Sheet mapel</div><b>${sheets.length}</b></div><div><div class="small muted">Baris nilai</div><b>${sum(sheets.map(s => s.nilai.length))}</b></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th class="c">Impor</th><th>Sheet</th><th>Mapel tujuan</th><th class="c">TP</th><th class="c">Nilai</th></tr></thead><tbody>
        ${sheets.map((s, i) => `<tr><td class="c"><input type="checkbox" data-imp="${i}" ${s.kode ? 'checked' : ''} aria-label="Impor ${esc(s.name)}"></td><td class="bold">${esc(s.name)}</td><td><select class="select" data-impk="${i}" style="min-width:220px">${opt('', '— Lewati —', s.kode)}${S.mapel.map(m => opt(m.Kode, m.Kode + ' · ' + m.Nama_Rapor, s.kode)).join('')}</select></td><td class="c">${s.tp.filter(Boolean).length}</td><td class="c">${s.nilai.length}</td></tr>`).join('') || '<tr><td colspan="5" class="center muted">Tidak ada sheet mapel (nama berawalan angka, mis. 1-ISLAM).</td></tr>'}</tbody></table></div>
        <div class="row wrap"><button class="btn btn-outline" id="impScan">${ic('search', 'sm')} Pindai (dry-run)</button><button class="btn btn-primary" id="impRun">${ic('upload', 'sm')} Impor Sekarang</button></div><div id="impRes"></div></div>`;
      const payload = () => {
        const p = { rombelId: S.ctx.rombelId, semester: S.ctx.semester, siswa: st.siswa, tp: {}, nilai: {} };
        st.sheets.forEach((s, i) => { if (!$(`[data-imp="${i}"]`, out).checked) return; const k = $(`[data-impk="${i}"]`, out).value; if (!k) return; if (s.tp.some(Boolean)) p.tp[k] = s.tp; if (s.nilai.length) p.nilai[k] = (p.nilai[k] || []).concat(s.nilai); });
        return p;
      };
      const run = async dry => {
        const res = $('#impRes', out); res.innerHTML = `<div class="row gap-sm small muted">${ic('loader', 'spin')} ${dry ? 'Memindai' : 'Mengimpor'}…</div>`;
        try {
          const r = await api('impor.excel', { data: payload(), dryRun: dry });
          const line = (l, x) => `<tr><td>${l}</td><td class="c">${x.insert}</td><td class="c">${x.update}</td><td class="c">${x.same + (x.lewati || 0)}</td></tr>`;
          res.innerHTML = `<div class="notice ${dry ? 'info' : 'ok'}">${ic(dry ? 'search' : 'checkc')}<div>${dry ? 'Hasil pindai — belum ada data yang ditulis.' : 'Impor selesai.'}</div></div><table class="tbl mt-2"><thead><tr><th>Data</th><th class="c">Baru</th><th class="c">Diperbarui</th><th class="c">Sama/Dilewati</th></tr></thead><tbody>${line('Siswa', r.siswa)}${line('Bank TP', r.tp)}${line('Nilai', r.nilai)}</tbody></table>`;
          if (!dry) { toast('Impor selesai. Memuat ulang data rombel…'); setCtx({}); }
        } catch (err) { res.innerHTML = `<div class="notice err">${ic('alert')}<div>${esc(err.message)}</div></div>`; }
      };
      $('#impScan', out).onclick = () => run(true);
      $('#impRun', out).onclick = async () => { if (await confirmBox('Impor data ke rombel ini sekarang? Data yang sudah ada dengan kunci sama akan diperbarui.', { ok: 'Impor' })) run(false); };
    } catch (err) { out.innerHTML = `<div class="notice err">${ic('alert')}<div>Gagal membaca file: ${esc(err.message)}</div></div>`; }
  };
}

/* ===================== 20. INISIALISASI ===================== */
function bootSig(b, rdRaw) { try { return JSON.stringify([b.user, b.setting, b.kktp, b.mapel, b.ekskul, b.dpl, b.rombels, b.users, b.ctx, rdRaw]); } catch (e) { return Math.random() + ''; } }
function init() {
  BOOT = Object.assign(BOOT, LS.get('info', {}) || {});
  $('#splashLogo').innerHTML = ic('cap', 'lg');
  renderLoginStatic(); bindShell(); bindPwa();
  window.__SIRAPOR_READY = true;
  if (!window.RaporCalc) { showLogin('Rumus bersama (js/rapor-calc.js) gagal dimuat. Pastikan folder js/ ikut terunggah ke GitHub.'); return; }
  const sess = LS.get('session');
  if (!sess || !sess.token || sess.exp < Date.now()) { showLogin(); muatInfo(); return; }
  S.token = sess.token;
  /* Kerangka dari cache → tampil seketika (0 menunggu); boot segar diambil diam-diam. */
  const cb = loadBootCache(sess.user);
  const ctx = (cb && cb.ctx) || LS.get('ctx_' + String(sess.user).toLowerCase(), {}) || {};
  let cachedSig = null;
  if (cb) { applyBoot(cb, true); showApp(); cachedSig = bootSig(cb, SS.get(rdKey(cb.ctx))); }
  api('auth.boot', { ctx }, { diam: !!cb }).then(b => {
    if (cachedSig && Q.items.length === 0 && bootSig(Object.assign({}, b, { rd: null }), b.rd) === cachedSig) { saveRdCache(rdKey(b.ctx), b.rd); saveBootCache(b); return; }
    applyBoot(b); showApp();
  }).catch(e => {
    if (e.code === 'AUTH') return;
    if (!cb) showLogin('Tidak dapat terhubung ke server: ' + e.message);
    else { S.loadingRd = false; refresh(); toast('Mode offline — menampilkan data yang tersimpan di perangkat ini.', 'warn', 5000); }
  });
}

/* ===================== 21. PWA: service worker + pasang aplikasi ===================== */
let PASANG = null;
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function bindPwa() {
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing; if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) toastAksi('Versi baru aplikasi tersedia.', 'Muat ulang', () => { w.postMessage('skipWaiting'); });
        });
      });
    }).catch(() => { });
    /* Muat ulang HANYA saat versi baru menggantikan versi lama (bukan pada pemasangan pertama). */
    let muat = false; const adaLama = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (adaLama && !muat) { muat = true; location.reload(); } });
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PASANG = e; renderInstall(); });
  window.addEventListener('appinstalled', () => { PASANG = null; LS.set('pwa_ok', 1); renderInstall(); toast('Aplikasi terpasang di perangkat ini.'); });
}
function bisaPasang() { return !isStandalone() && (PASANG || isIOS()); }
function renderInstall() {
  const box = $('#installBox'); if (!box) return;
  box.innerHTML = bisaPasang() ? `<button class="btn btn-outline btn-block install-btn" type="button" id="btnPasang">${ic('download', 'sm')} Pasang aplikasi di HP / laptop</button>` : '';
  const b = $('#btnPasang'); if (b) b.onclick = pasangApp;
  const m = $('#menuPasang'); if (m) m.classList.toggle('hidden', !bisaPasang());
}
async function pasangApp() {
  if (PASANG) {
    PASANG.prompt();
    const r = await PASANG.userChoice.catch(() => ({}));
    if (r && r.outcome === 'accepted') PASANG = null;
    renderInstall(); return;
  }
  openModal({ title: 'Pasang di iPhone / iPad', body: `<ol class="steps-ios"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> ${ic('share', 'sm')} di bilah bawah.</li><li>Pilih <b>Tambah ke Layar Utama</b> (Add to Home Screen).</li><li>Ketuk <b>Tambah</b>. Ikon SiRapor-KO muncul di layar utama.</li></ol>`, foot: '<button class="btn btn-primary" data-close>Mengerti</button>' });
}
function toastAksi(msg, label, fn) {
  const t = toast(msg, 'info', 15000);
  try { const el = document.querySelector('#toasts > :last-child'); if (el) { const b = document.createElement('button'); b.className = 'btn btn-soft btn-sm'; b.textContent = label; b.onclick = fn; el.appendChild(b); } } catch (e) { }
  return t;
}
/* Satu-satunya nama global: dipakai untuk diagnosis/pengujian. */
window.SiRapor = { get version() { return BOOT.version || NET.v; }, go, S, Q, NET, DOCS, buildDoc, toggleTheme, reload: () => reloadAll(), pasang: pasangApp };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

})();
