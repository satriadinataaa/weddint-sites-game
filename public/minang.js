const stampTypes = [
  ['letter','Surat terbuka','✉'], ['story','Penyimak kisah','❧'], ['songket','Penenun','◇'],
  ['jalinan','Jalinan hati','♥'], ['gallery','Kenangan','❀'], ['rsvp','Kabar tamu','✓'], ['wishes','Doa restu','♡']
];
const storageKey = 'album-minang-v1:' + token;
const welcomeFilm = $('#welcomeFilm');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const welcome = $('#welcome');
const albumShell = $('#albumShell');
const filmControl = $('#filmControl');
const poster = matchMedia('(orientation: portrait)').matches
  ? '/assets/welcome-portrait-poster.jpg' : '/assets/welcome-poster.jpg';
function updateFilmControl() {
  const label = welcomeFilm.ended ? 'Putar ulang' : welcomeFilm.paused ? 'Putar' : 'Jeda';
  filmControl.textContent = label;
  filmControl.setAttribute('aria-label', label + ' video pembuka');
}
for (const event of ['play','pause','ended']) welcomeFilm.addEventListener(event, updateFilmControl);
async function playFilm() {
  try { await welcomeFilm.play(); }
  catch { welcomeFilm.poster = poster; updateFilmControl(); }
}
welcomeFilm.addEventListener('error', () => {welcomeFilm.poster = poster; filmControl.hidden = true;});
filmControl.onclick = () => {
  if (welcomeFilm.paused || welcomeFilm.ended) playFilm();
  else welcomeFilm.pause();
};
if (reducedMotion.matches) welcomeFilm.poster = poster;
else playFilm();
$('#enterAlbum').onclick = async () => {
  if (welcome.inert) return;
  welcome.inert = true;
  albumShell.hidden = false;
  albumShell.inert = true;
  if (!reducedMotion.matches) {
    const exit = welcome.animate([
      {opacity:1, transform:'scale(1)'},
      {opacity:.94, transform:'scale(1.018)', offset:.25},
      {opacity:0, transform:'scale(1.07)'}
    ], {duration:1250, easing:'cubic-bezier(.38,0,.28,1)', fill:'forwards'});
    await exit.finished;
  }
  welcome.hidden = true;
  welcomeFilm.pause();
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
  $('#stampCount').textContent = count + ' dari ' + availableStamps.length + ' stempel terkumpul';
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
function startAlbum(stories) {
  const chapters = [
    ['top','Sampul'], ['letter','Surat undangan'],
    ...(stories.length ? [['story','Kisah kami']] : []),
    ['songket','Permainan songket'], ['jalinan','Jalan bertemu'], ['gallery','Galeri foto'], ['details','Waktu & tempat'],
    ['rsvp','Kehadiran'], ['wishes','Buku tamu'], ['collection','Koleksi stempel']
  ];
  if (!stories.length) availableStamps = availableStamps.filter(([id])=>id!=='story');
  if (!$('#photos button')) availableStamps = availableStamps.filter(([id])=>id!=='gallery');
  if (stories.length) {
    const first = stories[0];
    $('#storyDate').textContent = first.date.match(/\b\d{4}\b/)?.[0] || '';
    const opening = (first.description || first.title).trim().split(/(?<=[.!?])\s+/)[0];
    const words = opening.split(/\s+/);
    $('#storyDescription').textContent = words.length > 32 ? words.slice(0,32).join(' ') + '…' : opening;
  }
  let previousIndex = null;
  let transition;
  let navigation = 0;
  async function route() {
    if ($('#albumShell').hidden) return;
    const request = ++navigation;
    const hash = location.hash.slice(1);
    const destination = hash.startsWith('story-') ? 'story' : hash;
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
      ], {duration:410, easing:'ease-in', fill:'forwards'});
      try {await transition.finished;} catch {return;}
      if (request !== navigation) return;
      transition.cancel();
    }
    for (const section of document.querySelectorAll('.leaf')) section.hidden = section !== leaf;
    if (animate && !reducedMotion.matches) {
      transition = paper.animate([
        {transform:'perspective(1400px) rotateY(' + direction * 15 + 'deg)', opacity:0},
        {transform:flat, opacity:1}
      ], {duration:820, easing:'cubic-bezier(.18,.52,.28,1)'});
    }
    previousIndex = index;
    if (id==='story') award('story');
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
