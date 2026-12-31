const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');
const PORT = Number(process.env.PORT || 3000);
const hosted = Boolean(process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const ADMIN_USER = process.env.ADMIN_USER || (hosted ? undefined : 'admin');
const ADMIN_PASS = process.env.ADMIN_PASS || (hosted ? undefined : 'weddingjourney');

const seed = {
  settings: {
    coupleNames: 'Nara & Raka',
    headline: 'Our next great adventure starts here.',
    description: 'Dua perjalanan, satu tujuan. Temani kami merayakan hari ketika semua rute membawa kami pulang.',
    eventDate: '2026-12-12T08:00:00+07:00',
    ceremonyTime: '08:00 - 10:00 WIB',
    receptionTime: '11:00 - 14:00 WIB',
    venue: 'The Langit Garden, Jakarta Selatan',
    address: 'Jl. Senopati No. 88, Jakarta Selatan',
    mapUrl: 'https://maps.google.com/?q=The+Langit+Garden+Jakarta',
    heroImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=85'
  },
  guests: [
    { id: 'guest-001', displayName: 'Sahabat Perjalanan', token: 'nara-raka', maxPax: 2, active: true }
  ],
  stories: [
    { id: 'story-1', date: '2019 — START', title: 'First checkpoint', description: 'Satu kopi, satu obrolan panjang, dan sebuah rute baru yang belum kami tahu ujungnya.', status: 'published', sortOrder: 1 },
    { id: 'story-2', date: '2021 — DETOUR', title: 'Finding our rhythm', description: 'Dari road trip spontan sampai hari-hari biasa yang terasa seperti petualangan kecil.', status: 'published', sortOrder: 2 },
    { id: 'story-3', date: '2024 — SUMMIT', title: 'The question', description: 'Di bawah langit sore, Raka bertanya. Nara menjawab dengan senyum yang sama.', status: 'published', sortOrder: 3 },
    { id: 'story-4', date: '2026 — NEXT STOP', title: 'The wedding day', description: 'Checkpoint berikutnya ada di depan mata. Kami ingin merayakannya bersama orang-orang tersayang.', status: 'published', sortOrder: 4 }
  ],
  gallery: [
    { id: 'photo-1', category: 'Road trips', caption: 'A little detour in Ubud', imageUrl: 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=80', status: 'published', sortOrder: 1 },
    { id: 'photo-2', category: 'Road trips', caption: 'Sunset, always', imageUrl: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80', status: 'published', sortOrder: 2 },
    { id: 'photo-3', category: 'Us', caption: 'The everyday kind of magic', imageUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80', status: 'published', sortOrder: 3 },
    { id: 'photo-4', category: 'Us', caption: 'Keep going together', imageUrl: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80', status: 'published', sortOrder: 4 },
    { id: 'photo-5', category: 'Little things', caption: 'A table for two', imageUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80', status: 'published', sortOrder: 5 },
    { id: 'photo-6', category: 'Little things', caption: 'Home is a feeling', imageUrl: 'https://images.unsplash.com/photo-1464207687429-7505649dae38?auto=format&fit=crop&w=1200&q=80', status: 'published', sortOrder: 6 }
  ],
  rsvps: [],
  guestbook: [],
  audit: []
};

const { localStorage, privateStorage } = require('./storage');
const storage = hosted
  ? privateStorage(require('@vercel/blob'), () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')))
  : localStorage(DATA_FILE, () => structuredClone(seed));
// Read-only copy of the bundled data, so the invitation still opens if Blob is unreachable.
const bundled = localStorage(DATA_FILE, () => structuredClone(seed));

// Vercel sends a per-request OIDC token for Blob stores connected with BLOB_STORE_ID.
function blobAuth(req) {
  const oidcToken = req.headers['x-vercel-oidc-token'];
  const storeId = process.env.BLOB_STORE_ID;
  return oidcToken && storeId ? { oidcToken, storeId } : {};
}

function result(status, data, submission) { return { status, data, submission }; }
function id(prefix) { return `${prefix}-${crypto.randomBytes(5).toString('hex')}`; }
function json(res, status, body) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); }
function body(req) { return new Promise((resolve, reject) => { let data = ''; req.on('data', chunk => { data += chunk; if (data.length > 1e6) req.destroy(); }); req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('Invalid JSON')); } }); req.on('error', reject); }); }
function auth(req, res) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) { res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Wedding Journey Admin"' }); res.end('Authentication required'); return false; }
  const decoded = Buffer.from(header.slice(6), 'base64').toString();
  const index = decoded.indexOf(':');
  const user = index >= 0 ? decoded.slice(0, index) : '';
  const pass = index >= 0 ? decoded.slice(index + 1) : '';
  if (user !== ADMIN_USER || pass !== ADMIN_PASS) { res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Wedding Journey Admin"' }); res.end('Invalid credentials'); return false; }
  return true;
}
// A guest is whoever the invitation link names: /?to=Bapak+Ahmad. The list in the admin panel is
// optional; a name on it only adds its own seat limit and the "not answered yet" overview.
const OPEN_PAX = 5; // seats for a name that is not on the list
const guestName = value => String(value || '').normalize('NFC').replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, 80).trim();
const sameName = (a, b) => guestName(a).toLowerCase() === guestName(b).toLowerCase();
const listedGuest = (store, name) => store.guests.find(g => sameName(g.displayName, name));

