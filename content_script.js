const api = typeof browser !== 'undefined' ? browser : chrome;
const BIRD_URL = api.runtime.getURL('icons/bird-96.png');

const BIRD_ATTR = 'data-bird-replaced';
const HIDDEN_ATTR = 'data-bird-hidden';
const SCALE = 1.3;
const DEFAULT_SIZE = 24;

const LOGO_SELECTOR = 'a[aria-label="X"] svg, h1 a svg';
const X_LOGO_PATHS = [
    'M18.244 2.25h3.308l-7.227 8.26',
    'm21.62 21.5-7.47-10.9 6.97-8.1'
];

function createBird(svg) {
    const width = svg.getBoundingClientRect().width;
    const size = Math.round((width >= 16 && width <= 64 ? width : DEFAULT_SIZE) * SCALE);

    const img = document.createElement('img');
    img.src = BIRD_URL;
    img.alt = '';
    img.setAttribute(BIRD_ATTR, '');
    img.style.cssText =
        `width:${size}px!important;height:${size}px!important;` +
        `min-width:${size}px!important;max-width:none!important;flex:none!important;vertical-align:middle;`;
    return img;
}

function replaceLogo(svg) {
    const hasBird = svg.nextElementSibling?.hasAttribute(BIRD_ATTR);
    if (hasBird && svg.style.display === 'none') return;

    if (!hasBird) svg.after(createBird(svg));
    svg.style.setProperty('display', 'none', 'important');
    svg.setAttribute(HIDDEN_ATTR, '');
}

function replaceLogos() {
    for (const img of document.querySelectorAll(`img[${BIRD_ATTR}]`)) {
        if (!img.previousElementSibling?.hasAttribute(HIDDEN_ATTR)) img.remove();
    }

    document.querySelectorAll(LOGO_SELECTOR).forEach(replaceLogo);

    for (const path of document.querySelectorAll('svg path')) {
        const d = path.getAttribute('d');
        if (d && X_LOGO_PATHS.some(prefix => d.startsWith(prefix))) {
            replaceLogo(path.closest('svg'));
        }
    }
}

function replaceFavicon() {
    const links = document.querySelectorAll('link[rel*="icon"]');
    for (const link of links) {
        if (link.href !== BIRD_URL) link.href = BIRD_URL;
    }

    if (links.length === 0 && document.head) {
        const link = document.createElement('link');
        link.rel = 'icon';
        link.href = BIRD_URL;
        document.head.appendChild(link);
    }
}

let logosScheduled = false;
function scheduleLogos() {
    if (logosScheduled) return;
    logosScheduled = true;
    requestAnimationFrame(() => {
        logosScheduled = false;
        replaceLogos();
    });
}

replaceLogos();
replaceFavicon();

new MutationObserver(() => {
    replaceFavicon();
    scheduleLogos();
}).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href', 'rel']
});
