/**
 * [mis-mejoras] Compacta sin pérdida las mallas de las versiones: una malla son triángulos sueltos, con cada vértice
 * repetido unas seis veces, y la misma malla sale en varias versiones. Aquí cada vértice y cada malla van una vez.
 */
type Packed = { n: number; f32: boolean; v: string; i: string };
const SMALLEST = 90;

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(binary);
}
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

/** All first bytes, then all second bytes...: like bytes side by side, which gzip packs far better. */
function planes(bytes: Uint8Array, size: number, back = false) {
  const out = new Uint8Array(bytes.length);
  const count = bytes.length / size;
  for (let item = 0; item < count; item += 1) {
    for (let byte = 0; byte < size; byte += 1) {
      const flat = item * size + byte;
      const plane = byte * count + item;
      if (back) out[flat] = bytes[plane];
      else out[plane] = bytes[flat];
    }
  }
  return out;
}

function packNumbers(values: readonly number[]): Packed {
  const seen = new Map<string, number>();
  const unique: number[] = [];
  const refs = new Uint32Array(values.length / 3);
  for (let at = 0; at < refs.length; at += 1) {
    const [x, y, z] = [values[at * 3], values[at * 3 + 1], values[at * 3 + 2]];
    const key = `${x},${y},${z}`;
    const known = seen.get(key);
    // 0: a vertex not seen before; otherwise how many new ones ago it came.
    refs[at] = known === undefined ? 0 : seen.size - known;
    if (known === undefined) {
      seen.set(key, seen.size);
      unique.push(x, y, z);
    }
  }
  const f32 = unique.every((value) => Math.fround(value) === value);
  const table = f32 ? new Float32Array(unique) : new Float64Array(unique);
  return { n: values.length, f32, v: toBase64(planes(new Uint8Array(table.buffer), f32 ? 4 : 8)), i: toBase64(planes(new Uint8Array(refs.buffer), 4)) };
}

function unpackNumbers(packed: Packed): number[] {
  const bytes = planes(fromBase64(packed.v), packed.f32 ? 4 : 8, true);
  const table = packed.f32 ? new Float32Array(bytes.buffer) : new Float64Array(bytes.buffer);
  const refs = new Uint32Array(planes(fromBase64(packed.i), 4, true).buffer);
  const out = new Array<number>(refs.length * 3);
  let count = 0;
  refs.forEach((ref, at) => {
    const vertex = ref === 0 ? count++ : count - ref;
    for (let axis = 0; axis < 3; axis += 1) out[at * 3 + axis] = table[vertex * 3 + axis];
  });
  if (out.length !== packed.n || count * 3 !== table.length) throw new Error("damaged mesh");
  return out;
}

const packable = (value: unknown): value is number[] =>
  Array.isArray(value) && value.length >= SMALLEST && value.length % 3 === 0
  && value.every((entry) => typeof entry === "number" && Number.isFinite(entry) && !Object.is(entry, -0));

export function packMeshes(value: unknown): string {
  const meshes: Packed[] = [];
  const places = new Map<string, { values: number[]; at: number }[]>();
  const data = JSON.stringify(value, (_key, entry: unknown) => {
    if (!packable(entry)) return entry;
    const key = `${entry.length}:${entry[0]}:${entry[entry.length >> 1]}:${entry[entry.length - 1]}`;
    const alike = places.get(key) ?? [];
    const same = alike.find((place) => place.values === entry || place.values.every((number, at) => number === entry[at]));
    if (same) return { $mesh: same.at };
    places.set(key, [...alike, { values: entry, at: meshes.length }]);
    meshes.push(packNumbers(entry));
    return { $mesh: meshes.length - 1 };
  });
  return JSON.stringify({ meshes, data });
}

export function unpackMeshes(text: string): unknown {
  const { meshes, data } = JSON.parse(text) as { meshes: Packed[]; data: string };
  return JSON.parse(data, (_key, entry: unknown) => {
    const at = entry && typeof entry === "object" ? (entry as { $mesh?: unknown }).$mesh : undefined;
    // Each place gets its own copy, as the design has them.
    return typeof at === "number" ? unpackNumbers(meshes[at]) : entry;
  });
}
