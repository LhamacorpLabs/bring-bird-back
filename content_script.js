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
    '[data-testid="SideNav_AccountSwitcher_Button"] ~ * h1 a svg'
];

function isMainLogo(svg) {
    const parentLink = svg.closest('a');
    if (!parentLink) return false;

    // Skip the "Home" tab and anything else in the navigation sidebar.
    if (parentLink.getAttribute('data-testid') === 'AppTabBar_Home_Link') return false;
    if (svg.closest('[data-testid*="SideNav"]') || svg.closest('nav[role="navigation"]')) return false;

    return parentLink.getAttribute('href') === '/' ||
        parentLink.getAttribute('aria-label') === 'X' ||
        parentLink.closest('h1') !== null;
}

function getIconSize(svg, dimension) {
    // Use only the svg's attribute, not its rendered size: X's logo svg has no
    // width/height attributes and sits in a larger box, which made the bird huge.
    const fromAttr = parseInt(svg.getAttribute(dimension), 10);
    return fromAttr > 0 ? fromAttr : DEFAULT_SIZE;
}

function createBirdIcon(svg) {
    const img = document.createElement('img');
    img.src = customIconURL;
    img.alt = '';
    img.setAttribute(BIRD_IMG_ATTR, 'true');
    img.style.width = Math.round(getIconSize(svg, 'width') * SCALE_FACTOR) + 'px';
    img.style.height = Math.round(getIconSize(svg, 'height') * SCALE_FACTOR) + 'px';
    img.style.verticalAlign = 'middle';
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
const X_LOGO_PATH_PREFIX = 'M18.244 2.25h3.308l-7.227 8.26';

function replaceOtherLogos() {
    for (const path of document.querySelectorAll('svg path')) {
        const d = path.getAttribute('d');
        if (!d || !d.startsWith(X_LOGO_PATH_PREFIX)) continue;
        const svg = path.closest('svg');
        if (!svg || svg.hasAttribute(HIDDEN_SVG_ATTR)) continue;

        const rect = svg.getBoundingClientRect();
        const next = svg.nextElementSibling;
        if (!next || !next.hasAttribute(BIRD_IMG_ATTR)) {
            const img = createBirdIcon(svg);
            // These logos are sized by CSS, so use the rendered size when known.
            if (!svg.getAttribute('width') && rect.width > 0 && rect.height > 0) {
                img.style.width = Math.round(rect.width) + 'px';
                img.style.height = Math.round(rect.height) + 'px';
            }
            svg.after(img);
        }
        svg.style.display = 'none';
        svg.setAttribute(HIDDEN_SVG_ATTR, 'true');
    }
}

function replaceFavicon() {
    // X swaps the favicon href (e.g. for the notification badge), so compare the
    // href each time instead of marking the link as done.
    for (const link of document.querySelectorAll('link[rel*="icon"]')) {
        if (link.href !== customIconURL) {
            link.href = customIconURL;
        }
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