function publicData(store, to, token) {
  // Links from before ?to= carried a code instead of a name; they keep working.
  const listed = guestName(to) ? listedGuest(store, to) : store.guests.find(g => token && g.token === token);
  const name = listed ? (listed.active ? listed.displayName : '') : guestName(to);
  return { settings: store.settings, guest: { displayName: name, maxPax: (name && listed?.maxPax) || OPEN_PAX }, stories: store.stories.filter(s => s.status === 'published').sort((a,b) => a.sortOrder - b.sortOrder), gallery: store.gallery.filter(p => p.status === 'published').sort((a,b) => a.sortOrder - b.sortOrder), guestbook: store.guestbook.filter(g => g.status === 'published').slice(-30).reverse() };
}
function audit(store, action, entity, entityId) { store.audit.push({ id: id('audit'), action, entity, entityId, timestamp: new Date().toISOString() }); store.audit = store.audit.slice(-200); }

function api(store, method, url, input) {
  const pathname = url.pathname;
  if (pathname === '/api/site' && method === 'GET') return result(200, publicData(store, url.searchParams.get('to'), url.searchParams.get('guest')));
  if (pathname === '/api/rsvp' && method === 'POST') {
    const name = guestName(input.name);
    if (!name) return result(400, { error: 'Tulis nama Anda dulu.' });
    const guest = listedGuest(store, name);
    // Names typed in by hand on a link without ?to= are told apart per browser, so two people called Budi both count.
    const device = guest ? '' : String(input.device || '').slice(0, 40);
    const own = row => sameName(row.guestName ?? row.name, name) && (row.device || '') === device;
    const pax = Number(input.pax); const status = input.status === 'attending' ? 'attending' : 'not_attending';
    if (!Number.isInteger(pax) || pax < 0 || pax > (guest?.maxPax || OPEN_PAX) || (status === 'attending' && pax < 1)) return result(400, { error: 'Data RSVP tidak valid.' });
    const existing = store.rsvps.find(own); const record = { id: existing?.id || id('rsvp'), guestId: guest?.id || null, guestName: guest?.displayName || name, ...(device && { device }), status, pax, note: String(input.note || '').slice(0, 300), updatedAt: new Date().toISOString() };
    const message = String(input.message || '').trim();
    if (message && (message.length < 3 || message.length > 500)) return result(400, { error: 'Isi ucapan dengan 3–500 karakter.' });
    if (existing) Object.assign(existing, record);
    else store.rsvps.push(record);
    let wish;
    if (message && !store.guestbook.some(wish => own(wish) && wish.message === message)) {
      wish = { id: id('wish'), guestId: record.guestId, name: record.guestName, ...(device && { device }), message, status: 'pending', createdAt: record.updatedAt };
      store.guestbook.push(wish);
    }
    return result(200, { ok: true, rsvp: record, message: message ? 'Sudah kami catat, terima kasih! Pesannya kami baca dulu sebelum tampil di sini.' : 'Sudah kami catat. Terima kasih sudah mengabari!' }, { rsvps: record, guestbook: wish });
  }
  if (pathname === '/api/guestbook' && method === 'POST') {
    const name = guestName(input.name); const message = String(input.message || '').trim();
    if (!name || message.length < 3 || message.length > 500) return result(400, { error: 'Nama dan ucapan wajib diisi (3–500 karakter).' });
    const wish = { id: id('wish'), guestId: listedGuest(store, name)?.id || null, name, message, status: 'pending', createdAt: new Date().toISOString() };
    store.guestbook.push(wish);
    return result(201, { ok: true, message: 'Ucapanmu sudah masuk dan menunggu moderasi.' }, { guestbook: wish });
  }
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    if (pathname === '/api/admin/overview' && method === 'GET') return result(200, { settings: store.settings, guests: store.guests, rsvps: store.rsvps, guestbook: store.guestbook, stories: store.stories, gallery: store.gallery, audit: store.audit.slice(-20).reverse() });
    if (pathname === '/api/admin/settings' && method === 'PUT') { if (input.eventDate !== undefined && Number.isNaN(Date.parse(input.eventDate))) return result(400, { error: 'Tanggal acara tidak valid.' }); if (input.mapUrl && !/^https?:\/\//i.test(String(input.mapUrl))) return result(400, { error: 'Link peta harus diawali http:// atau https://.' }); store.settings = { ...store.settings, ...Object.fromEntries(Object.keys(store.settings).map(k => [k, String(input[k] ?? store.settings[k]).slice(0, 1000)])) }; audit(store, 'update', 'settings', 'settings'); return result(200, store.settings); }
    if (pathname === '/api/admin/gallery' && method === 'POST') {
      const imageUrl = String(input.imageUrl || '').trim(); const caption = String(input.caption || '').trim(); const category = String(input.category || 'Other').trim();
      if (!/^https?:\/\//i.test(imageUrl) || !caption || caption.length > 160 || category.length > 60) return result(400, { error: 'URL foto, caption, dan kategori wajib valid.' });
      const photo = { id: id('photo'), category, caption, imageUrl, status: input.status === 'hidden' ? 'hidden' : 'published', sortOrder: Number(input.sortOrder) || store.gallery.length + 1 };
      store.gallery.push(photo); audit(store, 'create', 'gallery', photo.id); return result(201, photo);
    }
    const galleryEdit = pathname.match(/^\/api\/admin\/gallery\/([^/]+)$/);
    if (galleryEdit && method === 'PUT') {
      const photo = store.gallery.find(x => x.id === galleryEdit[1]); if (!photo) return result(404, { error: 'Foto tidak ditemukan.' });
      if (input.imageUrl !== undefined && !/^https?:\/\//i.test(String(input.imageUrl))) return result(400, { error: 'URL foto tidak valid.' });
      Object.assign(photo, { imageUrl: String(input.imageUrl ?? photo.imageUrl).trim(), caption: String(input.caption ?? photo.caption).trim().slice(0, 160), category: String(input.category ?? photo.category).trim().slice(0, 60), status: input.status === 'hidden' ? 'hidden' : input.status === 'published' ? 'published' : photo.status, sortOrder: Number(input.sortOrder ?? photo.sortOrder) || photo.sortOrder });
      audit(store, 'update', 'gallery', photo.id); return result(200, photo);
    }
    const match = pathname.match(/^\/api\/admin\/(guestbook|gallery|stories)\/([^/]+)\/(approve|hide|delete)$/);
    if (match && method === 'POST') { const [, collection, itemId, action] = match; const list = collection === 'guestbook' ? store.guestbook : collection === 'gallery' ? store.gallery : store.stories; const item = list.find(x => x.id === itemId); if (!item) return result(404, { error: 'Data tidak ditemukan.' }); if (action === 'delete') list.splice(list.indexOf(item), 1); else item.status = action === 'approve' ? 'published' : 'hidden'; audit(store, action, collection, itemId); return result(200, { ok: true }); }
    const rsvpDelete = pathname.match(/^\/api\/admin\/rsvps\/([^/]+)\/delete$/);
    if (rsvpDelete && method === 'POST') {
      const rsvp = store.rsvps.find(r => r.id === rsvpDelete[1]);
      if (!rsvp) return result(404, { error: 'Konfirmasi tidak ditemukan.' });
      store.rsvps.splice(store.rsvps.indexOf(rsvp), 1); audit(store, 'delete', 'rsvp', rsvp.id); return result(200, { ok: true });
    }
    if (pathname === '/api/admin/guests' && method === 'POST') {
      const displayName = guestName(input.displayName);
      if (!displayName) return result(400, { error: 'Nama tamu wajib diisi.' });
      // The name is the invitation link, so it can be on the list only once.
      if (listedGuest(store, displayName)) return result(400, { error: 'Nama ini sudah ada di daftar tamu.' });
      const guest = { id: id('guest'), displayName, maxPax: Math.max(1, Math.min(10, Number(input.maxPax) || 1)), active: true };
      store.guests.push(guest); audit(store, 'create', 'guest', guest.id); return result(201, guest);
    }
    const guestEdit = pathname.match(/^\/api\/admin\/guests\/([^/]+)(\/delete)?$/);
    if (guestEdit && method === 'POST') {
      const guest = store.guests.find(g => g.id === guestEdit[1]);
      if (!guest) return result(404, { error: 'Tamu tidak ditemukan.' });
      if (guestEdit[2]) { store.guests.splice(store.guests.indexOf(guest), 1); store.rsvps = store.rsvps.filter(r => r.device || !sameName(r.guestName, guest.displayName)); audit(store, 'delete', 'guest', guest.id); return result(200, { ok: true }); }
      if (input.displayName !== undefined) { const name = guestName(input.displayName); if (!name) return result(400, { error: 'Nama tamu wajib diisi.' }); guest.displayName = name; }
      if (input.maxPax !== undefined) guest.maxPax = Math.max(1, Math.min(10, Number(input.maxPax) || 1));
      if (input.active !== undefined) guest.active = Boolean(input.active);
      audit(store, 'update', 'guest', guest.id); return result(200, guest);
    }
    if (pathname.startsWith('/api/admin/') && method !== 'GET') return result(404, { error: 'Endpoint admin tidak ditemukan.' });
  }
  return result(404, { error: 'Endpoint tidak ditemukan.' });
}

async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    if ((url.pathname === '/admin' || url.pathname.startsWith('/api/admin')) && !auth(req, res)) return;
    if (url.pathname === '/admin') return serve(res, 'admin.html');
    if (!url.pathname.startsWith('/api/')) return serve(res, url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
    const write = req.method !== 'GET';
    const input = write ? (req.body ?? await body(req)) : {};
    const apply = state => api(state, req.method, url, input);
    let response;
    try {
      response = await storage.run(write, apply, hosted ? blobAuth(req) : undefined);
    } catch (error) {
      if (!hosted) throw error;
      console.error('Blob storage failed:', req.method, url.pathname, error.message);
      // Admins see the real reason and never stale data; guests still get the bundled invitation.
      if (url.pathname.startsWith('/api/admin')) return json(res, 503, { error: 'Penyimpanan gagal: ' + error.message });
      if (write) return json(res, 503, { error: 'Penyimpanan sedang tidak tersedia. Coba kirim kembali nanti.' });
      response = await bundled.run(false, apply);
    }
    return json(res, response.status, response.data);
  } catch (error) {
    console.error(error.message);
    return json(res, 500, { error: 'Terjadi kesalahan server.' });
  }
}

function serve(res, file) { const safe = path.normalize(file).replace(/^([.][.][\\/])+/, ''); const filePath = path.join(PUBLIC, safe); if (!filePath.startsWith(PUBLIC) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return json(res, 404, { error: 'Not found' }); const ext = path.extname(filePath); const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.webp': 'image/webp' }; res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' }); fs.createReadStream(filePath).pipe(res); }
module.exports = handler;
if (require.main === module) {
  http.createServer(handler).listen(PORT, () => console.log('Wedding Journey running at http://localhost:' + PORT));
}
