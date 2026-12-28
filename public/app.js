const $ = selector => document.querySelector(selector);
const token = new URLSearchParams(location.search).get('guest') || 'nara-raka';

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function setupForm(form, endpoint) {
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const output = form.querySelector('output');
    const payload = Object.fromEntries(new FormData(form));
    payload.pax = payload.status === 'attending' ? Number(payload.pax) : 0;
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
      form.elements.message.value = '';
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
  const {settings, guest, guestbook} = await response.json();
  const date = new Date(settings.eventDate);
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Jakarta'
  }).format(date);
  $('#coupleNames').textContent = $('#closingNames').textContent = settings.coupleNames;
  $('#brandNames').textContent = settings.coupleNames;
  document.title = 'Undangan Pernikahan · ' + settings.coupleNames;
  $('#coverDate').textContent = $('#eventDate').textContent = dateLabel;
  $('#portraitNames').textContent = settings.coupleNames;
  $('#portraitDate').textContent = dateLabel;
  $('#introNames').textContent = settings.coupleNames;
  const initials = settings.coupleNames.split('&').map(name => name.trim()[0] || '').join('&');
  for (const seal of document.querySelectorAll('.seal-initials')) seal.textContent = initials;
  $('#introDate').textContent = dateLabel;
  $('#guestName').textContent = $('#introGuest').textContent = guest?.displayName || 'Tamu Undangan';
  const part = options => new Intl.DateTimeFormat('id-ID', {...options, timeZone:'Asia/Jakarta'}).format(date);
  $('#dmWeekday').textContent = part({weekday:'long'});
  $('#dmDay').textContent = part({day:'numeric'});
  $('#dmMonth').textContent = part({month:'long', year:'numeric'});
  $('#akadTime').textContent = settings.ceremonyTime;
  $('#resepsiTime').textContent = settings.receptionTime;
  $('#venueName').textContent = settings.venue;
  $('#venueAddress').textContent = settings.address;
  $('#mapLink').href = settings.mapUrl;
  const tiles = $('#countdownTiles');
  function tick() {
    const seconds = Math.max(0, Math.floor((date - Date.now()) / 1000));
    const units = {days:Math.floor(seconds/86400), hours:Math.floor(seconds/3600)%24, minutes:Math.floor(seconds/60)%60, seconds:seconds%60};
    for (const [unit, value] of Object.entries(units)) {
      const cell = tiles.querySelector('[data-unit="' + unit + '"]');
      const text = String(value).padStart(2, '0');
      if (cell.textContent !== text) cell.textContent = text;
    }
    tiles.hidden = seconds === 0;
    const note = seconds > 0
      ? units.days + ' hari ' + units.hours + ' jam ' + units.minutes + ' menit menuju akad'
      : 'Hari yang dinantikan telah tiba.';
    // Screen readers get the minute-level summary, not a per-second stream.
    if ($('#countdown').dataset.note !== note) $('#countdown').dataset.note = $('#countdown').textContent = note;
  }
  tick();
  setInterval(tick, 1000);
  const form = $('#rsvpForm');
  for (let pax=1; pax <= (guest?.maxPax || 1); pax++) form.elements.pax.add(new Option(pax + ' orang', pax));
  form.elements.status.onchange = () => {form.elements.pax.disabled = form.elements.status.value !== 'attending';};
  setupForm(form, '/api/rsvp');
  for (const wish of guestbook) {
    const quote = element('blockquote',wish.message);
    quote.append(element('cite',wish.name));
    $('#published').append(quote);
  }
  startAlbum();
}
document.addEventListener('DOMContentLoaded', () => init().catch(() => {
  $('#loadStatus').textContent = 'Undangan belum berhasil dimuat. ';
  const retry = element('button', 'Muat ulang');
  retry.onclick = () => location.reload();
  $('#loadStatus').append(retry);
}));
