const stampTypes = [
  ['letter','Surat terbuka','✉'], ['jalinan','Jalinan hati','♥'], ['rsvp','Kabar tamu','✓']
];
const storageKey = 'album-minang-v1:' + token;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const welcome = $('#welcome');
const albumShell = $('#albumShell');
const filmControl = $('#filmControl');
let introAnimations = [];
function updateFilmControl(label) {
  filmControl.textContent = label;
  filmControl.setAttribute('aria-label', label + ' animasi pembuka');
}
function playIntro() {
  introAnimations.forEach(animation => animation.cancel());
  introAnimations = ['.intro-palace','.intro-couple','.intro-copy h1'].map((selector,index) =>
    $(selector).animate([
      {opacity:0, transform:'translateY(10px)'},
      {opacity:1, transform:'translateY(0)'}
    ], {duration:2000, delay:index*240, easing:'ease-out', fill:'backwards'})
  );
  introAnimations.at(-1).onfinish = () => updateFilmControl('Putar ulang');
  updateFilmControl('Jeda');
}
filmControl.onclick = () => {
  const active = introAnimations.filter(animation => animation.playState !== 'finished');
  if (!active.length) return playIntro();
  const resume = active[0].playState === 'paused';
  active.forEach(animation => resume ? animation.play() : animation.pause());
  updateFilmControl(resume ? 'Jeda' : 'Putar');
};
if (reducedMotion.matches) updateFilmControl('Putar');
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
let memory = {stamps:[], stories:[]};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved?.stamps) && Array.isArray(saved.stories)) memory = saved;
} catch {}
function save() {
  try {localStorage.setItem(storageKey, JSON.stringify(memory));} catch {}
}
function award(stamp) {
  if (memory.stamps.includes(stamp)) return;
  memory.stamps.push(stamp);
  save();
  displayStamps();
}
let availableStamps = stampTypes;
// Drawn icons, so every phone shows them (some fonts lack ✉ and ✓).
const stampIcons = {
  letter:'<path d="M5 9h22v15H5z"/><path d="M5 9l11 9 11-9"/>',
  jalinan:'<path d="M16 26s-10-6.2-10-13a5.5 5.5 0 0 1 10-3.2A5.5 5.5 0 0 1 26 13c0 6.8-10 13-10 13z"/>',
  rsvp:'<circle cx="16" cy="16" r="11"/><path d="M10.5 16.5l3.8 3.8 7.4-8"/>'
};
function stampIcon(id) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 32 32');
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = stampIcons[id] || '<circle cx="16" cy="16" r="9"/>';
  return icon;
}
function displayStamps() {
  const shelf = $('#stamps');
  shelf.replaceChildren();
  let count = 0;
  for (const [id, label, symbol] of availableStamps) {
    const earned = memory.stamps.includes(id);
    if (earned) count++;
    const button = element('button', '');
    button.classList.toggle('earned', earned);
    const seal = element('b', '');
    seal.append(stampIcon(id));
    button.append(seal, label);
    button.setAttribute('aria-label', label + (earned ? ', terkumpul' : ', buka halaman untuk mengumpulkan'));
    button.onclick = () => {location.hash = id;};
    shelf.append(button);
  }
  $('#stampCount').textContent = count + ' dari ' + availableStamps.length + ' stempel terkumpul';
}

