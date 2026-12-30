const DB_PREFIX = "irma_db_";
const QUEUE_KEY = "irma_sync_queue";
let klien = null;
let sedangSinkron = false;
let pemberitahuSinkron = null;
let pemberitahuAntrean = null;

export function pasangKlien(klienSupabase) {
  klien = klienSupabase || null;
}

export function pasangPemberitahu({ onSinkron, onAntrean } = {}) {
  pemberitahuSinkron = typeof onSinkron === "function" ? onSinkron : null;
  pemberitahuAntrean = typeof onAntrean === "function" ? onAntrean : null;
}

function getCache(table) {
  const raw = localStorage.getItem(DB_PREFIX + table);
  return raw ? JSON.parse(raw) : [];
}

function setCache(table, rows) {
  localStorage.setItem(DB_PREFIX + table, JSON.stringify(rows));
}

function getQueue() {
  const raw = localStorage.getItem(QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function setQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

function idSementara() {
  return "tmp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}

function notifikasiAntrean() {
  if (pemberitahuAntrean) pemberitahuAntrean(jumlahAntreanOffline());
}

export async function dbSelect(table) {
  if (navigator.onLine && klien) {
    try {
      const { data, error } = await klien.from(table).select("*");
      if (!error && data) {
        const pending = getCache(table).filter((r) => r._pending);
        setCache(table, [...data, ...pending]);
      }
    } catch (e) {
      /* gagal ambil dari server -> lanjut pakai cache yang ada */
    }
  }
  return getCache(table).filter((r) => !r._deleted);
}

export async function dbInsert(table, payload) {
  const cache = getCache(table);
  const tempId = idSementara();
  const row = { ...payload, id: tempId, _pending: true, created_at: new Date().toISOString() };
  cache.push(row);
  setCache(table, cache);

  const queue = getQueue();
  queue.push({ table, op: "insert", tempId, payload });
  setQueue(queue);
  notifikasiAntrean();

  if (navigator.onLine) await prosesAntreanSinkronisasi();
  return row;
}

export async function dbUpdate(table, id, payload) {
  const cache = getCache(table);
  const idx = cache.findIndex((r) => String(r.id) === String(id));
  if (idx >= 0) cache[idx] = { ...cache[idx], ...payload };
  setCache(table, cache);

  const queue = getQueue();
  const insertTertunda = queue.find((q) => q.op === "insert" && String(q.tempId) === String(id));
  if (insertTertunda) {
    insertTertunda.payload = { ...insertTertunda.payload, ...payload };
  } else {
    queue.push({ table, op: "update", targetId: id, payload });
  }
  setQueue(queue);
  notifikasiAntrean();

  if (navigator.onLine) await prosesAntreanSinkronisasi();
}

export async function dbDelete(table, id) {
  const cache = getCache(table);
  const idx = cache.findIndex((r) => String(r.id) === String(id));
  const queue = getQueue();

  const insertTertunda = queue.some((q) => q.op === "insert" && String(q.tempId) === String(id));
  if (insertTertunda) {
    setQueue(queue.filter((q) => !(q.op === "insert" && String(q.tempId) === String(id))));
    if (idx >= 0) cache.splice(idx, 1);
    setCache(table, cache);
    notifikasiAntrean();
    return;
  }

  if (idx >= 0) cache[idx]._deleted = true;
  setCache(table, cache);
  queue.push({ table, op: "delete", targetId: id });
  setQueue(queue);
  notifikasiAntrean();

  if (navigator.onLine) await prosesAntreanSinkronisasi();
}

export async function dbDeleteHard(table, id) {
  const cache = getCache(table);
  const queue = getQueue();
  setCache(table, cache.filter((r) => String(r.id) !== String(id)));

  const insertTertunda = queue.some((q) => q.op === "insert" && String(q.tempId) === String(id));
  if (!insertTertunda) queue.push({ table, op: "delete", targetId: id });
  setQueue(queue);
  notifikasiAntrean();

  if (navigator.onLine) await prosesAntreanSinkronisasi();
}

export async function dbUpsert(table, id, payload) {
  const cache = getCache(table);
  const idx = cache.findIndex((r) => String(r.id) === String(id));
  const rowBaru = { ...payload, id };
  if (idx >= 0) cache[idx] = { ...cache[idx], ...rowBaru };
  else cache.push(rowBaru);
  setCache(table, cache);

  const queue = getQueue();
  queue.push({ table, op: "upsert", targetId: id, payload: rowBaru });
  setQueue(queue);
  notifikasiAntrean();

  if (navigator.onLine) await prosesAntreanSinkronisasi();
}

function terapkanIdMap(table, payload, idMap) {
  if (table === "tabel_absensi" && payload.siswa_id && idMap[payload.siswa_id] !== undefined) {
    return { ...payload, siswa_id: idMap[payload.siswa_id] };
  }
  return payload;
}

function gantiIdCache(table, tempId, dataAsli) {
  const cache = getCache(table);
  const idx = cache.findIndex((r) => String(r.id) === String(tempId));
  if (idx >= 0) cache[idx] = { ...dataAsli, _pending: false };
  setCache(table, cache);
}

function hapusDariCache(table, id) {
  setCache(table, getCache(table).filter((r) => String(r.id) !== String(id)));
}

export async function prosesAntreanSinkronisasi() {
  if (sedangSinkron || !navigator.onLine || !klien) return;
  sedangSinkron = true;

  try {
    const queue = getQueue();
    if (queue.length === 0) {
      notifikasiAntrean();
      return;
    }

    const idMap = {};
    const sisaGagal = [];

    for (const item of queue) {
      try {
        if (item.op === "insert") {
          const payload = terapkanIdMap(item.table, item.payload, idMap);
          const { data, error } = await klien.from(item.table).insert(payload).select().single();
          if (error) throw error;
          idMap[item.tempId] = data.id;
          gantiIdCache(item.table, item.tempId, data);
        } else if (item.op === "update") {
          const realId = idMap[item.targetId] || item.targetId;
          const payload = terapkanIdMap(item.table, item.payload, idMap);
          const { error } = await klien.from(item.table).update(payload).eq("id", realId);
          if (error) throw error;
        } else if (item.op === "upsert") {
          const { error } = await klien.from(item.table).upsert(item.payload);
          if (error) throw error;
        } else if (item.op === "delete") {
          const realId = idMap[item.targetId] || item.targetId;
          const { error } = await klien.from(item.table).delete().eq("id", realId);
          if (error) throw error;
          hapusDariCache(item.table, item.targetId);
        }
      } catch (err) {
        console.error("Gagal sinkron item:", item, err?.message || err);
        sisaGagal.push(item);
      }
    }

    setQueue(sisaGagal);

    if (Object.keys(idMap).length > 0) {
      const cacheAbsensi = getCache("tabel_absensi");
      cacheAbsensi.forEach((row) => {
        if (idMap[row.siswa_id] !== undefined) row.siswa_id = idMap[row.siswa_id];
      });
      setCache("tabel_absensi", cacheAbsensi);
    }

    if (sisaGagal.length === 0 && queue.length > 0 && pemberitahuSinkron) {
      pemberitahuSinkron(`${queue.length} perubahan berhasil disinkronkan.`);
    }
    notifikasiAntrean();
  } finally {
    sedangSinkron = false;
  }
}

export function jumlahAntreanOffline() {
  return getQueue().length;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => prosesAntreanSinkronisasi());
}
