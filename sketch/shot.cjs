// Usage: node sketch/shot.cjs [v5.html] — writes sketch-light.png and sketch-dark.png (playwright is a devDependency).
const { chromium } = require('playwright');
const page = process.argv[2] ?? 'v5.html';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1.5 });
  for (const t of ['light', 'dark']) {
    await p.goto('file://' + __dirname + '/' + page + '?theme=' + t);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1600);
    await p.screenshot({ path: `sketch-${t}.png`, fullPage: true });
  }
  await b.close();
})();
