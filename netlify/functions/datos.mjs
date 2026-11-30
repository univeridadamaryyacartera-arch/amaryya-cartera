// Base de datos compartida de la app AmarYYa (Netlify Blobs).
// Cada registro se guarda por separado (clave "colección/id"), así dos personas pueden guardar
// al mismo tiempo sin pisarse. Cada colección tiene además una marca de versión ("_v/colección")
// para que la app solo descargue lo que cambió. La app la usa en /api/datos.
import { getStore } from "@netlify/blobs";

const COLS = new Set(["students", "payments", "bonos", "closers", "platforms", "trm", "programas", "config"]);
const okCol = (c) => typeof c === "string" && COLS.has(c);
const okId = (id) => typeof id === "string" && id.length > 0 && id.length <= 300;
const key = (col, id) => col + "/" + encodeURIComponent(id);
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
const nuevaVersion = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const store = () => getStore({ name: "amaryya-cartera", consistency: "strong" });

// Ejecuta tareas de a pocas a la vez
async function enParalelo(lista, n, tarea) {
  const out = new Array(lista.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, lista.length) }, async () => {
    while (i < lista.length) { const k = i++; out[k] = await tarea(lista[k]); }
  }));
  return out;
}
async function version(st, col) { return (await st.get("_v/" + col, { type: "text" })) || ""; }
async function marcarCambio(st, col) { const v = nuevaVersion(); await st.set("_v/" + col, v); return v; }
async function leerColeccion(st, col) {
  const { blobs } = await st.list({ prefix: col + "/" });
  const items = {};
  await enParalelo(blobs, 25, async (b) => {
    const d = await st.get(b.key, { type: "json" });
    if (d !== null && d !== undefined) items[decodeURIComponent(b.key.slice(col.length + 1))] = d;
  });
  return items;
}

export default async (req) => {
  const st = store();
  const url = new URL(req.url);
  try {
    if (req.method === "GET") {
      if (url.searchParams.has("ping")) return json({ ok: true });
      const col = url.searchParams.get("col");
      const id = url.searchParams.get("id");
      if (col && id !== null) {                                   // un registro
        if (!okCol(col) || !okId(id)) return json({ error: "Colección o id no válido" }, 400);
        const d = await st.get(key(col, id), { type: "json" });
        return json({ exists: d !== null && d !== undefined, data: d ?? null });
      }
      // Colecciones: solo se envían las que cambiaron desde la versión que ya tiene la app
      const pedidas = (url.searchParams.get("cols") || [...COLS].join(",")).split(",").filter(okCol);
      const conocidas = {};
      (url.searchParams.get("known") || "").split(",").forEach((p) => { const [c, v] = p.split(":"); if (c && v) conocidas[c] = v; });
      const out = {};
      await Promise.all(pedidas.map(async (c) => {
        const v = await version(st, c);
        if (v && conocidas[c] === v) out[c] = { v, same: true };
        else out[c] = { v, items: await leerColeccion(st, c) };
      }));
      return json({ cols: out });
    }

    if (req.method === "POST") {
      const b = await req.json();
      if (!okCol(b.col)) return json({ error: "Colección no válida" }, 400);
      if (b.op === "set") {
        if (!okId(b.id) || typeof b.data !== "object" || b.data === null) return json({ error: "Dato no válido" }, 400);
        await st.setJSON(key(b.col, b.id), b.data);
      } else if (b.op === "delete") {
        if (!okId(b.id)) return json({ error: "Id no válido" }, 400);
        await st.delete(key(b.col, b.id));
      } else if (b.op === "batch") {
        const sets = (Array.isArray(b.sets) ? b.sets : []).filter((s) => s && okId(s.id) && s.data && typeof s.data === "object");
        const dels = (Array.isArray(b.dels) ? b.dels : []).filter(okId);
        if (sets.length + dels.length > 500) return json({ error: "Lote demasiado grande (máximo 500)" }, 400);
        await enParalelo(dels, 20, (id) => st.delete(key(b.col, id)));
        await enParalelo(sets, 20, (s) => st.setJSON(key(b.col, s.id), s.data));
      } else {
        return json({ error: "Operación no válida" }, 400);
      }
      return json({ ok: true, v: await marcarCambio(st, b.col) });
    }
    return json({ error: "Método no permitido" }, 405);
  } catch (e) {
    console.error(e);
    return json({ error: (e && e.message) || "Error en la base de datos" }, 500);
  }
};

export const config = { path: "/api/datos" };

