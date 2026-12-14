const stampTypes = [
  ['letter','Surat terbuka','✉'], ['songket','Penenun','◇'],
  ['jalinan','Jalinan hati','♥'], ['rsvp','Kabar tamu','✓']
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
    const exit = welcome.animate([{opacity:1},{opacity:0}], {duration:1000, easing:'ease-in-out', fill:'forwards'});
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
function displayStamps() {
  const shelf = $('#stamps');
  shelf.replaceChildren();
  let count = 0;
  for (const [id, label, symbol] of availableStamps) {
    const earned = memory.stamps.includes(id);
    if (earned) count++;
    const button = element('button', '');
    button.classList.toggle('earned', earned);
    button.append(element('b', earned ? symbol : '○'), label);
    button.setAttribute('aria-label', label + (earned ? ', terkumpul' : ', buka halaman untuk mengumpulkan'));
    button.onclick = () => {location.hash = id;};
    shelf.append(button);
  }
  $('#openStory').hidden = count !== stampTypes.length;
  $('#stampCount').textContent = count + ' dari ' + availableStamps.length + ' stempel terkumpul' + (count === stampTypes.length ? ' ? Foto tersedia di koleksi' : '');
}

const motifs = [['◇','Belah ketupat'],['✿','Bunga'],['✦','Bintang']];
let firstTile, locked, matches, turnTimer;
function resetTiles() {
  clearTimeout(turnTimer);
  firstTile = null;
  locked = false;
  matches = 0;
  const deck = [...motifs, ...motifs];
  for (let i=deck.length-1; i>0; i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  $('#tiles').replaceChildren();
  $('#matchStatus').textContent = '0 dari 3 pasangan ditemukan.';
  deck.forEach(([symbol,name],index) => {
    const tile = element('button','❖');
    const backLabel = 'Balik keping ' + (index+1);
    tile.setAttribute('aria-label',backLabel);
    tile.dataset.back = backLabel;
    tile.onclick = () => {
      if (locked || tile === firstTile) return;
      tile.classList.add('revealed');
      tile.textContent = symbol;
      tile.setAttribute('aria-label',name);
      if (!firstTile) {firstTile=tile; return;}
      const pair = [firstTile,tile];
      firstTile = null;
      if (pair[0].textContent === symbol) {
        pair.forEach(piece => {piece.disabled=true; piece.classList.add('matched');});
        matches++;
        $('#matchStatus').textContent = matches + ' dari 3 pasangan ditemukan.';
        if (matches === 3) {
          award('songket');
          $('#matchStatus').textContent = 'Semua motif berpasangan. Stempel Penenun menjadi milik Anda!';
          $('#motifAward').showModal();
        }
      } else {
        locked = true;
        $('#matchStatus').textContent = 'Motifnya berbeda. Coba pasangan lain.';
        turnTimer = setTimeout(() => {
          pair.forEach(piece => {
            piece.classList.remove('revealed');
            piece.textContent='❖';
            piece.setAttribute('aria-label',piece.dataset.back);
          });
          locked=false;
        },900);
      }
    };
    $('#tiles').append(tile);
  });
}
function startAlbum() {
  const chapters = [
    ['top','Sampul'], ['letter','Surat undangan'],
    ['jalinan','ZIP / Jalan bertemu'], ['details','Detail acara'], ['songket','Sepasang motif'],
    ['rsvp','Kehadiran & doa'], ['collection','Koleksi stempel']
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
    }
    previousIndex = index;
    if (id==='letter') award('letter');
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
    if ($('#motifAward').open) $('#motifAward').close();
    if ($('#pathAward').open) $('#pathAward').close();
    const heading = leaf.querySelector('h1,h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  resetTiles();
  $('#shuffle').onclick = resetTiles;
  displayStamps();
  $('#openInvitation').disabled = false;
  $('#openInvitation').onclick = () => {location.hash='letter';};
  window.addEventListener('hashchange',route);
  window.addEventListener('album-enter',route);
  $('#motifAward').addEventListener('close', () => {
    if (!$('#songket').hidden) $('#next').focus({preventScroll:true});
  });
  route();
}

$('#openStory').onclick = () => {
  $('#openStory').focus({preventScroll:true});
  $('#storyDialog').showModal();
  preparePhoto();
};
$('#retryPhoto').onclick = preparePhoto;
let preparingPhoto = false;
async function preparePhoto() {
  const portrait = $('.plate .couple');
  const link = $('#downloadPhoto');
  if (preparingPhoto || link.hasAttribute('href')) return;
  preparingPhoto = true;
  $('#retryPhoto').hidden = true;
  $('#storyStatus').textContent = 'Menyiapkan foto…';
  try {
    async function artwork(filename) {
      const image = new Image();
      image.src = '/assets/' + filename;
      await image.decode();
      return image;
    }
    const palace = $('.plate .palace');
    const [weave, flowers, butterfly, landscape] = await Promise.all([
      artwork('songket-weave.svg'), artwork('dahlia-songket.png'), artwork('kupu-emas.png'),
      artwork('taman-senja.jpg'), portrait.decode(), palace.decode()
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
      const h = span * image.naturalHeight / image.naturalWidth;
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
    ctx.drawImage(landscape, 138, 268, 804, 804 * landscape.naturalHeight / landscape.naturalWidth);
    const palaceHeight = 900 * palace.naturalHeight / palace.naturalWidth;
    ctx.drawImage(palace, 90, 950 - palaceHeight, 900, palaceHeight);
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
    stampTypes.forEach(([, , symbol], index) => {
      const x = 387 + index * 102;
      ctx.beginPath();
      ctx.arc(x, 1760, 33, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.font = '34px Georgia, serif';
      ctx.fillText(symbol, x, 1772);
    });
    $('#rewardPhoto').src = link.href = canvas.toDataURL('image/jpeg', 0.94);
    $('#rewardPhoto').hidden = false;
    link.hidden = false;
    $('#storyStatus').textContent = '';
  } catch {
    $('#storyStatus').textContent = 'Foto belum berhasil dimuat.';
    $('#retryPhoto').hidden = false;
  } finally {
    preparingPhoto = false;
  }
}
