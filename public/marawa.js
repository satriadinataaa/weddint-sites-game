// Marawa: the tall ceremonial banners that line the stone path in the opening film.
// Each one is painted on a small canvas of its own: the pole rises, the cloth unrolls, the wind takes it.
window.marawa = (() => {
  // How far in front of the house a pair stands, in house widths. Its size and its distance
  // from the middle follow the perspective of the path. A wide screen shows less of the path.
  const pairs = () => innerWidth > innerHeight ? [.045, .15] : [.07, .2, .42];
  const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2*t); };
  const settle = t => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + 2.4*t*t*t + 1.4*t*t; }; // lands with a small swing

  // The flat cloth: gold, maroon and plum along its length, narrow at the top, with songket diamonds.
  function weave(width, height) {
    const cloth = document.createElement('canvas');
    cloth.width = Math.ceil(width);
    cloth.height = Math.ceil(height);
    const ctx = cloth.getContext('2d');
    const reach = y => width * (.34 + .66 * smooth(y / .5));      // width at a height, both as a share
    const hem = x => height * (.86 + .13 * Math.pow(x, 1.6));     // the hem drops towards the free edge
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 0; i <= 30; i++) ctx.lineTo(reach(i / 30), height * .985 * i / 30);
    for (let i = 20; i >= 0; i--) ctx.lineTo(width * i / 20, hem(i / 20));
    ctx.closePath();
    ctx.clip();
    const stripe = (from, to, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) ctx.lineTo(reach(i / 30) * from, height * i / 30);
      for (let i = 30; i >= 0; i--) ctx.lineTo(reach(i / 30) * to, height * i / 30);
      ctx.fill();
    };
    stripe(0, .32, '#dba04a');
    stripe(.32, .68, '#8d1c34');
    stripe(.68, 1, '#34101f');
    const diamond = (x, y, w, h, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x, y - h); ctx.lineTo(x + w, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y);
      ctx.fill();
    };
    for (let i = 1; i < 12; i++) {
      const y = i / 12, w = reach(y);
      diamond(w * .5, height * y, w * .125, w * .2, '#e9b865');
      diamond(w * .5, height * y, w * .06, w * .1, '#6b1226');
      diamond(w * .16, height * (y + .04), w * .06, w * .09, '#8d1c34');
      diamond(w * .84, height * (y + .04), w * .06, w * .09, '#c98f45');
    }
    ctx.strokeStyle = '#ffdf9a';
    for (const [at, thick] of [[.32, .022], [.68, .022], [1, .07]]) {
      ctx.lineWidth = Math.max(1, width * thick);
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) ctx.lineTo(reach(i / 30) * at, height * i / 30);
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(2, width * .1);
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) ctx.lineTo(width * i / 20, hem(i / 20));
    ctx.stroke();
    return cloth;
  }

  function plant(home) {
    home.querySelectorAll('.marawa').forEach(old => old.remove());
    const dpr = Math.min(2, devicePixelRatio || 1);
    const banners = [];
    pairs().forEach((distance, pair) => {
      const half = .062 + .235 * distance, tall = half * 3.3;
      let cloth;
      for (const side of [-1, 1]) {
        const canvas = document.createElement('canvas');
        canvas.className = 'marawa';
        // The box runs from .06 inside the pole to .24 outside it, in pole heights.
        canvas.style.width = tall * 30 + '%';
        canvas.style.left = 50 + side * half * 136 - tall * (side < 0 ? 24 : 6) + '%';
        canvas.style.bottom = -distance * 250 - tall * 7.5 + '%';
        home.append(canvas);
        const unit = canvas.offsetWidth * dpr / .3;               // the pole's height in canvas pixels
        canvas.width = Math.round(unit * .3);
        canvas.height = Math.round(unit * 1.06);
        cloth ||= weave(unit * .15, unit * .64);
        banners.push({canvas, ctx:canvas.getContext('2d'), unit, side, pair, cloth});
      }
    });
    let shown;
    // Paints the moment `clock` milliseconds after the first pair begins to rise.
    return clock => {
      if (clock === shown) return;
      shown = clock;
      for (const banner of banners) paint(banner, clock - banner.pair * 380);
    };
  }

  function paint({canvas, ctx, unit, side, pair, cloth}, clock) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (clock <= 0) return;
    const rise = settle(clock / 900), open = .1 + .9 * settle((clock - 480) / 900);
    const t = clock / 1000 + pair * .7 + side * .35;
    ctx.setTransform(side, 0, 0, 1, unit * (side < 0 ? .24 : .06), unit * 1.03);   // the foot of the pole; outwards is +x
    ctx.fillStyle = 'rgba(48,14,20,' + .34 * smooth(clock / 500) + ')';
    ctx.beginPath();
    ctx.ellipse(0, 0, unit * .04, unit * .01, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(-unit, -unit * 1.1, unit * 2, unit * 1.1);
    ctx.save();
    ctx.clip();                                                    // the pole comes up out of the ground
    ctx.translate(0, unit * (1 - rise));
    ctx.rotate(Math.sin(t * 1.3) * .008);
    const columns = Math.max(8, Math.round(cloth.width / 3)), step = cloth.width / columns;
    for (let i = 0; i < columns; i++) {
      const u = i / columns, wave = t * 3.4 - u * 4.6;
      ctx.save();
      ctx.transform(1, 0, u * (.02 + .035 * Math.sin(t * 1.7 - u)), 1,
        i * step * open, -unit * .88 + unit * (Math.sin(wave) * .02 * u + (1 - open) * u * .05));
      ctx.drawImage(cloth, i * step, 0, step, cloth.height, 0, 0, step * open + .6, cloth.height);
      const light = Math.cos(wave) * (.1 + .24 * u);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = light > 0 ? 'rgba(255,226,170,' + light * .8 + ')' : 'rgba(34,4,14,' + -light * 1.3 + ')';
      ctx.fillRect(0, 0, step * open, cloth.height);
      ctx.restore();
    }
    // A slim gilded pole, finished with the same spire as the gonjong roofs.
    for (const [colour, thick] of [['#3b0d18', .017], ['#c98a3c', .0105], ['#ffdf9a', .003]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(.8, unit * thick);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -unit * .91);
      ctx.stroke();
    }
    ctx.fillStyle = '#f0c06a';
    ctx.strokeStyle = '#3b0d18';
    ctx.lineWidth = Math.max(.7, unit * .0045);
    ctx.beginPath();
    ctx.moveTo(-unit * .013, -unit * .9);
    ctx.bezierCurveTo(-unit * .026, -unit * .935, -unit * .005, -unit * .945, 0, -unit * 1.02);
    ctx.bezierCurveTo(unit * .005, -unit * .945, unit * .026, -unit * .935, unit * .013, -unit * .9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -unit * .897, unit * .018, unit * .008, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  return {plant};
})();
