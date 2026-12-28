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
      output.textContent = result.message || 'Sudah kami catat. Terima kasih!';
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
  $('#eventDate').textContent = dateLabel;
  $('#portraitNames').textContent = settings.coupleNames;
  $('#portraitDate').textContent = dateLabel;
  $('#introNames').textContent = settings.coupleNames;
  const initials = settings.coupleNames.split('&').map(name => name.trim()[0] || '').join('&');
  for (const seal of document.querySelectorAll('.seal-initials')) seal.textContent = initials;
  $('#introDate').textContent = dateLabel;
  $('#introGuest').textContent = guest?.displayName || 'Tamu Undangan';
  const part = options => new Intl.DateTimeFormat('id-ID', {...options, timeZone:'Asia/Jakarta'}).format(date);
  $('#dmWeekday').textContent = part({weekday:'long'});
  $('#dmDay').textContent = part({day:'numeric'});
  $('#dmMonth').textContent = part({month:'long', year:'numeric'});
  // "08:00 - 10:00 WIB" is set as a large starting hour with the rest below it; any other wording stays as written.
  for (const [id, text] of [['#akadTime', settings.ceremonyTime], ['#resepsiTime', settings.receptionTime]]) {
    const hours = /^\s*(\d{1,2}[:.]\d{2})\s*[-–]\s*(.+?)\s*$/.exec(text || '');
    if (hours) $(id).replaceChildren(element('b', hours[1]), ' ', element('span', 'sampai ' + hours[2]));
    else $(id).textContent = text;
  }
  const pair = $('.acara-pair');
  if ('IntersectionObserver' in window) {
    pair.classList.add('waiting');
    new IntersectionObserver((entries, watcher) => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      watcher.disconnect();
      pair.classList.remove('waiting');
    }, {threshold:.25}).observe(pair);
  }
  $('#venueName').textContent = settings.venue;
  $('#venueAddress').textContent = settings.address;
  $('#mapLink').href = settings.mapUrl;
  // Counted in calendar days in Jakarta, the way people say it.
  function tick() {
    const day = when => Date.parse(new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Jakarta'}).format(when)) / 86400000;
    const days = day(date) - day(new Date());
    $('#countdown').textContent = days > 1 ? days + ' hari lagi' : days === 1 ? 'besok!' : days === 0 ? 'hari ini!' : 'Alhamdulillah, sudah terlaksana';
  }
  tick();
  setInterval(tick, 60000);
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
