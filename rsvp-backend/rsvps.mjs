/* Saves RSVPs and hands them back to whoever has the passcode. `store` is any get/set/list/delete key-value store. */
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

const MAX_GUESTS = 4;
const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
/* Capitals don't matter, since phones like to add them. */
const hash = (v) => createHash('sha256').update(String(v).trim().toLowerCase()).digest();

export async function handle(request, { store, passcode, site }) {
  const headers = {
    'access-control-allow-origin': site,
    'access-control-allow-headers': 'authorization',
    'access-control-allow-methods': 'GET, POST, DELETE',
    'cache-control': 'no-store',
    vary: 'origin',
  };
  const send = (status, body) => Response.json(body, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

  if (request.method === 'POST') {
    const raw = await request.text();
    if (raw.length > 10000) return send(413, { ok: false });
    const f = Object.fromEntries(new URLSearchParams(raw));
    const name = text(f.name), email = text(f.email);
    const coming = f.attending === 'Yes';
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || (!coming && f.attending !== 'No')) return send(400, { ok: false });
    const count = Math.min(Math.max(parseInt(f.guests, 10) || 1, 1), MAX_GUESTS);
    const guests = coming ? Array.from({ length: count }, (_, i) => ({
      name: i ? text(f[`guest_${i + 1}`]) : name,
      meal: text(f[`meal_${i + 1}`], 60),
      dietary: text(f[`dietary_${i + 1}`], 500),
    })) : [];
    const id = `${Date.now()}-${randomUUID()}`;
    await store.set(id, JSON.stringify({ id, received: new Date().toISOString(), name, email, coming, guests, song: text(f.song), note: text(f.note, 2000) }));
    return send(200, { ok: true });
  }

  const given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!passcode || !timingSafeEqual(hash(given), hash(passcode))) return send(401, { ok: false });

  if (request.method === 'GET') {
    const { blobs } = await store.list();
    const all = await Promise.all(blobs.map((b) => store.get(b.key)));
    return send(200, { ok: true, replies: all.filter(Boolean).map((r) => JSON.parse(r)).sort((a, b) => a.received < b.received ? 1 : -1) });
  }
  if (request.method === 'DELETE') {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return send(400, { ok: false });
    await store.delete(id);
    return send(200, { ok: true });
  }
  return send(405, { ok: false });
}
