/* Lets a site built for the root of a web address run from this folder. */
(() => {
  const root = new URL(document.currentScript.dataset.root || './', location.href.split(/[?#]/)[0]), P = '/balam-app', R = root.pathname;
  const base = document.createElement('base'); base.href = root.href; document.head.prepend(base);
  const short = {"assets/assets/logo.e9b5859d5c2d3747c438fcc1fe91ecb7.png": "f/1.png", "assets/assets/sounds/done.7cba0a179c33e6d1e95cab9aa1840540.wav": "f/2.wav", "assets/assets/sounds/half.e4c5f1b2a2eda7d9cae8b5d07e4493b8.wav": "f/3.wav", "assets/assets/sounds/rest.fcdcc839d8fb8e8049bdc7e405fe8761.wav": "f/4.wav", "assets/assets/sounds/tick.d8ad992f0e1136b96cf297c633dab36f.wav": "f/5.wav", "assets/assets/sounds/work.7c17e0d01a14e91b15aeec6bc28c4c1a.wav": "f/6.wav", "assets/node_modules/@expo-google-fonts/montserrat/800ExtraBold/Montserrat_800ExtraBold.8a50619755ab4ca7bc9433d892f43d49.ttf": "f/7.ttf", "assets/node_modules/@expo-google-fonts/sofia-sans/400Regular/SofiaSans_400Regular.53120644541e0198ebf1111f38dd57c8.ttf": "f/8.ttf", "assets/node_modules/@expo-google-fonts/sofia-sans/600SemiBold/SofiaSans_600SemiBold.ff892acf05598724efcd7be5d3016553.ttf": "f/9.ttf", "assets/node_modules/@expo-google-fonts/sofia-sans/700Bold/SofiaSans_700Bold.7cc56d361480568f656d650c3656c4b2.ttf": "f/10.ttf", "assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png": "f/11.png", "assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png": "f/12.png", "assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png": "f/13.png", "assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png": "f/14.png", "assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png": "f/15.png", "assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png": "f/16.png", "assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png": "f/17.png", "assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png": "f/18.png", "assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png": "f/19.png", "assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png": "f/20.png", "assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png": "f/21.png", "assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png": "f/22.png", "assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png": "f/23.png", "assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png": "f/24.png", "assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png": "f/25.png", "assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png": "f/26.png", "assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png": "f/27.png", "assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png": "f/28.png", "u_expo/static/js/web/[id]-81725372e42ff3c076bbf663da86307a.js": "f/29.js", "u_expo/static/js/web/[id]-9282deb2c766e0d4a41ecf31a3522e45.js": "f/30.js", "u_expo/static/js/web/[id]-a15cbe8cc848fe4dcf0dade35021496f.js": "f/31.js", "u_expo/static/js/web/[id]-fa3e92c7b851b6360572b16f6a05edd3.js": "f/32.js", "u_expo/static/js/web/account-003aca9eafab52dc9b03858c004ca697.js": "f/33.js", "u_expo/static/js/web/challenge-d2b96915ef8c593f11a0f707665cab45.js": "f/34.js", "u_expo/static/js/web/choose-853a47fe791e236dd8174feba50d9689.js": "f/35.js", "u_expo/static/js/web/dashboard-3731b75f76bffc1dc45835feb5ad91b9.js": "f/36.js", "u_expo/static/js/web/entry-0e7937155ea711efe93057b65aa67705.js": "f/37.js", "u_expo/static/js/web/exercises-5f2259aefe3cc3ef0f6b4f55faa71a6c.js": "f/38.js", "u_expo/static/js/web/friends-c1995aa3b84a8130e3ac9ec8552f3314.js": "f/39.js", "u_expo/static/js/web/goals-defe0c8f5fe0f0ea2a3fd08d71b98553.js": "f/40.js", "u_expo/static/js/web/index-1c01115f1e2ee9c0a8b5df9d0cd9421d.js": "f/41.js", "u_expo/static/js/web/invite-0e22b2bc13168b888f98d79de11b98c3.js": "f/42.js", "u_expo/static/js/web/login-f37fea4766ac51b8cb73300bf80b9cba.js": "f/43.js", "u_expo/static/js/web/own-62f11ff2e1a6692ca256574464e12b06.js": "f/44.js", "u_expo/static/js/web/playlists-62bc0753f6197418ec4b0c12ef7637ce.js": "f/45.js", "u_expo/static/js/web/timer-5e3f32c4be1576580ef32503471b3376.js": "f/46.js", "u_expo/static/js/web/u__common-e51b3c9e05f64dbd9b8a812cda53213d.js": "f/47.js", "u_expo/static/js/web/u__expo-metro-runtime-6e3724ee93cf01d4fc4eda69f1d718fc.js": "f/48.js", "u_expo/static/js/web/u_layout-a780d67c9a7345f3f1b975ab798a6faf.js": "f/49.js", "u_expo/static/js/web/u_layout-d24fb81a6085e4b967c4a79fbb95829a.js": "f/50.js"};
  const fix = (u) => {
    if (u == null) return u;
    let s = String(u);
    if (s.startsWith(location.origin + '/')) s = s.slice(location.origin.length);
    if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(s) || s.startsWith('/_blob/')) return u;
    if (!s.startsWith('/') && !/(^|\/)_/.test(s)) return u;
    if (s.startsWith(R)) s = s.slice(R.length);
    else if (s.startsWith('/_f/')) return u;
    else if (P && s.startsWith(P + '/')) s = s.slice(P.length + 1);
    s = s.replace(/^(\.?\/)+/, '');
    s = ('/' + s).replace(/\/(?=_)/g, '/u').slice(1);
    const [, a, rest] = /^([^?#]*)(.*)$/.exec(s);
    return root.href + (short[decodeURI(a)] || a) + rest;
  };
  // photos that were bundled into one file per folder, fetched when the first one is needed
  const packs = [], got = {}, blank = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const load = (d) => got[d] ??= fetch(root.href + 'pack-' + d + '.json').then((r) => r.json()).then((j) => { const c = {}; return (n) => c[n] ??= j[n] && URL.createObjectURL(new Blob([Uint8Array.from(atob(j[n]), (x) => x.charCodeAt(0))], { type: 'image/webp' })); });
  const photo = (el, v, put) => {
    const m = /(?:^|\/)([a-z]+)\/([\w.-]+\.webp)$/.exec(String(v)); // e.g. menu/espresso.webp
    if (!(el instanceof HTMLImageElement)) return false;
    if (v === blank && el.__want) return true; // the app setting a photo to itself while it loads
    if (el.__want === v && el.src.startsWith('blob:')) return true;
    el.__want = v;
    if (!m || !packs.includes(m[1])) return false;
    put(blank);
    load(m[1]).then((g) => { if (el.__want === v) put(g(m[2]) || blank); });
    return true;
  };
  const many = (k, v) => k === 'srcset' ? String(v).split(/,\s+/).map((x) => x.trim().split(/\s+/)).map(([u, ...r]) => [fix(u), ...r].join(' ')).join(', ') : fix(v);
  const css = (v) => typeof v === 'string' && v.includes('url(') ? v.replace(/url\((['"]?)([^'")]+)/g, (_, q, u) => 'url(' + q + (/^(data|blob|#)/.test(u) ? u : new URL(fix(u), root).href)) : v;
  const sp = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (n, v, i) { sp.call(this, n, css(v), i); };
  const f = window.fetch;
  window.fetch = async (u, o) => {
    const asked = u instanceof Request ? u.url : new URL(String(u), document.baseURI).href, to = fix(asked);
    const r = await f.call(window, to === asked ? u : u instanceof Request ? new Request(to, u) : to, o);
    if (to !== asked) Object.defineProperty(r, 'url', { value: asked }); // the router compares addresses
    return r;
  };
  for (const [C, k] of [[HTMLImageElement, 'src'], [HTMLScriptElement, 'src'], [HTMLMediaElement, 'src'], [HTMLSourceElement, 'src'], [HTMLLinkElement, 'href'], [HTMLVideoElement, 'poster'], [HTMLImageElement, 'srcset'], [HTMLSourceElement, 'srcset']]) {
    const d = Object.getOwnPropertyDescriptor(C.prototype, k);
    Object.defineProperty(C.prototype, k, { ...d, set(v) { if (k !== 'src' || !photo(this, v, (x) => d.set.call(this, x))) d.set.call(this, many(k, v)); } });
    const set = C.prototype.setAttribute;
    C.prototype.setAttribute = function (n, v) { if (n.toLowerCase() !== 'src' || k !== 'src' || !photo(this, v, (x) => set.call(this, n, x))) set.call(this, n, n.toLowerCase() === k ? many(k, v) : v); };
  }
  document.addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('img[data-photo]')) e.src = e.dataset.photo; for (const e of document.querySelectorAll('[style*="url("]')) e.setAttribute('style', css(e.getAttribute('style'))); });
  const pages = {"": "index.html"};
  addEventListener('click', (e) => { // links that would load a whole new page
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || a.target === '_blank' || a.hasAttribute('download')) return;
    const raw = a.getAttribute('href');
    if (raw.startsWith('#')) { // <base> would turn these into a page load
      e.preventDefault(); history.pushState(history.state, '', location.pathname + raw); dispatchEvent(new HashChangeEvent('hashchange'));
      document.getElementById(raw.slice(1))?.scrollIntoView(); return;
    }
    const u = new URL(a.href);
    if (u.origin !== location.origin) return;
    const p = u.pathname.replace(P, '').replace(/^\/|\/$/g, '');
    if (p in pages) { e.preventDefault(); location.assign(root.href + pages[p]); }
  });
  history.replaceState(history.state, '', P + (document.currentScript.dataset.path || '/') + location.hash);
})();
