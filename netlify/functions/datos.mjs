// Base compartida de la app AmarYYa · Cartera & Comisiones
// Netlify Function + Netlify Blobs. Sin inicio de sesión: cualquier persona con el enlace puede leer y escribir.
// Cada colección se guarda como un solo registro JSON { idDelDocumento: documento }.
// Las escrituras usan control de versión (ETag) para que dos personas guardando a la vez no se pisen.

import { getStore } from "@netlify/blobs";

const COLS = new Set(["students", "payments", "bonos", "closers", "platforms", "trm", "programas", "config"]);
const MAX_ID = 300;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const fail = (message, status = 400, code = "invalid_argument") => json({ ok: false, code, message }, status);

const store = () => getStore({ name: "amaryya-cartera", consistency: "strong" });

async function readCol(st, col) {
  const r = await st.getWithMetadata(col, { type: "json", consistency: "strong" });
  return r ? { docs: r.data || {}, etag: r.etag || "" } : { docs: {}, etag: "" };
}

// Lee, aplica el cambio y escribe solo si nadie escribió en medio; si hubo choque, reintenta.
async function mutate(st, col, change) {
  for (let i = 0; i < 10; i++) {
    const { docs, etag } = await readCol(st, col);
    change(docs);
    const res = etag ? await st.setJSON(col, docs, { onlyIfMatch: etag }) : await st.setJSON(col, docs, { onlyIfNew: true });
    if (res.modified) return { prevRev: etag, rev: res.etag || "" };
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 160));
  }
  throw Object.assign(new Error("Demasiadas personas guardando al mismo tiempo. Intenta de nuevo."), { code: "conflict" });
}

const validId = (id) => typeof id === "string" && id.length > 0 && id.length <= MAX_ID;
const validItem = (x) => x && typeof x === "object" && !Array.isArray(x);

export default async (req) => {
  const url = new URL(req.url);
  const st = store();
  try {
    if (req.method === "GET") {
      if (url.searchParams.get("ping")) return json({ ok: true, amaryya: true });

      const revs = url.searchParams.get("revs");
      if (revs !== null) {
        const out = {};
        for (const c of revs.split(",").filter((c) => COLS.has(c))) {
          const m = await st.getMetadata(c, { consistency: "strong" });
          out[c] = m ? m.etag || "" : "";
        }
        return json({ ok: true, revs: out });
      }

      const col = url.searchParams.get("col");
      if (!COLS.has(col)) return fail("Colección no válida.");
      const { docs, etag } = await readCol(st, col);
      const id = url.searchParams.get("id");
      if (id !== null) {
        const exists = Object.prototype.hasOwnProperty.call(docs, id);
        return json({ ok: true, exists, item: exists ? docs[id] : null, rev: etag });
      }
      return json({ ok: true, docs: Object.values(docs), rev: etag });
    }

    if (req.method === "POST") {
      let b;
      try { b = await req.json(); } catch (e) { return fail("Solicitud inválida."); }
      if (!b || !COLS.has(b.col)) return fail("Colección no válida.");

      if (b.op === "set") {
        if (!validId(b.id) || !validItem(b.item)) return fail("Registro inválido.");
        return json({ ok: true, ...(await mutate(st, b.col, (d) => { d[b.id] = b.item; })) });
      }
      if (b.op === "delete") {
        if (!validId(b.id)) return fail("Registro inválido.");
        return json({ ok: true, ...(await mutate(st, b.col, (d) => { delete d[b.id]; })) });
      }
      if (b.op === "batch") {
        const sets = Array.isArray(b.sets) ? b.sets : [];
        const dels = Array.isArray(b.dels) ? b.dels : [];
        if (sets.some((x) => !x || !validId(x.id) || !validItem(x.data)) || dels.some((id) => !validId(id))) return fail("Lote inválido.");
        return json({ ok: true, ...(await mutate(st, b.col, (d) => {
          dels.forEach((id) => { delete d[id]; });
          sets.forEach((x) => { d[x.id] = x.data; });
        })) });
      }
      return fail("Operación no válida.");
    }

    return fail("Método no permitido.", 405, "method");
  } catch (e) {
    console.error(e);
    return fail("Error en la base compartida: " + ((e && e.message) || e), e && e.code === "conflict" ? 409 : 500, (e && e.code) || "server");
  }
};

export const config = { path: "/api/db" };
