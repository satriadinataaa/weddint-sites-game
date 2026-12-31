// Admin dashboard: guests and invitation links, RSVP, wishes moderation and wedding settings.
let data = null;
let tab = 'overview';
const view = {rsvpFilter:'all', rsvpSearch:'', wishFilter:'pending', guestSearch:''};

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const when = iso => iso ? new Intl.DateTimeFormat('id-ID', {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Jakarta'}).format(new Date(iso)) : '–';
// The link carries the name itself. Characters that chat apps cut off or misread are written as codes.
const linkQuery = guest => '?to=' + encodeURIComponent(guest.displayName)
  .replace(/%20/g, '+').replace(/[!'()*]|\.$/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const linkFor = guest => location.origin + '/' + linkQuery(guest);

let toastTimer;
function toast(text, error = false) {
  const box = $('#toast');
  box.textContent = text;
  box.classList.toggle('error', error);
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 2800);
}

async function call(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: options.body ? {'Content-Type':'application/json'} : undefined
  });
  let body = {};
  try { body = await response.json(); } catch {}
  if (!response.ok) throw new Error(body.error || 'Permintaan gagal (' + response.status + ').');
  return body;
}

async function load() {
  try {
    data = await call('/api/admin/overview');
    $('#adminTitle').textContent = data.settings.coupleNames || 'Undangan Pernikahan';
    const pending = data.guestbook.filter(w => w.status === 'pending').length;
    $('#pendingBadge').hidden = !pending;
    $('#pendingBadge').textContent = pending;
    render();
  } catch (error) {
    $('#content').innerHTML = '<p class="empty">' + esc(error.message) + '</p>';
  }
}

// Runs an admin action, reports the outcome and refreshes the data.
async function act(button, url, options, success) {
  if (button) button.disabled = true;
  try {
    await call(url, options);
    toast(success);
    await load();
  } catch (error) {
    toast(error.message, true);
    if (button) button.disabled = false;
  }
}

const nameKey = name => String(name || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const rsvpOf = guest => data.rsvps.find(r => !r.device && nameKey(r.guestName) === nameKey(guest.displayName));
function statusPill(rsvp) {
  if (!rsvp) return '<span class="pill muted">Belum konfirmasi</span>';
  return rsvp.status === 'attending'
    ? '<span class="pill ok">Hadir · ' + esc(rsvp.pax) + ' orang</span>'
    : '<span class="pill bad">Berhalangan</span>';
}

/* ---------- Ringkasan ---------- */
function overview() {
  const guests = data.guests.filter(g => g.active);
  const attending = data.rsvps.filter(r => r.status === 'attending');
  const declined = data.rsvps.filter(r => r.status !== 'attending');
  const pax = attending.reduce((n, r) => n + Number(r.pax || 0), 0);
  const answered = guests.filter(rsvpOf).length;
  const percent = guests.length ? Math.round(answered / guests.length * 100) : 0;
  const latest = [...data.rsvps].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 6);
  const pending = data.guestbook.filter(w => w.status === 'pending').length;
  const eventDate = new Date(data.settings.eventDate);
  const days = Math.ceil((eventDate - Date.now()) / 86400000);
  return `
    <section class="stats">
      <div class="stat"><b>${pax}</b><span>Total tamu hadir (pax)</span></div>
      <div class="stat"><b>${attending.length}</b><span>Konfirmasi hadir</span></div>
      <div class="stat"><b>${declined.length}</b><span>Berhalangan</span></div>
      <div class="stat"><b>${guests.length - answered}</b><span>Belum konfirmasi</span></div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Perkembangan</h2></div>
      <p><strong>${answered}</strong> dari <strong>${guests.length}</strong> nama di daftar tamu sudah mengisi konfirmasi (${percent}%).</p>
      <div class="progress" aria-hidden="true"><i style="width:${percent}%"></i></div>
      <p class="hint" style="margin-top:12px">${Number.isNaN(days) ? '' : days > 0 ? days + ' hari lagi menuju akad nikah · ' + esc(when(data.settings.eventDate)) : 'Hari acara telah tiba.'}</p>
      ${pending ? `<p><button class="btn gold" data-goto="wishes">${pending} ucapan menunggu persetujuan →</button></p>` : ''}
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Konfirmasi terbaru</h2><button class="btn line" data-goto="rsvp">Lihat semua</button></div>
      ${latest.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Tamu</th><th>Status</th><th>Catatan</th><th>Waktu</th></tr></thead>
        <tbody>${latest.map(r => `<tr>
          <td data-label="Tamu">${esc(r.guestName)}</td>
          <td data-label="Status">${statusPill(r)}</td>
          <td data-label="Catatan">${esc(r.note) || '–'}</td>
          <td data-label="Waktu">${esc(when(r.updatedAt))}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="empty">Belum ada konfirmasi kehadiran.</p>'}
    </section>`;
}

/* ---------- Tamu & tautan ---------- */
function guestsTab() {
  const term = view.guestSearch.toLowerCase();
  const rows = data.guests.filter(g => !term || g.displayName.toLowerCase().includes(term));
  return `
    <section class="panel">
      <div class="panel-head"><h2>Tambah tamu</h2></div>
      <p class="hint">Nama tamu langsung menjadi tautannya, misalnya <code>/?to=Bapak+Ahmad</code>. Tamu yang tidak didaftarkan juga bisa diundang dengan menulis namanya di tautan. Daftar ini berguna untuk mengatur jumlah orang dan melihat siapa yang belum konfirmasi.</p>
      <form id="guestForm" class="inline-form">
        <label>Nama tamu<input name="displayName" required maxlength="80" placeholder="mis. Bapak Ahmad &amp; keluarga"></label>
        <label>Maks. orang<input name="maxPax" type="number" min="1" max="10" value="2" required></label>
        <button class="btn primary">Tambah</button>
      </form>
    </section>
    <section class="panel">
      <div class="panel-head">
        <h2>Daftar tamu (${data.guests.length})</h2>
        <input class="search" id="guestSearch" type="search" placeholder="Cari nama…" value="${esc(view.guestSearch)}" aria-label="Cari tamu">
      </div>
      ${rows.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Nama</th><th>Tautan undangan</th><th>Maks.</th><th>Kehadiran</th><th>Aksi</th></tr></thead>
        <tbody>${rows.map(g => `<tr class="${g.active ? '' : 'inactive'}">
          <td data-label="Nama"><strong>${esc(g.displayName)}</strong>${g.active ? '' : '<br><span class="pill muted">Nonaktif</span>'}</td>
          <td data-label="Tautan"><div class="link-cell"><code title="${esc(linkFor(g))}">${esc(linkQuery(g))}</code></div></td>
          <td data-label="Maks.">${esc(g.maxPax)} orang</td>
          <td data-label="Kehadiran">${statusPill(rsvpOf(g))}</td>
          <td data-label="Aksi"><div class="actions">
            <button class="icon-btn" data-copy="${esc(g.id)}">Salin tautan</button>
            <button class="icon-btn ok" data-wa="${esc(g.id)}">Kirim WA</button>
            <button class="icon-btn" data-edit-pax="${esc(g.id)}">Ubah maks.</button>
            <button class="icon-btn" data-toggle="${esc(g.id)}">${g.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
            <button class="icon-btn danger" data-delete-guest="${esc(g.id)}">Hapus</button>
          </div></td></tr>`).join('')}</tbody></table></div>`
        : '<p class="empty">Tidak ada tamu yang cocok.</p>'}
    </section>`;
}

/* ---------- Kehadiran ---------- */
function rsvpRows() {
  const term = view.rsvpSearch.toLowerCase();
  return data.rsvps
    .filter(r => view.rsvpFilter === 'all' || (view.rsvpFilter === 'attending') === (r.status === 'attending'))
    .filter(r => !term || String(r.guestName).toLowerCase().includes(term))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
function rsvpTab() {
  const rows = rsvpRows();
  const filter = (key, label) => `<button data-rsvp-filter="${key}" aria-pressed="${view.rsvpFilter === key}">${label}</button>`;
  return `
    <section class="panel">
      <div class="panel-head">
        <h2>Konfirmasi kehadiran</h2>
        <button class="btn gold" id="exportRsvp" ${data.rsvps.length ? '' : 'disabled'}>Unduh Excel (CSV)</button>
      </div>
      <div class="panel-head">
        <div class="filters">${filter('all','Semua')}${filter('attending','Hadir')}${filter('declined','Berhalangan')}</div>
        <input class="search" id="rsvpSearch" type="search" placeholder="Cari nama…" value="${esc(view.rsvpSearch)}" aria-label="Cari konfirmasi">
      </div>
      ${rows.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Tamu</th><th>Status</th><th>Catatan</th><th>Waktu</th><th>Aksi</th></tr></thead>
        <tbody>${rows.map(r => `<tr>
          <td data-label="Tamu"><strong>${esc(r.guestName)}</strong></td>
          <td data-label="Status">${statusPill(r)}</td>
          <td data-label="Catatan">${esc(r.note) || '–'}</td>
          <td data-label="Waktu">${esc(when(r.updatedAt))}</td>
          <td data-label="Aksi"><button class="icon-btn danger" data-delete-rsvp="${esc(r.id)}">Hapus</button></td></tr>`).join('')}</tbody></table></div>`
        : '<p class="empty">Belum ada konfirmasi yang cocok.</p>'}
    </section>`;
}
function exportRsvp() {
  const cell = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';
  const lines = [['Nama tamu','Status','Jumlah orang','Catatan','Waktu konfirmasi'].map(cell).join(',')];
  for (const r of rsvpRows()) {
    lines.push([r.guestName, r.status === 'attending' ? 'Hadir' : 'Berhalangan', r.pax, r.note, when(r.updatedAt)].map(cell).join(','));
  }
  // The BOM makes Excel read the file as UTF-8.
  const file = new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'konfirmasi-kehadiran.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* ---------- Ucapan ---------- */
function wishesTab() {
  const counts = {pending:0, published:0, hidden:0};
  data.guestbook.forEach(w => { counts[w.status] = (counts[w.status] || 0) + 1; });
  const rows = data.guestbook
    .filter(w => view.wishFilter === 'all' || w.status === view.wishFilter)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const filter = (key, label, n) => `<button data-wish-filter="${key}" aria-pressed="${view.wishFilter === key}">${label}${n === undefined ? '' : ' (' + n + ')'}</button>`;
  const pill = status => status === 'published' ? '<span class="pill ok">Tampil</span>' : status === 'pending' ? '<span class="pill wait">Menunggu</span>' : '<span class="pill muted">Disembunyikan</span>';
  return `
    <section class="panel">
      <div class="panel-head"><h2>Ucapan &amp; doa</h2></div>
      <p class="hint">Ucapan baru tampil di undangan setelah Anda setujui.</p>
      <div class="filters" style="margin-bottom:16px">
        ${filter('pending','Menunggu',counts.pending)}${filter('published','Tampil',counts.published)}${filter('hidden','Disembunyikan',counts.hidden)}${filter('all','Semua')}
      </div>
      ${rows.length ? `<div class="wish-list">${rows.map(w => `
        <article class="wish">
          <p>${esc(w.message)}</p>
          <footer>
            <span><strong>${esc(w.name)}</strong> · ${esc(when(w.createdAt))} · ${pill(w.status)}</span>
            <span class="actions">
              ${w.status !== 'published' ? `<button class="icon-btn ok" data-wish="${esc(w.id)}" data-action="approve">Setujui</button>` : ''}
              ${w.status !== 'hidden' ? `<button class="icon-btn" data-wish="${esc(w.id)}" data-action="hide">Sembunyikan</button>` : ''}
              <button class="icon-btn danger" data-wish="${esc(w.id)}" data-action="delete">Hapus</button>
            </span>
          </footer>
        </article>`).join('')}</div>`
        : '<p class="empty">Tidak ada ucapan di sini.</p>'}
    </section>`;
}

/* ---------- Pengaturan ---------- */
// Event time is stored with a +07:00 offset; the form edits it as Jakarta wall-clock time.
function jakartaInput(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone:'Asia/Jakarta', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  }).formatToParts(date).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
function settingsTab() {
  const s = data.settings;
  const field = (name, label, hint = '', attrs = '', wide = false) =>
    `<label class="${wide ? 'wide' : ''}">${label}${hint ? ' <small>' + hint + '</small>' : ''}<input name="${name}" value="${esc(s[name])}" ${attrs}></label>`;
  return `
    <section class="panel">
      <div class="panel-head"><h2>Pengaturan undangan</h2></div>
      <form id="settingsForm" class="form">
        ${field('coupleNames', 'Nama mempelai', '', 'required maxlength="80"', true)}
        <label>Tanggal &amp; jam akad <small>(WIB)</small><input name="eventDate" type="datetime-local" value="${esc(jakartaInput(s.eventDate))}" required></label>
        ${field('ceremonyTime', 'Waktu akad nikah', 'mis. 08:00 - 10:00 WIB')}
        ${field('receptionTime', 'Waktu resepsi', 'mis. 11:00 - 14:00 WIB')}
        ${field('venue', 'Nama tempat')}
        ${field('address', 'Alamat lengkap', '', '', true)}
        ${field('mapUrl', 'Link Google Maps', '', 'type="url" placeholder="https://maps.google.com/…"', true)}
        <div class="wide"><button class="btn primary">Simpan pengaturan</button></div>
      </form>
    </section>`;
}

/* ---------- Rendering & events ---------- */
const tabs = {overview, guests:guestsTab, rsvp:rsvpTab, wishes:wishesTab, settings:settingsTab};
function render() {
  if (!data) return;
  document.querySelectorAll('.tabs button').forEach(b => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('#content').innerHTML = tabs[tab]();
}
function go(next) { tab = next; render(); window.scrollTo(0, 0); }
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => go(b.dataset.tab));

// Keep the caret in search boxes while the list re-renders.
function rerenderKeepingFocus(id) {
  const box = $('#' + id), at = box.selectionStart;
  render();
  const next = $('#' + id);
  next.focus();
  next.setSelectionRange(at, at);
}
document.addEventListener('input', event => {
  if (event.target.id === 'guestSearch') { view.guestSearch = event.target.value; rerenderKeepingFocus('guestSearch'); }
  if (event.target.id === 'rsvpSearch') { view.rsvpSearch = event.target.value; rerenderKeepingFocus('rsvpSearch'); }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!['guestForm','settingsForm'].includes(form.id)) return;
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form));
  const button = form.querySelector('button');
  if (form.id === 'guestForm') {
    await act(button, '/api/admin/guests', {method:'POST', body:JSON.stringify(payload)}, 'Tamu ditambahkan.');
  } else {
    payload.eventDate = payload.eventDate + ':00+07:00';
    await act(button, '/api/admin/settings', {method:'PUT', body:JSON.stringify(payload)}, 'Pengaturan tersimpan.');
  }
});

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const guest = id => data.guests.find(g => g.id === id);
  const d = button.dataset;

  if (d.goto) return go(d.goto);
  if (d.rsvpFilter) { view.rsvpFilter = d.rsvpFilter; return render(); }
  if (d.wishFilter) { view.wishFilter = d.wishFilter; return render(); }
  if (button.id === 'exportRsvp') return exportRsvp();

  if (d.copy) {
    try { await navigator.clipboard.writeText(linkFor(guest(d.copy))); toast('Tautan disalin.'); }
    catch { prompt('Salin tautan ini:', linkFor(guest(d.copy))); }
    return;
  }
  if (d.wa) {
    const g = guest(d.wa);
    const text = `Assalamualaikum ${g.displayName},\n\nDengan penuh kebahagiaan, kami mengundang Anda ke pernikahan ${data.settings.coupleNames}.\n\nBuka undangan Anda di sini:\n${linkFor(g)}\n\nMerupakan kehormatan bagi kami atas kehadiran dan doa restu Anda.`;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
    return;
  }
  if (d.editPax) {
    const g = guest(d.editPax);
    const value = prompt('Maksimal jumlah orang untuk ' + g.displayName + ' (1–10):', g.maxPax);
    if (value === null) return;
    return act(button, '/api/admin/guests/' + g.id, {method:'POST', body:JSON.stringify({maxPax:Number(value)})}, 'Jumlah maksimal diperbarui.');
  }
  if (d.toggle) {
    const g = guest(d.toggle);
    return act(button, '/api/admin/guests/' + g.id, {method:'POST', body:JSON.stringify({active:!g.active})}, g.active ? 'Tautan dinonaktifkan.' : 'Tautan diaktifkan.');
  }
  if (d.deleteRsvp) {
    const r = data.rsvps.find(row => row.id === d.deleteRsvp);
    if (!confirm('Hapus konfirmasi dari "' + r.guestName + '"?')) return;
    return act(button, '/api/admin/rsvps/' + r.id + '/delete', {method:'POST'}, 'Konfirmasi dihapus.');
  }
  if (d.deleteGuest) {
    const g = guest(d.deleteGuest);
    if (!confirm('Hapus tamu "' + g.displayName + '"? Konfirmasi kehadirannya ikut terhapus.')) return;
    return act(button, '/api/admin/guests/' + g.id + '/delete', {method:'POST'}, 'Tamu dihapus.');
  }
  if (d.wish) {
    if (d.action === 'delete' && !confirm('Hapus ucapan ini secara permanen?')) return;
    const done = {approve:'Ucapan disetujui.', hide:'Ucapan disembunyikan.', delete:'Ucapan dihapus.'}[d.action];
    return act(button, '/api/admin/guestbook/' + d.wish + '/' + d.action, {method:'POST'}, done);
  }
});

load();
