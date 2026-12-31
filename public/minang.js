const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const welcome = $('#welcome');
const albumShell = $('#albumShell');
const filmControl = $('#filmControl');
const gate = $('#gate');
const skipIntro = $('#skipIntro');
let introAnimations = [];
let introRun = 0;
function updateFilmControl(label) {
  filmControl.textContent = label;
  filmControl.setAttribute('aria-label', label + ' animasi pembuka');
}
// Resolves once an image has loaded or failed. Safari may never settle img.decode().
function settled(image) {
  return image.complete ? Promise.resolve() : new Promise(done => {
    image.addEventListener('load', done, {once:true});
    image.addEventListener('error', done, {once:true});
  });
}
function endIntro() {
  gate.hidden = true;
  welcome.classList.remove('opening');
  if (document.activeElement === skipIntro) $('#enterAlbum').focus({preventScroll:true});
  skipIntro.hidden = true;
  welcome.classList.remove('paused');
  updateFilmControl('Putar ulang');
}
// Ornaments of the film: the medallion's other half, gold flecks and butterflies.
const flock = $('.gate-flock');
$('.gate-leaf.right img').after($('.gate-medal').cloneNode(true));
document.querySelectorAll('.gate-leaf.right .gate-medal [id]').forEach(part => part.removeAttribute('id'));
for (let i = 0; i < 40; i++) flock.append(document.createElement('i'));
for (let i = 0; i < 5; i++) {
  const butterfly = document.createElement('span');
  butterfly.append(document.createElement('b'));
  flock.append(butterfly);
}
const penTip = document.createElement('u');
flock.append(penTip);
const birds = $('.gate-birds');
for (let i = 0; i < 8; i++) {
  const bird = document.createElement('span');
  bird.append(document.createElement('b'));
  birds.append(bird);
}
// Lit windows and door: left, top, width and height as a share of the house drawing, from the door outwards.
// The opening page keeps them lit; in the film they come on one by one.
const WINDOWS = [[48.67,81.17,2.8,9.67],[42.8,81.17,2,7],[55.27,81,2,7.17],[42.87,56.83,1.93,6.17],[55.33,56.83,1.87,6.17],
  [36.73,81,2,7.17],[61.33,81.17,2,7],[36.8,56.5,1.87,6.5],[61.4,56.5,1.87,6.5],[30.67,81,2.07,7.17],[67.4,81,1.93,7.17],
  [24.93,80.67,1.93,7.5],[73.2,80.67,2,7.5]];
