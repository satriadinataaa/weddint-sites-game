const $ = selector => document.querySelector(selector);
// The invitation link names its guest: /?to=Bapak+Ahmad. An "&" inside the name may be typed as is;
// only the start of another parameter ("&something=") ends the name.
const invited = (() => {
  const raw = /[?&]to=(.*?)(?=&[\w.-]+=|$)/i.exec(location.search)?.[1] || '';
  try { return decodeURIComponent(raw.replace(/\+/g, ' ')).trim(); } catch { return raw; }
})();
// Tells apart guests with the same name who opened a link without ?to=.
function deviceId() {
  try { return localStorage.rsvpDevice ||= Math.random().toString(36).slice(2) + Date.now().toString(36); }
  catch { return ''; }
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function setupForm(form, endpoint, sender) {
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
        body: JSON.stringify({...payload, ...sender})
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
  const site = '/api/site?' + new URLSearchParams({to:invited, guest:new URLSearchParams(location.search).get('guest') || ''});
  // A phone changing networks can drop a request, so a lost one is tried once more.
  const response = await fetch(site).catch(() => new Promise(done => setTimeout(done, 700)).then(() => fetch(site)));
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
  $('#introGuest').textContent = guest.displayName || 'Tamu Undangan';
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
  for (let pax=1; pax <= guest.maxPax; pax++) form.elements.pax.add(new Option(pax + ' orang', pax));
  form.elements.status.onchange = () => {form.elements.pax.disabled = form.elements.status.value !== 'attending';};
  // Without a name in the link, the form asks for it.
  form.elements.name.closest('label').hidden = Boolean(guest.displayName);
  form.elements.name.required = !guest.displayName;
  setupForm(form, '/api/rsvp', guest.displayName ? {name:guest.displayName} : {device:deviceId()});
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
