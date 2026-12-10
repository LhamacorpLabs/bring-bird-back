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
    if (svg.hasAttribute(HIDDEN_SVG_ATTR)) return;

    // Hide the original instead of removing it: the svg is owned by React,
    // and removing it can break React's reconciliation on re-render.
    if (!svg.nextElementSibling?.hasAttribute(BIRD_IMG_ATTR)) {
        svg.after(createBirdIcon(svg));
    }
    svg.style.display = 'none';
    svg.setAttribute(HIDDEN_SVG_ATTR, 'true');
}

function replaceLogos() {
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
    for (const link of document.querySelectorAll('link[rel*="icon"]')) {
        if (link.href !== customIconURL) link.href = customIconURL;
    }
}

function replaceBirdElements() {
    replaceLogos();
    replaceFavicon();
}

// X mutates the DOM constantly; batch work to at most once per frame.
let scheduled = false;
function scheduleReplace() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        replaceBirdElements();
    });
}

replaceBirdElements();

// Also catches in-app (SPA) navigation, since it re-renders the page, and
// favicon href changes.
new MutationObserver(scheduleReplace).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href']
});