// The tips of the gonjong roofs, from the middle outwards.
const TIPS = [[50,40.5],[50,12.5],[31.5,18],[68.5,18],[19.3,13],[80.7,13],[12.1,7],[87.9,7],[6.7,1.8],[93.3,1.8]];
for (const house of document.querySelectorAll('.homestead > .house')) {
  const lights = document.createElement('div');
  lights.className = 'lights';
  WINDOWS.forEach(([left, top, width, height]) => {
    const pane = document.createElement('i');
    Object.assign(pane.style, {left:left + '%', top:top + '%', width:width + '%', height:height + '%'});
    lights.append(pane);
  });
  house.after(lights);
}
const roofLights = $('.gate-palace .lights');
TIPS.forEach(([left, top]) => {
  const glint = document.createElement('b');
  Object.assign(glint.style, {left:left + '%', top:top + '%'});
  roofLights.append(glint);
});
// Resolves when the browser draws at full speed again, or after 1.5 seconds at the latest.
function steady() {
  return new Promise(done => {
    const began = performance.now();
    let last = began, calm = 0;
    requestAnimationFrame(function frame(now) {
      calm = now - last < 34 ? calm + 1 : 0;
      last = now;
      if (calm > 4 || now - began > 1500) done(); else requestAnimationFrame(frame);
    });
  });
}
// The whole film lasts ten seconds, up to the last line of text. The carved gate opens (1 s) and the
// camera walks through it and through a gapura (4.4 s) towards the rumah gadang. Banners rise along
// the path (4.4 s), birds cross the sky (5 s), the house lights up (6.2 s), the couple arrives
// (7.8 s) and their names are written (8.7 s). The house ends exactly where the opening page has it,
// so one dissolves into the other.
async function playIntro() {
  const run = ++introRun;
  introAnimations.forEach(animation => animation.cancel());
  introAnimations = [];
  gate.hidden = false;
  gate.classList.remove('ready', 'playing');
  welcome.classList.add('opening', 'live');
  welcome.classList.remove('paused');
  welcome.scrollTop = 0;
  skipIntro.hidden = false;
  updateFilmControl('Jeda');
  await Promise.race([
    Promise.all([...[...gate.querySelectorAll('img'), $('.intro-couple')].map(settled),
      document.fonts.load('40px Italianno').catch(() => {})]), // the handwriting is measured below
    new Promise(done => setTimeout(done, 9000))
  ]);
  if (run !== introRun) return;
  // Without the gate artwork there is nothing to open: show the page itself.
  if (![...gate.querySelectorAll('.gate-stage img')].every(image => image.naturalWidth)) return endIntro();
  gate.classList.add('ready');

  const WALK = 5250; // the walk to the house, in milliseconds
  const stage = $('.gate-stage');
  const width = innerWidth, height = innerHeight;
  const stageWidth = stage.offsetWidth, stageHeight = stage.offsetHeight;
  // The doorway is 460 x 960 on the 2400 x 1600 drawing, centred at 50% / 60%.
  const through = 1.15 * Math.max(width / (stageWidth * 460/2400), (height/2 + stageHeight*.1) / (stageHeight*.3));
  // Equal zoom ratios per step read as a steady walk; a linear scale would lurch at the start.
  const walk = Array.from({length:25}, (_, i) => {
    const t = i / 24, eased = t * t * (3 - 2*t);
    return {transform:'scale(' + Math.pow(through, eased) + ')', opacity:t < .8 ? 1 : (1 - t) / .2};
  });
  const rest = $('.intro-palace').getBoundingClientRect();
  const palace = $('.gate-palace');
  Object.assign(palace.style, {left:rest.left + 'px', top:rest.top + 'px', width:rest.width + 'px'});
  const far = Math.min(.62, stageWidth * 460/2400 * .92 / rest.width);
  const aside = width/2 - rest.left - rest.width/2, lower = height*.66 - rest.bottom;
  // It stays centred in the doorway while drawing nearer, and only then drifts to its place.
  const smooth = t => t * t * (3 - 2*t);
  const approach = Array.from({length:25}, (_, i) => {
    const near = smooth(i / 24), drift = smooth(Math.max(0, i/24 - .45) / .55);
    return {transform:'translate(' + aside*(1 - drift) + 'px,' + lower*(1 - near) + 'px) scale(' + Math.pow(far, 1 - near) + ')'};
  });

  const paintBanners = window.marawa?.plant(palace);

  const soft = 'cubic-bezier(.45,.05,.25,1)';
  const add = (target, frames, delay, duration, easing = 'ease-in-out', extra = {}) => {
    const animation = (typeof target === 'string' ? $(target) : target)
      .animate(frames, {delay, duration, easing, fill:'both', ...extra});
    introAnimations.push(animation);
    return animation;
  };
  add('.gate-veil', [{opacity:.99},{opacity:0}], 0, 450, 'ease-out');
  add('.gate-seam', [{opacity:0},{opacity:1, offset:.6},{opacity:0}], 650, 950);
  add('.gate-glow', [{opacity:0},{opacity:1, offset:.2},{opacity:.85, offset:.45},{opacity:0}], 700, 1950);
  // The wax seal presses in, gives way, and the doors part.
  add('.gate-lock', [
    {transform:'scale(1)', opacity:1}, {transform:'scale(.93)', opacity:1, offset:.45},
    {transform:'scale(1.06)', opacity:1, offset:.65}, {transform:'scale(1.4)', opacity:0}
  ], 700, 550);
  // Gold lines draw the medallion on the doors, then it fills in.
  document.querySelectorAll('.medal-lines path').forEach((path, i) =>
    add(path, [{strokeDashoffset:1},{strokeDashoffset:0}], 60 + (i % 5) * 60, 560));
  document.querySelectorAll('.medal-base,.medal-fill').forEach(part =>
    add(part, [{opacity:0},{opacity:1}], part.matches('.medal-base') ? 0 : 330, 400, 'ease-out'));
  // A second, free-standing gate waits on the stone path. It keeps to the path while the
  // view drifts, and the camera walks through it well after the first one.
  const PASS = .74; // the share of the walk after which it is behind us
  const gapura = $('.gapura');
  const gapuraWidth = gapura.offsetWidth, gapuraHeight = gapura.offsetHeight;
  const start = stageWidth * 460/2400 * .55 / gapuraWidth;
  const passed = 1.1 * Math.max((width + 2*Math.abs(aside)) / (gapuraWidth * .674), height*.66 / (gapuraHeight * .387));
  add(gapura, Array.from({length:51}, (_, i) => {
    const t = i / 50, drift = smooth(Math.max(0, t - .45) / .55), near = Math.pow(smooth(Math.min(1, t / PASS)), 1.5);
    const horizon = rest.bottom + lower*(1 - smooth(t)) - height*.035;
    return {
      transform:'translate(' + (width/2 - aside*drift) + 'px,' + horizon + 'px) scale(' + start * Math.pow(passed / start, near) + ')',
      opacity:t < PASS ? 1 : 0
    };
  }), 1350, WALK, 'linear');
  add('.arch-beads', [{transform:'skewX(0)'},{transform:'skewX(5deg)'},{transform:'skewX(-4deg)'},{transform:'skewX(5deg)'},{transform:'skewX(-3deg)'}], 1350, 3400);
  // Flecks and butterflies leave the doorway in fixed directions, so every play looks composed.
  const reach = Math.hypot(width, height) / 2;
  const flecks = [...flock.querySelectorAll('i')];
  flecks.slice(0, 26).forEach((fleck, i) => {
    const angle = i * 2.39996, far = reach * (.35 + .6 * ((i * 7) % 10) / 10), size = 4 + (i * 5) % 6;
    const x = Math.cos(angle) * far, y = Math.sin(angle) * far * .8 - height * .08;
    fleck.style.width = fleck.style.height = size + 'px';
    add(fleck, [
      {transform:'translate(0,0) rotate(45deg) scale(0)', opacity:0},
      {transform:'translate(' + x*.45 + 'px,' + y*.5 + 'px) rotate(135deg) scale(1)', opacity:1, offset:.4},
      {transform:'translate(' + x + 'px,' + (y + height*.05) + 'px) rotate(260deg) scale(.5)', opacity:0}
    ], 1050 + (i % 9) * 55, 2100, 'cubic-bezier(.15,.6,.4,1)');
  });
  // The rest drift up around the couple as they arrive.
  const couple = $('.intro-couple').getBoundingClientRect();
  const ring = couple.width * 1.02;
  Object.assign($('.intro-halo').style, {width:ring + 'px', height:ring + 'px', left:couple.left + (couple.width - ring)/2 + 'px', top:couple.top + (couple.height - ring)*.45 + 'px'});
  flecks.slice(26).forEach((fleck, i) => {
    const x = couple.left + couple.width * (.5 + .62 * Math.sin(i * 2.4)) - width/2;
    const y = couple.bottom - couple.height * (.1 + .5 * ((i * 5) % 7) / 7) - height*.58, size = 3 + (i * 5) % 5;
    fleck.style.width = fleck.style.height = size + 'px';
    add(fleck, [
      {transform:'translate(' + x + 'px,' + y + 'px) rotate(45deg) scale(0)', opacity:0},
      {transform:'translate(' + (x + 10) + 'px,' + (y - height*.09) + 'px) rotate(135deg) scale(1)', opacity:.95, offset:.4},
      {transform:'translate(' + (x - 6) + 'px,' + (y - height*.2) + 'px) rotate(225deg) scale(.4)', opacity:0}
    ], 7800 + (i % 7) * 90, 1500, 'ease-out');
  });
  [[-.40,-.30,.9],[.42,-.36,1],[-.46,.10,.7],[.36,.06,.75],[.08,-.46,.6]].forEach(([x, y, size], i) => {
    const px = x * width, py = y * height, tilt = x < 0 ? -24 : 24;
    add(flock.querySelectorAll('span')[i], [
      {transform:'translate(0,0) rotate(0deg) scale(.1)', opacity:0},
      {transform:'translate(' + px*.12 + 'px,' + py*.5 + 'px) rotate(' + -tilt/2 + 'deg) scale(' + size*.6 + ')', opacity:1, offset:.25},
      {transform:'translate(' + px*.62 + 'px,' + py*.62 + 'px) rotate(' + tilt + 'deg) scale(' + size*1.05 + ')', opacity:1, offset:.62},
      {transform:'translate(' + px*1.45 + 'px,' + py*1.5 + 'px) rotate(' + tilt*.6 + 'deg) scale(' + size*1.35 + ')', opacity:0}
    ], 1250 + i*170, 3500, 'ease-in-out');
  });
  document.querySelectorAll('.gate-leaf').forEach((leaf, i) => {
    add(leaf, [{transform:'rotateY(0deg)'},{transform:'rotateY(' + (i ? -98 : 98) + 'deg)'}], 1000, 1750, soft);
    add(leaf.querySelector('i'), [{opacity:0},{opacity:.7}], 1000, 1750, soft);
  });
  add(stage, walk, 1350, 2700, 'linear');
  add(palace, approach, 1350, WALK, 'linear');
  // Birds rise from behind the house, pass the sun and leave over our heads.
  const flight = [[.25,.42,.4],[.5,.02,.75],[.8,-.32,1.15],[1.3,-.66,1.7]].map(([x, y, scale]) =>
    ({transform:'translate(' + (rest.left + rest.width*x) + 'px,' + (rest.top + rest.height*y) + 'px) scale(' + scale + ')'}));
  add(birds, flight, 5000, 3400, 'cubic-bezier(.4,.1,.7,.8)');
  add(birds, [{opacity:0},{opacity:1, offset:.12},{opacity:1}], 5000, 3400);
  // The house welcomes its guests: windows light up from the door outwards, then the roof tips catch the light.
  roofLights.querySelectorAll('i').forEach((pane, i) =>
    add(pane, [{opacity:0},{opacity:.7, offset:.35},{opacity:.45, offset:.55},{opacity:1}], 6150 + i*85, 520));
  roofLights.querySelectorAll('b').forEach((glint, i) =>
    add(glint, [{transform:'rotate(-20deg) scale(0)', opacity:0},{transform:'rotate(8deg) scale(1)', opacity:1, offset:.4},{transform:'rotate(40deg) scale(0)', opacity:0}],
      6750 + (i >> 1)*150 + (i % 2)*40, 760));
  document.querySelectorAll('.gate-bloom').forEach((bloom, i) => {
    const flip = i ? 'scaleX(-1)' : 'scaleX(1)';
    add(bloom, [
      {transform:flip + ' translate(-45%,45%) rotate(-24deg) scale(.7)', opacity:0},
      {transform:flip + ' translate(0,0) rotate(0deg) scale(1)', opacity:1}
    ], 4400 + i*180, 1500, 'cubic-bezier(.2,.8,.2,1)');
  });
  add('.gate-view', [{opacity:1},{opacity:0}], 7700, 950);
  add('.intro-halo', [{opacity:0, transform:'scale(.7)'},{opacity:1, transform:'scale(1)', offset:.45},{opacity:0, transform:'scale(1.1)'}], 7750, 2200, 'ease-out');
  add('.intro-halo svg', [{transform:'rotate(0deg)'},{transform:'rotate(50deg)'}], 7750, 2200, 'linear');
  add('.intro-couple', [{opacity:0, transform:'translateY(26px)'},{opacity:1, transform:'none'}], 7850, 1000, 'cubic-bezier(.2,.7,.2,1)', {fill:'backwards'});
  // The text only becomes reachable when it starts to appear.
  add(gate, [], 0, 8350).onfinish = () => welcome.classList.remove('opening');
  const names = $('#introNames');
  [...$('.intro-copy').children].filter(line => line !== names).forEach((line, i) =>
    add(line, [{opacity:0, transform:'translateY(14px)'},{opacity:1, transform:'none'}], [8350,8500,9050,9130,9200][i], 800, 'cubic-bezier(.2,.7,.2,1)', {fill:'backwards'}));
  // The names appear from left to right, as if written; every line of a long name in turn.
  const text = document.createRange();
  text.selectNodeContents(names);
  const page = names.getBoundingClientRect(), rows = [...text.getClientRects()], strokes = [], tip = [];
  rows.forEach((row, i) => {
    const top = i ? row.top - page.top + 'px' : '-60%', foot = i < rows.length - 1 ? row.bottom - page.top + 'px' : '160%';
    for (const [x, done] of [[row.left - page.left - row.height*.5, 0], [row.right - page.left + row.height*.3, 1]]) {
      const offset = (i + done) / rows.length;
      tip.push({offset, transform:'translate(' + (page.left + x - width/2) + 'px,' + (row.top + row.height*.55 - height*.58) + 'px)'});
      strokes.push({offset, clipPath:'polygon(-20% -60%,120% -60%,120% ' + top + ',' + x + 'px ' + top + ',' + x + 'px ' + foot + ',-20% ' + foot + ')'});
    }
  });
  if (rows.length) {
    const pen = 'cubic-bezier(.35,.2,.55,.9)';
    add(names, strokes, 8650, 1250, pen, {fill:'backwards'});
    add(penTip, tip, 8650, 1250, pen);
    add(penTip, [{opacity:0},{opacity:1, offset:.12},{opacity:1, offset:.8},{opacity:0}], 8650, 1250);
  }
  // One clock for the banners, which also stops when the film is paused.
  const clock = add(gate, [], 0, 10000);
  if (paintBanners) {
    paintBanners(1500); // drawn once behind the veil, so nothing has to be set up during the film
    (function wave() {
      if (run !== introRun || gate.hidden) return;
      if (gate.classList.contains('playing') && clock.currentTime < 8700) paintBanners(Math.max(0, clock.currentTime - 4400));
      requestAnimationFrame(wave);
    })();
  }
  // Everything is painted once behind the dark veil first, so the film itself runs without a hitch.
  introAnimations.forEach(animation => animation.pause());
  await Promise.race([
    Promise.all([...gate.querySelectorAll('img')].map(image => image.decode().catch(() => {}))),
    new Promise(done => setTimeout(done, 1200))
  ]);
  // A silent run-up lets the browser set the animations going before the first visible moment.
  if (run !== introRun) return;
  introAnimations.forEach(animation => {
    animation.currentTime = -5000;
    if (!welcome.classList.contains('paused')) animation.play();
  });
  await steady();
  if (run !== introRun) return;
  introAnimations.forEach(animation => animation.currentTime = 0);
  gate.classList.add('playing');
  try { await Promise.all(introAnimations.map(animation => animation.finished)); } catch { return; }
  if (run === introRun) endIntro();
}
filmControl.onclick = () => {
  const active = introAnimations.filter(animation => animation.playState !== 'finished');
  if (!active.length) return playIntro();
  const resume = welcome.classList.contains('paused'); // also right while the film is still getting ready
  active.forEach(animation => resume ? animation.play() : animation.pause());
  welcome.classList.toggle('paused', !resume);
  updateFilmControl(resume ? 'Jeda' : 'Putar');
};
skipIntro.onclick = () => {
  introRun++;
  introAnimations.forEach(animation => animation.cancel());
  introAnimations = [];
  endIntro();
};
if (reducedMotion.matches) { endIntro(); updateFilmControl('Putar'); }
else playIntro();
$('#enterAlbum').onclick = async () => {
  if (welcome.inert) return;
  welcome.inert = true;
  albumShell.hidden = false;
  albumShell.inert = true;
  if (!reducedMotion.matches) {
    // The cover lifts away like a veil while the album rises into place beneath it.
    const exit = welcome.animate([
      {opacity:1, transform:'scale(1)', filter:'blur(0) brightness(1)'},
      {opacity:.85, transform:'scale(1.03)', filter:'blur(0) brightness(1.25)', offset:.35},
      {opacity:0, transform:'scale(1.08)', filter:'blur(6px) brightness(1.5)'}
    ], {duration:1300, easing:'cubic-bezier(.6,0,.3,1)', fill:'forwards'});
    $('#book').animate([
      {opacity:0, transform:'translateY(36px) scale(.96)'},
      {opacity:1, transform:'none'}
    ], {duration:1300, delay:350, easing:'cubic-bezier(.2,.75,.25,1)', fill:'backwards'});
    $('.mast').animate([{opacity:0, transform:'translateY(-12px)'},{opacity:1, transform:'none'}],
      {duration:900, delay:700, easing:'ease-out', fill:'backwards'});
    await exit.finished;
  }
  welcome.hidden = true;
  introAnimations.forEach(animation => animation.cancel());
  albumShell.inert = false;
  const heading = $('#coupleNames');
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  window.dispatchEvent(new Event('album-enter'));
};
// Every section sits on one page.
function startAlbum() {
  for (const section of document.querySelectorAll('.leaf')) section.hidden = false;
  function enter() {
    if (albumShell.hidden) return;
    // Links such as #rsvp still open at their section.
    if (location.hash.length > 1) goTo(location.hash.slice(1));
  }
  window.addEventListener('album-enter', enter);
  enter();
}
function goTo(id) {
  const section = {wishes:'rsvp'}[id] || id;
  document.getElementById(section)?.scrollIntoView();
}

