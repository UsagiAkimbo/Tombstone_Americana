const base = process.argv[2];
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const fs = require('fs');
const src = fs.readFileSync(base + '/js/minimap.js', 'utf8');
const ICON = {}; for (const k of ['track', 'plus', 'minus', 'sun', 'mail']) { const m = src.match(new RegExp(k + ": '(<svg[^']+)'")); ICON[k] = m[1].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" ').replace(/currentColor/g, '#3a2208'); }
(async () => {
  const names = [['02-town-tracking', 'Tracking on in Saltlick'], ['03-quest-arrow', 'Quest area off the map'], ['06-indoors-saloon', 'Inside the saloon'], ['08-gallows', 'Gallows Flats flags']];
  const c = createCanvas(4 * 300, 380), x = c.getContext('2d'); x.fillStyle = '#5a4630'; x.fillRect(0, 0, c.width, c.height);
  const ic = {}; for (const k in ICON) ic[k] = await loadImage(Buffer.from(ICON[k]));
  for (let i = 0; i < names.length; i++) {
    const im = await loadImage('out/' + names[i][0] + '.png'), ox = i * 300 + 42, oy = 20;
    x.drawImage(im, ox, oy, 216, 250);
    const btn = (bx, by, k, night) => { const X = ox + bx, Y = oy + 26 + by; const g = x.createRadialGradient(X - 4, Y - 4, 1, X, Y, 12); if (night) { g.addColorStop(0, '#3a4a6a'); g.addColorStop(1, '#0a0e18'); } else { g.addColorStop(0, '#fff1bc'); g.addColorStop(0.45, '#d9a94c'); g.addColorStop(1, '#4a3008'); } x.beginPath(); x.arc(X, Y, 12, 0, 6.283); x.fillStyle = g; x.fill(); x.strokeStyle = '#1e1204'; x.stroke(); x.drawImage(ic[k], X - 9, Y - 9, 18, 18); };
    btn(37, 37, 'track'); btn(179, 37, 'sun', false); btn(203, 142, 'plus'); btn(193, 170, 'minus'); if (i === 0) btn(13, 142, 'mail');
    x.fillStyle = '#f0e0c0'; x.font = '15px Georgia'; x.textAlign = 'center'; x.fillText(names[i][1], ox + 108, 300);
  }
  x.font = '13px Georgia'; x.fillStyle = '#d8c8a8'; x.fillText('Rendered off-screen in the cloud from the 0.28 code, with a simplified terrain colouring; the game draws its own painted terrain.', 600, 350);
  fs.writeFileSync(process.argv[3], c.toBuffer('image/png'));
})();
