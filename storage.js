const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

const INDEX = 'wedding/v1/index.json';
const collections = ['rsvps', 'guestbook'];

function localStorage(filename, initial) {
  return {
    async run(write, apply) {
      const exists = fs.existsSync(filename);
      const state = exists ? JSON.parse(fs.readFileSync(filename, 'utf8')) : initial();
      const result = apply(state);
      if ((!exists || write) && result.status < 300) {
        fs.mkdirSync(path.dirname(filename), { recursive: true });
        const temp = filename + '.' + randomUUID() + '.tmp';
        try {
          fs.writeFileSync(temp, JSON.stringify(state, null, 2));
          fs.renameSync(temp, filename);
        } finally {
          fs.rmSync(temp, { force: true });
        }
      }
      return result;
    }
  };
}

function privateStorage(blob, initial) {
  const baseOptions = { access: 'private' };
  const baseJsonOptions = { ...baseOptions, contentType: 'application/json', addRandomSuffix: false };
  // Submission files are immutable. Only the small index needs an uncached read.
  const cache = new Map();
  async function submission(file, options) {
    if (cache.has(file)) return cache.get(file);
    const object = await blob.get(file, options);
    if (!object) throw new Error('Berkas pengiriman tidak ditemukan.');
    const data = await new Response(object.stream).json();
    if (cache.size >= 512) cache.delete(cache.keys().next().value);
    cache.set(file, data);
    return data;
  }

  async function readState(index, options) {
    const files = new Set(collections.flatMap(key => index[key].map(row => row.file).filter(Boolean)));
    const docs = new Map();
    const paths = [...files];
    for (let i = 0; i < paths.length; i += 16) {
      await Promise.all(paths.slice(i, i + 16).map(async file => docs.set(file, await submission(file, options))));
    }
    const state = structuredClone(index);
    for (const key of collections) {
      state[key] = state[key].map(row => {
        if (!row.file) return row;
        const record = docs.get(row.file)[key];
        return key === 'guestbook' ? { ...record, status: row.status } : { ...record };
      });
    }
    return state;
  }

  // The version comes from head(), the same API that checks ifMatch on put, so the two
  // always agree. The content is trusted only when get() returns that same version;
  // otherwise the read was stale (or raced a write) and the caller tries again.
  const bareEtag = value => String(value || '').replace(/^W\//, '').replace(/"/g, '');
  async function readIndex(options) {
    let meta;
    try {
      meta = await blob.head(INDEX, options);
    } catch (error) {
      if (error instanceof blob.BlobNotFoundError) return { index: null, etag: null };
      throw error;
    }
    const current = await blob.get(INDEX, { ...options, useCache: false });
    if (!current) return { stale: 'index exists but read returned nothing' };
    if (bareEtag(current.blob.etag) !== bareEtag(meta.etag)) {
      return { stale: 'read version ' + current.blob.etag + ' differs from ' + meta.etag };
    }
    return { index: await new Response(current.stream).json(), etag: meta.etag };
  }

  return {
    // auth carries this request's Vercel OIDC token and store id, when the platform sends them.
    async run(write, apply, auth = {}) {
      const options = { ...baseOptions, ...auth };
      const jsonOptions = { ...baseJsonOptions, ...auth };
      let reason = '';
      for (let attempt = 0; attempt < 8; attempt++) {
        if (attempt) await delay(attempt * (40 + Math.random() * 60));
        const current = await readIndex(options);
        if (current.stale) { reason = current.stale; continue; }
        const index = current.index || initial();
        const state = await readState(index, options);
        const result = apply(state);
        if (!write || result.status >= 300) return result;

        // Write the RSVP and its optional wish together before publishing their references.
        let file;
        if (result.submission) {
          file = 'wedding/v1/submissions/' + randomUUID() + '.json';
          await blob.put(file, JSON.stringify(result.submission), jsonOptions);
        }
        for (const key of collections) {
          const previous = new Map(index[key].map(row => [row.id, row]));
          state[key] = state[key].map(row => {
            const source = result.submission?.[key]?.id === row.id ? file : previous.get(row.id)?.file;
            if (!source) return row; // Records imported from the local store.
            const ref = { id: row.id, file: source };
            if (key === 'guestbook') ref.status = row.status;
            return ref;
          });
        }
        try {
          await blob.put(INDEX, JSON.stringify(state), {
            ...jsonOptions, allowOverwrite: Boolean(current.etag),
            ...(current.etag && { ifMatch: current.etag })
          });
          return result;
        } catch (error) {
          // A first writer can also lose a create-only race before an ETag exists.
          const conflict = error instanceof blob.BlobPreconditionFailedError ||
            (!current.etag && /already exists/i.test(error.message));
          if (!conflict) throw error;
          reason = 'conflict: ' + error.message;
          if (file) await blob.del(file, options);
        }
      }
      console.error('Blob index still busy after retries:', reason);
      throw new Error('Penyimpanan sedang sibuk. Coba kembali.');
    }
  };
}

module.exports = { localStorage, privateStorage };
