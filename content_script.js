// Cross-browser compatibility for Chrome and Firefox
const runtime = (typeof browser !== 'undefined') ? browser : chrome;
const customIconURL = runtime.runtime.getURL("icons/bird.png");

const BIRD_IMG_ATTR = 'data-bird-replaced';
const HIDDEN_SVG_ATTR = 'data-bird-hidden';
const SCALE_FACTOR = 1.3; // 30% bigger than the original logo
const DEFAULT_SIZE = 24;

const MAIN_LOGO_SELECTORS = [
    'header h1 a svg',
    'header a[aria-label="X"] svg',
    'header [role="banner"] a svg',
    'h1[role="heading"] a svg',
    'header a[href="/"] svg',
    'a[aria-label="X"] svg',
    'h1 a svg',
    '[data-testid="SideNav_AccountSwitcher_Button"] ~ * h1 a svg'
];

function isMainLogo(svg) {
    const parentLink = svg.closest('a');
    if (!parentLink) return false;

    // Never touch the "Home" tab.
    if (parentLink.getAttribute('data-testid') === 'AppTabBar_Home_Link') return false;

    // X's header logo is the only link labelled "X" or wrapped in the page's h1.
    // (Don't exclude nav/SideNav: X has put the logo inside them.)
    return parentLink.getAttribute('aria-label') === 'X' ||
        parentLink.closest('h1') !== null ||
        parentLink.getAttribute('href') === '/';
}

function getIconSize(svg, dimension) {
    // Only trust plain pixel attributes: X now uses width="1em", which parseInt reads as 1.
    const attr = svg.getAttribute(dimension) || '';
    const fromAttr = /^\d+(\.\d+)?(px)?$/.test(attr) ? parseFloat(attr) : 0;
    if (fromAttr >= 16 && fromAttr <= 64) return fromAttr;
    // X sizes its logo with CSS: use the rendered size, but only when it's a
    // plausible icon size (a huge value means the svg fills a larger box).
    const rect = svg.getBoundingClientRect();
    const rendered = dimension === 'width' ? rect.width : rect.height;
    return rendered >= 16 && rendered <= 64 ? rendered : DEFAULT_SIZE;
}

function createBirdIcon(svg) {
    const img = document.createElement('img');
    img.src = customIconURL;
    img.alt = '';
    img.setAttribute(BIRD_IMG_ATTR, 'true');
    const w = Math.round(getIconSize(svg, 'width') * SCALE_FACTOR) + 'px';
    const h = Math.round(getIconSize(svg, 'height') * SCALE_FACTOR) + 'px';
    // !important + flex:none so X's flex/grid/CSS rules can't shrink it to a dot.
    img.style.cssText =
        `width:${w} !important;height:${h} !important;min-width:${w} !important;` +
        `min-height:${h} !important;max-width:none !important;max-height:none !important;` +
        'flex:none !important;display:inline-block !important;vertical-align:middle;object-fit:contain;';
    return img;
}

function replaceMainLogo() {
    for (const selector of MAIN_LOGO_SELECTORS) {
        for (const svg of document.querySelectorAll(selector)) {
            if (svg.hasAttribute(HIDDEN_SVG_ATTR) || !isMainLogo(svg)) continue;

            // Hide the original instead of removing it: the svg is owned by React,
            // and removing it can break React's reconciliation on re-render.
            const next = svg.nextElementSibling;
            if (!next || !next.hasAttribute(BIRD_IMG_ATTR)) {
                svg.after(createBirdIcon(svg));
            }
            svg.style.display = 'none';
            svg.setAttribute(HIDDEN_SVG_ATTR, 'true');
            return;
        }
    }
}

// Catches X logos outside the header (loading splash, logged-out pages, etc.)
// by recognizing the logo's svg path instead of its position in the page.
const X_LOGO_PATH_PREFIXES = [
    'M18.244 2.25h3.308l-7.227 8.26',
    'm21.62 21.5-7.47-10.9 6.97-8.1'
];

function replaceOtherLogos() {
    for (const path of document.querySelectorAll('svg path')) {
        const d = path.getAttribute('d');
        if (!d || !X_LOGO_PATH_PREFIXES.some(p => d.startsWith(p))) continue;
        const svg = path.closest('svg');
        if (!svg || svg.hasAttribute(HIDDEN_SVG_ATTR)) continue;

        const next = svg.nextElementSibling;
        if (!next || !next.hasAttribute(BIRD_IMG_ATTR)) {
            const img = createBirdIcon(svg);
            svg.after(img);
        }
        svg.style.display = 'none';
        svg.setAttribute(HIDDEN_SVG_ATTR, 'true');
    }
}

const FAVICON_ATTR = 'data-bird-favicon';

function replaceFavicon() {
    // X swaps/adds icon links (notification badge, theme variants, type/sizes/media
    // attributes), and the browser may pick one of those over ours. So drop every
    // icon link that isn't ours and keep exactly one of our own in <head>.
    // Running at document_start: <head> may not exist yet; the observer retries.
    const head = document.head;
    if (!head) return;
    for (const link of document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]')) {
        if (!link.hasAttribute(FAVICON_ATTR)) link.remove();
    }
    let ours = document.querySelector(`link[${FAVICON_ATTR}]`);
    if (!ours) {
        ours = document.createElement('link');
        ours.setAttribute(FAVICON_ATTR, 'true');
        ours.rel = 'icon';
        ours.type = 'image/png';
        ours.href = customIconURL;
        head.appendChild(ours);
    } else if (ours.href !== customIconURL) {
        ours.href = customIconURL;
    }
}

function replaceBirdElements() {
    replaceMainLogo();
    replaceOtherLogos();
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
