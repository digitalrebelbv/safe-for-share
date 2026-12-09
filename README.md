# Safe to Share (Lead with Humanity edition)

White-labelled, installable version of the Women Build Safety Safe to Share tool, for Urban Curry Consulting.
Design: https://claude.ai/artifact/SHCvwSp69aWJ4qxE43MnoU

Static files only, no build step. Upload only the site/ folder to an HTTPS static host (Cloudflare Pages, Netlify).
This README stays out of the upload. A service worker needs HTTPS (or localhost) to install.

- site/engine.js is the detection engine copied from women-build-safety-homepage/src/tools/safe-to-share.html,
  plus two manual types (CONTACT, NUMBER). Keep the two in step when the engine changes.
- The CSP allows same-origin only; connect-src stays 'self'. Nothing typed is ever sent anywhere.
- site/_headers repeats the CSP as a real header (adds frame-ancestors) on Cloudflare Pages and Netlify.
- After changing any file, bump CACHE in site/sw.js so installed apps pick up the update.

Local test: cd site && python3 -m http.server 8765, then open http://127.0.0.1:8765/
