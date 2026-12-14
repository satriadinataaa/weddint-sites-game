const $ = selector => document.querySelector(selector);
const token = new URLSearchParams(location.search).get('guest') || 'nara-raka';

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function renderGallery(items) {
  const filters = $('#filters');
  const photos = $('#photos');
  let opener;
  function select(category) {
    photos.replaceChildren();
    for (const button of filters.children) {
      button.setAttribute('aria-pressed', String(button.dataset.category === category));
    }
    for (const item of items.filter(photo => !category || photo.category === category)) {
      const button = document.createElement('button');
      const image = new Image();
      image.alt = item.caption;
      image.loading = 'lazy';
      image.src = item.imageUrl;
      button.append(image);
      button.onclick = () => {
        opener = button;
        $('#preview img').src = item.imageUrl;
        $('#preview img').alt = item.caption;
        $('#preview p').textContent = item.caption;
        $('#preview').showModal();
        award('gallery');
      };
      photos.append(button);
    }
  }
  for (const category of ['', ...new Set(items.map(photo => photo.category))]) {
    const button = element('button', category || 'Semua');
    button.dataset.category = category;
    button.onclick = () => select(category);
    filters.append(button);
  }
  select('');
  if (!items.length) photos.textContent = 'Foto akan segera hadir.';
  $('#closePhoto').onclick = () => $('#preview').close();
  $('#preview').onclose = () => opener?.focus();
}

function setupForm(form, endpoint, stamp) {
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const output = form.querySelector('output');
    const payload = Object.fromEntries(new FormData(form));
    if (stamp === 'rsvp') payload.pax = payload.status === 'attending' ? Number(payload.pax) : 0;
    button.disabled = true;
    output.textContent = 'Mengirim…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...payload, token})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Coba kirim kembali.');
      output.textContent = result.message || 'Terima kasih, konfirmasi Anda tersimpan.';
      award(stamp);
      if (stamp === 'wishes') form.reset();
    } catch (error) {
      output.textContent = error.message || 'Periksa koneksi lalu coba lagi.';
    } finally {
      button.disabled = false;
    }
  };
}

async function init() {
  const response = await fetch('/api/site?token=' + encodeURIComponent(token));
  if (!response.ok) throw new Error();
  const {settings, guest, stories, gallery, guestbook} = await response.json();
  const date = new Date(settings.eventDate);
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Jakarta'
  }).format(date);
  $('#coupleNames').textContent = $('#signature').textContent = settings.coupleNames;
  document.title = settings.coupleNames + ' · Album Pernikahan';
  $('#coverDate').textContent = $('#eventDate').textContent = dateLabel;
  $('#guestName').textContent = guest?.displayName || 'Tamu Undangan';
  for (const [label, value] of [['Akad nikah',settings.ceremonyTime],['Resepsi',settings.receptionTime],['Tempat',settings.venue],['Alamat',settings.address]]) {
    $('#schedule').append(element('dt',label), element('dd',value));
  }
  $('#mapLink').href = settings.mapUrl;
  function tick() {
    const seconds = Math.floor((date - Date.now()) / 1000);
    $('#countdown').textContent = seconds > 0
      ? Math.floor(seconds/86400) + ' hari · ' + Math.floor(seconds/3600)%24 + ' jam · ' + Math.floor(seconds/60)%60 + ' menit menuju akad'
      : 'Hari yang dinantikan telah tiba.';
  }
  tick();
  setInterval(tick, 15000);
  const form = $('#rsvpForm');
  for (let pax=1; pax <= (guest?.maxPax || 1); pax++) form.elements.pax.add(new Option(pax + ' orang', pax));
  form.elements.status.onchange = () => {form.elements.pax.disabled = form.elements.status.value !== 'attending';};
  setupForm(form, '/api/rsvp', 'rsvp');
  setupForm($('#wishForm'), '/api/guestbook', 'wishes');
  for (const wish of guestbook) {
    const quote = element('blockquote',wish.message);
    quote.append(element('cite',wish.name));
    $('#published').append(quote);
  }
  renderGallery(gallery);
  startAlbum(stories);
}
document.addEventListener('DOMContentLoaded', () => init().catch(() => {
  $('#loadStatus').textContent = 'Undangan belum berhasil dimuat. ';
  const retry = element('button', 'Muat ulang');
  retry.onclick = () => location.reload();
  $('#loadStatus').append(retry);
}));
