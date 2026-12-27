/**
 * Draws the icon of the app in every shape the stores want, into assets/images.
 * Run: node scripts/app-icon.js (needs playwright, which is not a dependency of the app)
 */
const path = require('path');
const { chromium } = require('playwright');

const GREEN = '#0B5D41';
const YELLOW = '#FFC72C';
const OUT = path.join(__dirname, '..', 'assets', 'images');

/** The front of a bus, 100 wide and 112 tall. In one colour, what is not white is a hole. */
const bus = (one) => {
  const hole = one ? 'black' : GREEN;
  const shape = `
    <rect x="14" y="98" width="18" height="14" rx="5" fill="white"/><rect x="68" y="98" width="18" height="14" rx="5" fill="white"/>
    <rect x="-2" y="36" width="9" height="26" rx="4.5" fill="white"/><rect x="93" y="36" width="9" height="26" rx="4.5" fill="white"/>
    <rect x="8" y="0" width="84" height="104" rx="17" fill="white"/>
    <rect x="26" y="9" width="48" height="11" rx="5.5" fill="${one ? 'black' : YELLOW}"/>
    <rect x="17" y="28" width="66" height="42" rx="8" fill="${hole}"/>
    <circle cx="25" cy="86" r="6.5" fill="${hole}"/><circle cx="75" cy="86" r="6.5" fill="${hole}"/>
    <rect x="39" y="83" width="22" height="6" rx="3" fill="${hole}"/>`;
  return one ? `<mask id="m" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="130">${shape}</mask><rect x="-10" y="-10" width="120" height="130" fill="white" mask="url(#m)"/>` : shape;
};

/** `share`: how much of the picture the bus takes from top to bottom. */
const picture = ({ width, height = width, share, background, one, radius = 0 }) => {
  const scale = (height * share) / 112;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    ${background ? `<rect width="100%" height="100%" rx="${radius}" fill="${background}"/>` : ''}
    <g transform="translate(${(width - 100 * scale) / 2} ${(height - 112 * scale) / 2}) scale(${scale})">${share ? bus(one) : ''}</g></svg>`;
};

const FILES = {
  'icon.png': { width: 1024, share: 0.6, background: GREEN },
  // Android cuts the edges into any shape: the bus stays in the middle.
  'android-icon-foreground.png': { width: 512, share: 0.42 },
  'android-icon-background.png': { width: 512, share: 0, background: GREEN },
  'android-icon-monochrome.png': { width: 432, share: 0.42, one: true },
  'splash-icon.png': { width: 228, share: 0.96 },
  'favicon.png': { width: 48, share: 0.72, background: GREEN, radius: 10 },
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, options] of Object.entries(FILES)) {
    await page.setViewportSize({ width: options.width, height: options.width });
    await page.setContent(`<body style="margin:0">${picture(options)}</body>`);
    await page.screenshot({ path: path.join(OUT, name), omitBackground: true });
  }
  await browser.close();
})();