// Copy an account number; the button confirms for a moment.
document.querySelectorAll('[data-copy-number]').forEach(button => {
  const label = button.querySelector('span');
  button.onclick = async () => {
    const number = button.dataset.copyNumber;
    try { await navigator.clipboard.writeText(number); }
    catch {
      const field = Object.assign(document.createElement('textarea'), {value:number});
      document.body.append(field); field.select(); document.execCommand('copy'); field.remove();
    }
    button.classList.add('copied');
    label.textContent = 'Sudah tersalin';
    clearTimeout(button.timer);
    button.timer = setTimeout(() => { button.classList.remove('copied'); label.textContent = 'Salin nomor rekening'; }, 2200);
  };
});

$('#openStory').onclick = () => {
  $('#openStory').focus({preventScroll:true});
  $('#storyDialog').showModal();
  preparePhoto();
};
$('#retryPhoto').onclick = preparePhoto;
let preparingPhoto = false;
async function preparePhoto() {
  const link = $('#downloadPhoto');
  if (preparingPhoto || link.hasAttribute('href')) return;
  preparingPhoto = true;
  $('#retryPhoto').hidden = true;
  $('#storyStatus').textContent = 'Sebentar, sedang kami siapkan…';
  try {
    // Phones can reject img.decode(), and Safari may never settle it, so an image counts as
    // ready as soon as it loads. A failed load gets one retry and then resolves to null
    // instead of failing the whole photo.
    function loadOnce(src) {
      return new Promise(resolve => {
        const image = new Image();
        const timer = setTimeout(() => resolve(null), 20000);
        image.onload = () => {
          clearTimeout(timer);
          resolve(image.naturalWidth ? image : null);
        };
        image.onerror = () => { clearTimeout(timer); resolve(null); };
        image.src = src;
      });
    }
    async function artwork(filename) {
      return await loadOnce('/assets/' + filename) || await loadOnce('/assets/' + filename + '?retry=' + Date.now());
    }
    // No SVG goes onto this canvas: Safari can treat a canvas holding an SVG image as
    // tainted and then refuses to export it. The songket weave is drawn as a tile instead.
    const weave = document.createElement('canvas');
    weave.width = weave.height = 96;
    const tile = weave.getContext('2d');
    tile.strokeStyle = '#e8cba0';
    tile.lineWidth = .8;
    for (const [w, h, alpha] of [[26, 38, 1], [14, 21, .7]]) {
      tile.globalAlpha = alpha;
      tile.beginPath();
      tile.moveTo(48, 48 - h); tile.lineTo(48 + w, 48); tile.lineTo(48, 48 + h); tile.lineTo(48 - w, 48);
      tile.closePath();
      tile.stroke();
    }
    const [flowers, butterfly, landscape, couple, palace, branches] = await Promise.all([
      artwork('dahlia-songket.webp'), artwork('kupu-emas.webp'),
      artwork('langit-senja.webp'), artwork('pengantin.webp'), artwork('rumah-gadang-songket.webp'), artwork('dahan.webp')
    ]);
    // The couple is the point of the photo; every other image is decoration.
    if (!couple) throw new Error('portrait unavailable');
    const portrait = couple;
    await Promise.race([
      Promise.all(["40px 'EB Garamond'", "italic 40px 'EB Garamond'", '40px Italianno'].map(font => document.fonts.load(font))).catch(() => {}),
      new Promise(done => setTimeout(done, 3000))
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    const wine = ctx.createLinearGradient(0, 0, 1080, 1920);
    wine.addColorStop(0, '#33091b');
    wine.addColorStop(0.48, '#861c3f');
    wine.addColorStop(0.78, '#56122b');
    wine.addColorStop(1, '#310a1c');
    ctx.fillStyle = wine;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = ctx.createPattern(weave, 'repeat');
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#dbb273';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, 1012, 1852);
    ctx.strokeRect(45, 45, 990, 1830);

    // Anchor each ornament at its centre so the mirrored sprays hug the frame.
    function ornament(image, x, y, span, angle = 0, mirror = false) {
      if (!image) return;
      const h =span * image.naturalHeight / image.naturalWidth;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * Math.PI / 180);
      if (mirror) ctx.scale(-1, 1);
      ctx.drawImage(image, -span/2, -h/2, span, h);
      ctx.restore();
    }
    ornament(flowers, 197, 170, 425, 180, true);
    ornament(flowers, 970, 97, 270, 180);

    // A gilded arch frames the landscape and the couple like a studio portrait.
    ctx.save();
    ctx.beginPath();
    ctx.arc(540, 670, 402, Math.PI, Math.PI * 2);
    ctx.lineTo(942, 1242);
    ctx.lineTo(138, 1242);
    ctx.closePath();
    ctx.clip();
    if (landscape) ctx.drawImage(landscape, 138, 268, 804, 804 * landscape.naturalHeight / landscape.naturalWidth);
    else { ctx.fillStyle = '#c98a6a'; ctx.fillRect(138, 268, 804, 974); }
    if (branches) ctx.drawImage(branches, 138, 268, 804, 804 * branches.naturalHeight / branches.naturalWidth);
    if (palace) {
      const palaceHeight = 900 * palace.naturalHeight / palace.naturalWidth;
      ctx.drawImage(palace, 90, 950 - palaceHeight, 900, palaceHeight);
    }
    const scale = Math.min(775 / portrait.naturalWidth, 865 / portrait.naturalHeight);
    const width = portrait.naturalWidth * scale;
    const height = portrait.naturalHeight * scale;
    ctx.drawImage(portrait, (1080 - width)/2, 1243 - height, width, height);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(540, 670, 410, Math.PI, Math.PI * 2);
    ctx.lineTo(950, 1250);
    ctx.lineTo(130, 1250);
    ctx.closePath();
    ctx.stroke();
    ornament(flowers, 226, 1064, 492);
    ornament(flowers, 913, 1114, 356, 0, true);
    ornament(flowers, 946, 1813, 315, 0, true);
    ornament(butterfly, 200, 566, 132, -28);
    ornament(butterfly, 857, 426, 91, 25);
    ornament(butterfly, 911, 366, 48, 12);
    ornament(butterfly, 152, 1714, 103, -24);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8ead5';
    function line(value, font, y, maxWidth = 900) {
      ctx.font = font;
      ctx.fillText(value, 540, y, maxWidth);
    }
    line('Sampai ketemu di hari kami', "italic 54px 'EB Garamond', Georgia, serif", 192, 620);
    line($('#coupleNames').textContent, '132px Italianno, Georgia, serif', 1404);
    ctx.fillStyle = '#efd09d';
    line($('#eventDate').textContent, "37px 'EB Garamond', Georgia, serif", 1483);
    ctx.beginPath();
    ctx.moveTo(312, 1548);
    ctx.lineTo(768, 1548);
    ctx.stroke();
    line('untuk', "italic 36px 'EB Garamond', Georgia, serif", 1622);
    ctx.fillStyle = '#fff2de';
    line($('#introGuest').textContent, "51px 'EB Garamond', Georgia, serif", 1686, 730);
    $('#rewardPhoto').src = link.href = canvas.toDataURL('image/jpeg', 0.94);
    $('#rewardPhoto').hidden = false;
    link.hidden = false;
    $('#storyStatus').textContent = '';
  } catch (error) {
    // The error name helps tell a device problem apart from a missing image.
    console.error('Story photo failed:', error);
    $('#storyStatus').textContent = 'Maaf, gambarnya belum bisa dimuat. (' + (error?.name || 'Error') + ': ' + (error?.message || '') + ')';
    $('#retryPhoto').hidden = false;
  } finally {
    preparingPhoto = false;
  }
}
