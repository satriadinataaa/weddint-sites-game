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
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'weddingjourney';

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

function loadStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2));
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch { return structuredClone(seed); }
}
let store = loadStore();
function saveStore() { fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2)); }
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
function publicData(token) {
  const guest = store.guests.find(g => g.token === token && g.active) || null;
  return { settings: store.settings, guest: guest && { id: guest.id, displayName: guest.displayName, maxPax: guest.maxPax }, stories: store.stories.filter(s => s.status === 'published').sort((a,b) => a.sortOrder - b.sortOrder), gallery: store.gallery.filter(p => p.status === 'published').sort((a,b) => a.sortOrder - b.sortOrder), guestbook: store.guestbook.filter(g => g.status === 'published').slice(-30).reverse() };
}
function audit(action, entity, entityId) { store.audit.push({ id: id('audit'), action, entity, entityId, timestamp: new Date().toISOString() }); store.audit = store.audit.slice(-200); }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  try {
    if (pathname === '/api/site' && req.method === 'GET') return json(res, 200, publicData(url.searchParams.get('token') || 'nara-raka'));
    if (pathname === '/api/rsvp' && req.method === 'POST') {
      const input = await body(req); const guest = store.guests.find(g => g.token === input.token && g.active);
      const pax = Number(input.pax); const status = input.status === 'attending' ? 'attending' : 'not_attending';
      if (!guest || !Number.isInteger(pax) || pax < 0 || pax > guest.maxPax || (status === 'attending' && pax < 1)) return json(res, 400, { error: 'Data RSVP tidak valid.' });
      const existing = store.rsvps.find(r => r.guestId === guest.id); const record = { id: existing?.id || id('rsvp'), guestId: guest.id, guestName: guest.displayName, status, pax, note: String(input.note || '').slice(0, 300), updatedAt: new Date().toISOString() };
      const message = String(input.message || '').trim();
      if (message && (message.length < 3 || message.length > 500)) return json(res, 400, { error: 'Isi ucapan dengan 3?500 karakter.' });
      if (existing) Object.assign(existing, record);
      else store.rsvps.push(record);
      if (message && !store.guestbook.some(wish => wish.guestId === guest.id && wish.message === message)) {
        store.guestbook.push({ id: id('wish'), guestId: guest.id, name: guest.displayName, message, status: 'pending', createdAt: record.updatedAt });
      }
      saveStore();
      return json(res, 200, { ok: true, rsvp: record, message: message ? 'Konfirmasi tersimpan. Ucapan Anda menunggu moderasi.' : 'Konfirmasi kehadiran Anda tersimpan.' });
    }
    if (pathname === '/api/guestbook' && req.method === 'POST') {
      const input = await body(req); const guest = store.guests.find(g => g.token === input.token && g.active); const name = String(input.name || guest?.displayName || '').trim(); const message = String(input.message || '').trim();
      if (!name || message.length < 3 || message.length > 500) return json(res, 400, { error: 'Nama dan ucapan wajib diisi (3–500 karakter).' });
      store.guestbook.push({ id: id('wish'), guestId: guest?.id || null, name: name.slice(0, 80), message, status: 'pending', createdAt: new Date().toISOString() }); saveStore(); return json(res, 201, { ok: true, message: 'Ucapanmu sudah masuk dan menunggu moderasi.' });
    }
    if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
      if (!auth(req, res)) return;
      if (pathname === '/admin' && req.method === 'GET') return serve(res, 'admin.html');
      if (pathname === '/api/admin/overview' && req.method === 'GET') return json(res, 200, { settings: store.settings, guests: store.guests, rsvps: store.rsvps, guestbook: store.guestbook, stories: store.stories, gallery: store.gallery, audit: store.audit.slice(-20).reverse() });
      if (pathname === '/api/admin/settings' && req.method === 'PUT') { const input = await body(req); store.settings = { ...store.settings, ...Object.fromEntries(Object.keys(store.settings).map(k => [k, String(input[k] ?? store.settings[k]).slice(0, 1000)])) }; audit('update', 'settings', 'settings'); saveStore(); return json(res, 200, store.settings); }
      if (pathname === '/api/admin/gallery' && req.method === 'POST') {
        const input = await body(req); const imageUrl = String(input.imageUrl || '').trim(); const caption = String(input.caption || '').trim(); const category = String(input.category || 'Other').trim();
        if (!/^https?:\/\//i.test(imageUrl) || !caption || caption.length > 160 || category.length > 60) return json(res, 400, { error: 'URL foto, caption, dan kategori wajib valid.' });
        const photo = { id: id('photo'), category, caption, imageUrl, status: input.status === 'hidden' ? 'hidden' : 'published', sortOrder: Number(input.sortOrder) || store.gallery.length + 1 };
        store.gallery.push(photo); audit('create', 'gallery', photo.id); saveStore(); return json(res, 201, photo);
      }
      const galleryEdit = pathname.match(/^\/api\/admin\/gallery\/([^/]+)$/);
      if (galleryEdit && req.method === 'PUT') {
        const input = await body(req); const photo = store.gallery.find(x => x.id === galleryEdit[1]); if (!photo) return json(res, 404, { error: 'Foto tidak ditemukan.' });
        if (input.imageUrl !== undefined && !/^https?:\/\//i.test(String(input.imageUrl))) return json(res, 400, { error: 'URL foto tidak valid.' });
        Object.assign(photo, { imageUrl: String(input.imageUrl ?? photo.imageUrl).trim(), caption: String(input.caption ?? photo.caption).trim().slice(0, 160), category: String(input.category ?? photo.category).trim().slice(0, 60), status: input.status === 'hidden' ? 'hidden' : input.status === 'published' ? 'published' : photo.status, sortOrder: Number(input.sortOrder ?? photo.sortOrder) || photo.sortOrder });
        audit('update', 'gallery', photo.id); saveStore(); return json(res, 200, photo);
      }
      const match = pathname.match(/^\/api\/admin\/(guestbook|gallery|stories)\/([^/]+)\/(approve|hide|delete)$/);
      if (match && req.method === 'POST') { const [, collection, itemId, action] = match; const list = collection === 'guestbook' ? store.guestbook : collection === 'gallery' ? store.gallery : store.stories; const item = list.find(x => x.id === itemId); if (!item) return json(res, 404, { error: 'Data tidak ditemukan.' }); if (action === 'delete') list.splice(list.indexOf(item), 1); else item.status = action === 'approve' ? 'published' : 'hidden'; audit(action, collection, itemId); saveStore(); return json(res, 200, { ok: true }); }
      if (pathname === '/api/admin/guests' && req.method === 'POST') { const input = await body(req); if (!input.displayName) return json(res, 400, { error: 'Nama tamu wajib diisi.' }); const guest = { id: id('guest'), displayName: String(input.displayName).slice(0, 100), token: String(input.token || input.displayName).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'), maxPax: Math.max(1, Math.min(10, Number(input.maxPax) || 1)), active: true }; store.guests.push(guest); audit('create', 'guest', guest.id); saveStore(); return json(res, 201, guest); }
      if (pathname.startsWith('/api/admin/') && req.method !== 'GET') return json(res, 404, { error: 'Endpoint admin tidak ditemukan.' });
    }
    return serve(res, pathname === '/' ? 'index.html' : pathname.slice(1));
  } catch (error) { console.error(error); json(res, 500, { error: 'Terjadi kesalahan server.' }); }
});

function serve(res, file) { const safe = path.normalize(file).replace(/^([.][.][\\/])+/, ''); const filePath = path.join(PUBLIC, safe); if (!filePath.startsWith(PUBLIC) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return json(res, 404, { error: 'Not found' }); const ext = path.extname(filePath); const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png' }; res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' }); fs.createReadStream(filePath).pipe(res); }
server.listen(PORT, () => console.log(`Wedding Journey running at http://localhost:${PORT}`));

