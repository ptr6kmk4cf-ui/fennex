/* Fennex (fennex-guard.js) v0.1.2 (MIT), https://ptr6kmk4cf-ui.github.io/fennex/ : warn viewers before AI-generated images and videos are shown.
 *
 *   Stage 1, labels only (free, no server, nothing leaves the visitor's browser):
 *     <script src="fennex-guard.js"></script>
 *   Stage 2, with the detector server (beta):
 *     <script src="fennex-guard.js" data-endpoint="https://your-server.example/check"></script>
 *
 * Put the tag in <head> so pictures are covered before they are painted.
 * Every <img> and <video> on the page (including ones added later) is blurred until it has been checked:
 *  1. In the browser: the file's own labels. AI tools that follow C2PA / IPTC write a "digital source type"
 *     (trainedAlgorithmicMedia ...) into the file; China's GB 45438 label, generator marks (Kling, Jimeng,
 *     Hailuo ...) and Stable Diffusion / ComfyUI settings are read too. Reliable when present, easy to strip.
 *  2. Optional (data-endpoint): the detector server analyses unlabelled VIDEOS (it is built for video) and returns
 *     a probability. BETA: it is often wrong on real footage, so its notice says "may be" and only shows at 80% or
 *     more. A busy, rate-limited or unreachable server (or no answer within data-timeout) means: shown unlabelled.
 * A notice covers flagged media; the viewer can always tap "Show anyway". Unflagged media is unblurred.
 * Media from other sites can only be read if they allow it (CORS); otherwise step 1 is skipped for that file.
 *
 * Phones: media is only checked when it comes near the screen (saves mobile data), at most the first and last
 * 2 MB are downloaded, a video cannot be started (also not in iPhone full-screen playback) until it is cleared
 * or the viewer chose "Show anyway", and the notice is a full-size touch target.
 *
 * Options (attributes on the <script> tag):
 *   data-endpoint="https://.../check"   detector server (stage 2). Leave out for labels only.
 *   data-min-p="0.8"                    detector threshold (default 0.8, i.e. 80%)
 *   data-timeout="90"                   seconds to wait for the detector, then the video is shown unlabelled
 *   data-lang="fr"                      notice language: en, fr, es, de, he (default: the page's lang, else en)
 *   data-no-blur                        don't blur while checking; only flagged media is covered
 *   data-brand="off"                    hide the small "AI check by Fennex" tag and the Fennex link on notices
 *                                       (only for hosts whose rules forbid credit links without opt-in, e.g. WordPress.org)
 * On an <img>/<video>: data-ai-skip leaves it alone.
 * Event: flagged media fires "ai-warning" (bubbles) with detail {level: "ai"|"maybe", reason, url}.
 */