function startAlbum() {
  const chapters = [
    ['top','Sampul & surat undangan'],
    ['jalinan','ZIP / Jalan bertemu'], ['details','Detail acara'],
    ['rsvp','Kehadiran & doa'], ['hadiah','Tanda kasih'], ['collection','Koleksi stempel']
  ];
  let previousIndex = null;
  let transition;
  let navigation = 0;
  async function route() {
    if ($('#albumShell').hidden) return;
    const request = ++navigation;
    const hash = location.hash.slice(1);
    const destination = hash === 'wishes' ? 'rsvp' : hash;
    const index = Math.max(0, chapters.findIndex(([id])=>id===destination));
    const [id,label] = chapters[index];
    const leaf = document.getElementById(id);
    transition?.cancel();
    const animate = previousIndex !== null && previousIndex !== index && !reducedMotion.matches;
    const direction = index > previousIndex ? 1 : -1;
    const paper = $('.paper');
    const flat = 'perspective(1400px) rotateY(0deg)';
    if (animate) {
      paper.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
      transition = paper.animate([
        {transform:flat, opacity:1},
        {transform:'perspective(1400px) rotateY(' + direction * -13 + 'deg)', opacity:0}
      ], {duration:400, easing:'ease-in', fill:'forwards'});
      try {await transition.finished;} catch {return;}
      if (request !== navigation) return;
      transition.cancel();
    }
    for (const section of document.querySelectorAll('.leaf')) section.hidden = section !== leaf;
    if (animate && !reducedMotion.matches) {
      transition = paper.animate([
        {transform:'perspective(1400px) rotateY(' + direction * 15 + 'deg)', opacity:0},
        {transform:flat, opacity:1}
      ], {duration:600, easing:'cubic-bezier(.18,.52,.28,1)'});
      // A sweep of gold light crosses the page, then its contents settle in one by one.
      $('.page-shine i').animate([
        {transform:'translateX(' + (direction > 0 ? '-120%' : '120%') + ') skewX(-18deg)', opacity:0},
        {opacity:1, offset:.3},
        {transform:'translateX(' + (direction > 0 ? '220%' : '-220%') + ') skewX(-18deg)', opacity:0}
      ], {duration:1100, delay:120, easing:'cubic-bezier(.4,0,.2,1)'});
      [...leaf.children].forEach((child, i) => child.animate([
        {opacity:0, transform:'translateY(16px)', filter:'blur(4px)'},
        {opacity:1, transform:'none', filter:'blur(0)'}
      ], {duration:560, delay:160 + i * 75, easing:'cubic-bezier(.2,.7,.3,1)', fill:'backwards'}));
    }
    previousIndex = index;
    document.body.dataset.page = id;
    if (id==='top') award('letter');
    $('#chapterName').textContent = label;
    $('#folio').textContent = 'Lembar ' + (index+1) + ' / ' + chapters.length;
    $('.paper').style.setProperty('--page-progress', ((index+1)/chapters.length*100) + '%');
    $('.turn').hidden = index===0;
    if (index>0) $('#prev').href = '#' + chapters[index-1][0];
    const next = chapters[index+1];
    $('#next').href = '#' + (next?.[0] || 'top');
    $('#next').textContent = next ? 'Selanjutnya →' : 'Ke sampul ↺';
    if ($('#preview').open) $('#preview').close();
    if ($('#storyDialog').open) $('#storyDialog').close();
    if ($('#pathAward').open) $('#pathAward').close();
    const heading = leaf.querySelector('h1,h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  displayStamps();
  $('#openInvitation').disabled = false;
  $('#openInvitation').onclick = () => {location.hash='jalinan';};
  window.addEventListener('hashchange',route);
  window.addEventListener('album-enter',route);
  route();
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
    label.textContent = 'Nomor tersalin ✓';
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
  $('#storyStatus').textContent = 'Menyiapkan foto…';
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
    const [flowers, butterfly, landscape, couple, palace] = await Promise.all([
      artwork('dahlia-songket.png'), artwork('kupu-emas.png'),
      artwork('taman-senja.jpg'), artwork('couple.png'), artwork('rumah-gadang.png')
    ]);
    // The couple is the point of the photo; every other image is decoration.
    if (!couple) throw new Error('portrait unavailable');
    const portrait = couple;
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
    line('Kenangan Pernikahan', 'italic 54px Georgia, serif', 192, 620);
    line($('#coupleNames').textContent, '92px Georgia, serif', 1400);
    ctx.fillStyle = '#efd09d';
    line($('#eventDate').textContent, '37px Georgia, serif', 1483);
    ctx.beginPath();
    ctx.moveTo(312, 1548);
    ctx.lineTo(514, 1548);
    ctx.moveTo(566, 1548);
    ctx.lineTo(768, 1548);
    ctx.stroke();
    line('✧', '40px Georgia, serif', 1562);
    line('Terima kasih,', 'italic 36px Georgia, serif', 1622);
    ctx.fillStyle = '#fff2de';
    line($('#guestName').textContent, '51px Georgia, serif', 1686, 730);
    // Same line icons as the stamp shelf, drawn as paths so no font is needed.
    const iconPaths = {
      letter:'M5 9h22v15H5z M5 9l11 9 11-9',
      jalinan:'M16 26s-10-6.2-10-13a5.5 5.5 0 0 1 10-3.2A5.5 5.5 0 0 1 26 13c0 6.8-10 13-10 13z',
      rsvp:'M5 16a11 11 0 1 0 22 0a11 11 0 1 0 -22 0 M10.5 16.5l3.8 3.8 7.4-8'
    };
    stampTypes.forEach(([id], index) => {
      const x = 540 + (index - (stampTypes.length - 1) / 2) * 102;
      ctx.beginPath();
      ctx.arc(x, 1760, 33, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.save();
      ctx.translate(x - 22, 1760 - 22);
      ctx.scale(44 / 32, 44 / 32);
      ctx.lineWidth = 2;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(iconPaths[id]));
      ctx.restore();
    });
    $('#rewardPhoto').src = link.href = canvas.toDataURL('image/jpeg', 0.94);
    $('#rewardPhoto').hidden = false;
    link.hidden = false;
    $('#storyStatus').textContent = '';
  } catch (error) {
    // The error name helps tell a device problem apart from a missing image.
    console.error('Story photo failed:', error);
    $('#storyStatus').textContent = 'Foto belum berhasil dimuat. (' + (error?.name || 'Error') + ': ' + (error?.message || '') + ')';
    $('#retryPhoto').hidden = false;
  } finally {
    preparingPhoto = false;
  }
}
