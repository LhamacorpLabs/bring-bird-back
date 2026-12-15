// Cross-browser compatibility for Chrome and Firefox
const runtime = (typeof browser !== 'undefined') ? browser : chrome;
const customIconURL = runtime.runtime.getURL("icons/bird-96.png");

const BIRD_IMG_ATTR = 'data-bird-replaced';
const HIDDEN_SVG_ATTR = 'data-bird-hidden';
const SCALE_FACTOR = 1.3; // 30% bigger than the original logo
const DEFAULT_SIZE = 24;

// The header logo is found by its link (so a changed svg path still works)...
const LOGO_SELECTOR = 'a[aria-label="X"] svg, h1 a svg';
// ...and any other X logo (loading splash, logged-out pages) by its svg path.
const X_LOGO_PATH_PREFIXES = [
    'M18.244 2.25h3.308l-7.227 8.26',
    'm21.62 21.5-7.47-10.9 6.97-8.1'
];

function createBirdIcon(svg) {
    // Use the rendered size, but only if it's a plausible icon size: a huge value
    // means the svg fills a larger box. (Don't read the width attribute: X uses "1em".)
    const rendered = svg.getBoundingClientRect().width;
    const size = Math.round((rendered >= 16 && rendered <= 64 ? rendered : DEFAULT_SIZE) * SCALE_FACTOR);

    const img = document.createElement('img');
    img.src = customIconURL;
    img.alt = '';
    img.setAttribute(BIRD_IMG_ATTR, 'true');
    // !important + flex:none so X's flex/grid/CSS rules can't shrink it to a dot.
    img.style.cssText =
        `width:${size}px!important;height:${size}px!important;` +
        `min-width:${size}px!important;max-width:none!important;flex:none!important;vertical-align:middle;`;
    return img;
}

function replaceLogo(svg) {
    const hasBird = svg.nextElementSibling?.hasAttribute(BIRD_IMG_ATTR);
    // Done already, unless React re-rendered and reset the svg's style.
    if (hasBird && svg.style.display === 'none') return;

    // Hide the original instead of removing it: the svg is owned by React,
    // and removing it can break React's reconciliation on re-render.
    if (!hasBird) {
        svg.after(createBirdIcon(svg));
    }
    svg.style.setProperty('display', 'none', 'important');
    svg.setAttribute(HIDDEN_SVG_ATTR, 'true');
}

function replaceLogos() {
    // Drop birds whose svg React removed or replaced, so no stray duplicates remain.
    for (const img of document.querySelectorAll(`img[${BIRD_IMG_ATTR}]`)) {
        if (!img.previousElementSibling?.hasAttribute(HIDDEN_SVG_ATTR)) img.remove();
    }

    document.querySelectorAll(LOGO_SELECTOR).forEach(replaceLogo);

    for (const path of document.querySelectorAll('svg path')) {
        const d = path.getAttribute('d');
        if (d && X_LOGO_PATH_PREFIXES.some(prefix => d.startsWith(prefix))) {
            replaceLogo(path.closest('svg'));
        }
    }
}

function replaceFavicon() {
    // Point every icon link at the bird. rel*= (not ~=) on purpose: it also matches
    // apple-touch-icon, which some browsers use for the tab/sidebar icon. X re-sets
    // the href (e.g. notification badge), so compare each time.
    const links = document.querySelectorAll('link[rel*="icon"]');
    for (const link of links) {
        if (link.href !== customIconURL) link.href = customIconURL;
    }
    // No icon link at all (e.g. X removed it): the browser would fall back to
    // /favicon.ico, the X logo. Add our own.
    if (links.length === 0 && document.head) {
        const link = document.createElement('link');
        link.rel = 'icon';
        link.href = customIconURL;
        document.head.appendChild(link);
    }
}

function isFaviconMutation(m) {
    if (m.type === 'attributes') return m.target.nodeName === 'LINK';
    for (const nodes of [m.addedNodes, m.removedNodes]) {
        for (const n of nodes) {
            if (n.nodeName === 'LINK' || n.nodeName === 'HEAD') return true;
        }
    }
    return false;
}

// X mutates the DOM constantly; batch logo work to at most once per frame.
// (rAF is paused in background tabs, which is fine for logos: nobody sees them.)
let scheduled = false;
function scheduleLogos() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        replaceLogos();
    });
}

replaceLogos();
replaceFavicon();

// The favicon, however, is visible while the tab is in the background, which is
// exactly when X swaps it (notification badge). So fix it synchronously in the
// observer callback rather than waiting for a frame that won't come until the
// tab is focused again. Also catches in-app (SPA) navigation.
new MutationObserver(mutations => {
    if (mutations.some(isFaviconMutation)) replaceFavicon();
    scheduleLogos();
}).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href', 'rel']
});

// Safety nets: re-check when the tab is shown again or restored from the
// back/forward cache, and periodically (timers still run in background tabs,
// throttled to about once a second, so this costs nothing).
document.addEventListener('visibilitychange', replaceFavicon);
window.addEventListener('pageshow', replaceFavicon);
setInterval(replaceFavicon, 5000);