(() => {
  const me = document.currentScript;
  const opt = (me && me.dataset) || {};
  const ENDPOINT = opt.endpoint;                                   // e.g. https://example.org/check
  const MIN_P = parseFloat(opt.minP || "0.8");                     // detector notice only at or above this
  const TIMEOUT = 1000 * parseFloat(opt.timeout || "90");
  const BLUR = opt.noBlur === undefined;
  const CHUNK = 2 << 20;                                           // bytes read from each end of a file
  const SITE = "https://ptr6kmk4cf-ui.github.io/fennex/";         // shown as "Fennex" on every notice
  const BRAND = opt.brand !== "off";                               // Fennex tag + notice link (default on)

  // Notice texts. r = reasons for a label match, in the same order as LABELS below.
  const I18N = {
    en: { ai: "Labelled as AI-generated", says: "The file itself says so: ", meta: "The file's metadata says so.",
          maybe: "May be AI-generated", beta: "Automatic check (beta) rated it {p}% likely AI. It is often wrong, so treat this as a caution, not proof.",
          show: "Show anyway",
          r: ["parts were edited with AI (Content Credentials / IPTC)", "it was made with AI (Content Credentials / IPTC)",
              "it carries China's AI label (GB 45438)", "it carries an AI video generator's mark",
              "it contains Stable Diffusion settings", "it contains ComfyUI settings"] },
    fr: { ai: "Signalé comme généré par IA", says: "Le fichier l'indique lui-même : ", meta: "Les métadonnées du fichier l'indiquent.",
          maybe: "Peut-être généré par IA", beta: "Une vérification automatique (bêta) l'estime IA à {p} %. Elle se trompe souvent : c'est une mise en garde, pas une preuve.",
          show: "Afficher quand même",
          r: ["des parties ont été modifiées par IA (Content Credentials / IPTC)", "il a été créé par IA (Content Credentials / IPTC)",
              "il porte l'étiquette IA chinoise (GB 45438)", "il porte la marque d'un générateur vidéo IA",
              "il contient des réglages Stable Diffusion", "il contient des réglages ComfyUI"] },
    es: { ai: "Etiquetado como generado por IA", says: "El propio archivo lo indica: ", meta: "Los metadatos del archivo lo indican.",
          maybe: "Puede estar generado por IA", beta: "Una comprobación automática (beta) le da un {p} % de probabilidad de ser IA. Se equivoca a menudo: tómalo como una advertencia, no como una prueba.",
          show: "Mostrar de todos modos",
          r: ["partes fueron editadas con IA (Content Credentials / IPTC)", "fue creado con IA (Content Credentials / IPTC)",
              "lleva la etiqueta de IA de China (GB 45438)", "lleva la marca de un generador de vídeo con IA",
              "contiene ajustes de Stable Diffusion", "contiene ajustes de ComfyUI"] },
    de: { ai: "Als KI-generiert gekennzeichnet", says: "Die Datei sagt es selbst: ", meta: "Die Metadaten der Datei sagen es.",
          maybe: "Möglicherweise KI-generiert", beta: "Eine automatische Prüfung (Beta) schätzt es zu {p} % als KI ein. Sie irrt sich oft: ein Hinweis, kein Beweis.",
          show: "Trotzdem anzeigen",
          r: ["Teile wurden mit KI bearbeitet (Content Credentials / IPTC)", "sie wurde mit KI erstellt (Content Credentials / IPTC)",
              "sie trägt Chinas KI-Kennzeichnung (GB 45438)", "sie trägt die Marke eines KI-Videogenerators",
              "sie enthält Stable-Diffusion-Einstellungen", "sie enthält ComfyUI-Einstellungen"] },
    he: { ai: "מסומן כנוצר בבינה מלאכותית", says: "הקובץ עצמו מציין זאת: ", meta: "המטא-נתונים של הקובץ מציינים זאת.",
          maybe: "ייתכן שנוצר בבינה מלאכותית", beta: "בדיקה אוטומטית (בטא) העריכה סיכוי של {p}% שזה נוצר בבינה מלאכותית. היא טועה לעיתים קרובות, לכן זו אזהרה ולא הוכחה.",
          show: "הצג בכל זאת",
          r: ["חלקים נערכו בבינה מלאכותית (Content Credentials / IPTC)", "הוא נוצר בבינה מלאכותית (Content Credentials / IPTC)",
              "הוא נושא את סימון הבינה המלאכותית של סין (GB 45438)", "הוא נושא סימן של מחולל וידאו בבינה מלאכותית",
              "הוא מכיל הגדרות Stable Diffusion", "הוא מכיל הגדרות ComfyUI"] },
  };
  const TAG = { en: "AI check by Fennex", fr: "Contrôle IA par Fennex", es: "Control de IA por Fennex",
               de: "KI-Prüfung von Fennex", he: "בדיקת בינה מלאכותית של Fennex" };
  const lang = (opt.lang || document.documentElement.lang || navigator.language || "en").slice(0, 2).toLowerCase();
  const T = I18N[lang] || I18N.en;
  const RTL = lang === "he";

  // Patterns are matched on lower-cased bytes and are long enough not to occur by chance in compressed data.
  const LABELS = [
    /compositewithtrainedalgorithmicmedia/,
    /trainedalgorithmicmedia/,
    /contentproducer|produceid/,
    /kling-?ai|jimeng|doubao|hailuo|minimax-ai|pixverse|seedance|hunyuan/,
    /parameters\0[^\0]{0,3000}steps: \d+/,
    /(?:prompt|workflow)\0\{/,
  ];

  const css = document.createElement("style");
  css.textContent = `.fsg-wait{filter:blur(24px)!important}.fsg-flag{filter:blur(28px)!important}
.fsg-box{position:relative;display:inline-block;max-width:100%;overflow:hidden;vertical-align:top}
.fsg-box>.fsg-n{position:absolute;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;
justify-content:center;gap:8px;padding:10px;text-align:center;color:#fff;font:600 15px/1.35 system-ui,sans-serif;
background:rgba(150,20,20,.6);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.fsg-n.maybe{background:rgba(150,85,0,.6)}.fsg-n small{font-weight:400;font-size:13px;opacity:.9;max-width:36ch}
.fsg-n button{font:600 15px system-ui,sans-serif;min-height:44px;padding:0 18px;border:0;border-radius:8px;
background:#fff;color:#111;cursor:pointer}.fsg-n.tiny small{display:none}.fsg-n.tiny{font-size:13px;gap:4px}
.fsg-n.tiny button{min-height:32px;padding:0 10px;font-size:13px}
.fsg-n a.fsg-brand{display:inline-flex;align-items:center;gap:5px;color:#fff;font:600 12px/1 system-ui,sans-serif;
text-decoration:none;opacity:.92;padding:4px 8px 4px 4px;border-radius:99px;background:rgba(0,0,0,.28)}
.fsg-n a.fsg-brand:hover{opacity:1;text-decoration:underline}
.fsg-n a.fsg-brand i,a.fsg-tag i{width:18px;height:18px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg transform='scale(0.5)'%3E%3C!-- Fennex fox shield --%3E%3Cpath d='M64 123 Q22 108 16 64 L14 6 L46 34 L82 34 L114 6 L112 64 Q106 108 64 123 Z' fill='%231B1D22' stroke='%23FFF6EA' stroke-width='6' stroke-linejoin='round'/%3E%3Cpath d='M64 115 Q29 101 24 64 L22.5 22 L43 41 L85 41 L105.5 22 L104 64 Q99 101 64 115 Z' fill='%23EFAE5E'/%3E%3Cpath d='M29 31 L41 43 L30 50 Z' fill='%23FBE2C0'/%3E%3Cpath d='M99 31 L87 43 L98 50 Z' fill='%23FBE2C0'/%3E%3Cpath d='M25 66 Q46 68 58 88 L64 115 Q29 101 25 66 Z' fill='%23FFF6EA'/%3E%3Cpath d='M103 66 Q82 68 70 88 L64 115 Q99 101 103 66 Z' fill='%23FFF6EA'/%3E%3Cpath d='M38 62 Q46 53 56 60 Q46 66 38 62 Z' fill='%231B1D22'/%3E%3Cpath d='M90 62 Q82 53 72 60 Q82 66 90 62 Z' fill='%231B1D22'/%3E%3Ccircle cx='50' cy='60' r='1.6' fill='%23fff'/%3E%3Ccircle cx='78' cy='60' r='1.6' fill='%23fff'/%3E%3Cpath d='M57 98 Q64 95 71 98 Q68 104 64 105 Q60 104 57 98 Z' fill='%231B1D22'/%3E%3Ccircle cx='81' cy='61' r='15' fill='%23FFFFFF' fill-opacity='0.25' stroke='%231B1D22' stroke-width='6'/%3E%3Cpath d='M92 74 Q94 86 87 94' fill='none' stroke='%231B1D22' stroke-width='4' stroke-linecap='round'/%3E%3C/g%3E%3C/svg%3E") center/contain no-repeat}
.fsg-n.tiny a.fsg-brand{font-size:11px;padding:2px 6px 2px 2px}.fsg-n.tiny a.fsg-brand i{width:14px;height:14px}
a.fsg-tag{all:initial;position:fixed!important;left:10px;bottom:10px;z-index:2147483646!important;display:inline-flex!important;
align-items:center;gap:6px;padding:4px 6px 4px 4px;border-radius:999px;background:rgba(27,29,34,.88);color:#fff;
font:600 12px/1 system-ui,sans-serif;text-decoration:none;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3);opacity:1!important;visibility:visible!important}
a.fsg-tag i{display:inline-block;width:20px;height:20px}a.fsg-tag b{all:unset;margin-left:4px;padding:0 4px;font:400 14px/1 system-ui,sans-serif;opacity:.7}
a.fsg-tag b:hover{opacity:1}@media print{a.fsg-tag{display:none!important}}`;
  (document.head || document.documentElement).appendChild(css);

  const asText = (parts) => parts.map((p) => new TextDecoder("latin1").decode(p)).join("").toLowerCase();

  async function readCapped(r, max) {  // read a response body, stopping after max bytes
    const rd = r.body.getReader(), parts = []; let n = 0;
    while (n < max) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; }
    rd.cancel().catch(() => {});
    return parts;
  }

  async function readBytes(url) {      // first and last CHUNK bytes (C2PA/XMP usually sit at either end)
    if (/^(blob|data):/.test(url)) {
      const f = await (await fetch(url)).blob();
      const ps = f.size > 2 * CHUNK ? [f.slice(0, CHUNK), f.slice(-CHUNK)] : [f];
      return asText(await Promise.all(ps.map(async (p) => new Uint8Array(await p.arrayBuffer()))));
    }
    const head = await fetch(url, { headers: { Range: `bytes=0-${CHUNK - 1}` }, mode: "cors" });
    if (!head.ok) throw new Error(head.status);
    if (head.status === 200) return asText(await readCapped(head, 2 * CHUNK)); // server ignored Range: cap it
    const parts = await readCapped(head, CHUNK);
    const total = +((head.headers.get("Content-Range") || "").split("/")[1] || 0);
    if (total > CHUNK) {
      try {
        const tail = await fetch(url, { headers: { Range: `bytes=-${Math.min(CHUNK, total - CHUNK)}` }, mode: "cors" });
        if (tail.status === 206) parts.push(...await readCapped(tail, CHUNK));
      } catch (e) {}
    }
    return asText(parts);
  }

  async function verdict(url, isVideo) {
    try {
      const s = await readBytes(url);
      const i = LABELS.findIndex((re) => re.test(s));
      if (i >= 0) return { level: "ai", title: T.ai, text: T.says + T.r[i] + ".", reason: I18N.en.r[i] };
    } catch (e) { /* cross-site without CORS: no label check */ }
    if (ENDPOINT && isVideo && /^https?:$/.test(new URL(url, location.href).protocol)) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), TIMEOUT);
        const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
                                          body: JSON.stringify({ url: new URL(url, location.href).href }) });
        clearTimeout(t);
        if (!r.ok) return null;   // busy (503), rate-limited (429) or refused: show the media unlabelled
        const v = await r.json();
        if (v.declared_ai) return { level: "ai", title: T.ai, text: T.meta, reason: "metadata (server)" };
        if (v.probability_ai >= MIN_P) {
          const p = Math.round(v.probability_ai * 100);
          return { level: "maybe", title: T.maybe, text: T.beta.replace("{p}", p), reason: `detector ${p}% (beta)` };
        }
      } catch (e) {}
    }
    return null;
  }

  function label(el, v, url) {
    el.dataset.fsg = "flag";
    el.classList.remove("fsg-wait"); el.classList.add("fsg-flag");
    if (el.tagName === "VIDEO") el.pause();
    const box = document.createElement("span"); box.className = "fsg-box";
    const cs = getComputedStyle(el);
    if (cs.display === "block" || cs.display === "flex") box.style.display = "block";
    if (el.style.width) box.style.width = el.style.width;
    el.parentNode.insertBefore(box, el); box.appendChild(el);
    const n = document.createElement("div");
    n.className = "fsg-n" + (v.level === "maybe" ? " maybe" : "") + (el.offsetWidth && el.offsetWidth < 200 ? " tiny" : "");
    n.setAttribute("role", "note");
    if (RTL) n.dir = "rtl";
    const t = document.createElement("span"); t.textContent = "⚠ " + v.title;
    const w = document.createElement("small"); w.textContent = v.text;
    const b = document.createElement("button"); b.type = "button"; b.textContent = T.show;
    n.append(t, w, b);
    if (BRAND) {
      const m = document.createElement("a"); m.className = "fsg-brand"; m.href = SITE; m.target = "_blank";
      m.rel = "noopener"; m.title = "Fennex: AI label check"; m.append(document.createElement("i"), "Fennex");
      n.append(m);
    }
    box.appendChild(n);
    n.addEventListener("click", (e) => { if (e.target.closest("a")) return e.stopPropagation(); e.preventDefault(); e.stopPropagation(); }); // taps never reach the video
    b.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      n.remove(); el.classList.remove("fsg-wait", "fsg-flag"); el.dataset.fsg = "shown";
      if (el.dataset.fsgAutoplay) el.play().catch(() => {});
    });
    el.dispatchEvent(new CustomEvent("ai-warning", { bubbles: true, detail: { level: v.level, reason: v.reason, url } }));
  }

  // A video may not play while it waits or is flagged. iPhones play in full screen, where the blur cannot cover it.
  document.addEventListener("play", (e) => {
    const el = e.target;
    if (el.tagName === "VIDEO" && (el.dataset.fsg === "wait" || el.dataset.fsg === "flag")) {
      el.pause();
      if (el.webkitDisplayingFullscreen && el.webkitExitFullscreen) el.webkitExitFullscreen();
    }
  }, true);

  async function check(el) {
    if (el.dataset.fsg !== "wait" || el.dataset.fsgBusy) return;
    const url = el.currentSrc || el.src || (el.querySelector && el.querySelector("source") || {}).src;
    if (!url) return;
    el.dataset.fsgBusy = "1";
    const v = await verdict(url, el.tagName === "VIDEO");
    delete el.dataset.fsgBusy;
    if (v) return label(el, v, url);
    el.dataset.fsg = "clear";
    el.classList.remove("fsg-wait");
    if (el.dataset.fsgAutoplay) el.play().catch(() => {});
  }

  // Check media only when it is near the screen, so a long page on a phone doesn't download every file up front.
  const near = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); check(e.target); } }),
                               { rootMargin: "800px 0px" })
    : { observe: check, unobserve() {} };

  function hold(el) {
    if (el.dataset.fsg || el.hasAttribute("data-ai-skip")) return;
    el.dataset.fsg = "wait";
    if (BLUR) el.classList.add("fsg-wait");
    if (el.tagName === "VIDEO") { el.dataset.fsgAutoplay = el.autoplay || !el.paused ? "1" : ""; el.autoplay = false; el.pause(); }
    if (el.tagName === "IMG" && !el.currentSrc && !el.getAttribute("src")) {
      el.addEventListener("load", () => near.observe(el), { once: true });
    } else near.observe(el);
  }

  // A small "AI check by Fennex" tag in the corner tells visitors the page is checked. They can close it (per tab).
  function tag() {
    try { if (sessionStorage.getItem("fsg-tag-closed")) return; } catch (e) {}
    if (document.querySelector("a.fsg-tag")) return;
    const a = document.createElement("a"); a.className = "fsg-tag"; a.href = SITE; a.target = "_blank"; a.rel = "noopener";
    a.title = "Fennex: images and videos on this page are checked for AI labels";
    if (RTL) a.dir = "rtl";
    const x = document.createElement("b"); x.textContent = "\u00d7"; x.title = "Close"; x.setAttribute("role", "button");
    x.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation(); a.remove();
      try { sessionStorage.setItem("fsg-tag-closed", "1"); } catch (e2) {}
    });
    a.append(document.createElement("i"), TAG[lang] || TAG.en, x);
    document.body.appendChild(a);
  }
  if (BRAND) {
    if (document.body) tag(); else document.addEventListener("DOMContentLoaded", tag, { once: true });
  }

  const scan = (root) => root.querySelectorAll && root.querySelectorAll("img,video").forEach(hold);
  scan(document);
  new MutationObserver((ms) => ms.forEach((m) => {
    m.addedNodes.forEach((n) => { if (n.tagName === "IMG" || n.tagName === "VIDEO") hold(n); else scan(n); });
    if (m.type === "attributes" && (m.target.dataset.fsg === "clear" || m.target.dataset.fsg === "shown")) {
      delete m.target.dataset.fsg; hold(m.target);   // a new picture in the same element is checked again
    }
  })).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
})();
