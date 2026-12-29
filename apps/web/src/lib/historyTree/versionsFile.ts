/**
 * [mis-mejoras] Las versiones con nombre, guardadas dentro del diseño como uno de sus archivos adjuntos (.txt), para
 * que viajen con el .lyl a otro ordenador. Van comprimidas: un adjunto de texto admite 2 MB. Las ramas automáticas se
 * quedan en el navegador.
 */
import {
  findAttachmentByName, projectAttachmentFromBytes, withAttachmentAdded, withAttachmentRemoved, withAttachmentReplaced,
} from "@/lib/projectAttachments";
import { packMeshes, unpackMeshes } from "@/lib/historyTree/meshPacking";
import type { DesignVersion } from "@/lib/historyTree/historyVersions";
import type { ProjectAttachment } from "@/types/layerling";

export const VERSIONS_FILE_NAME = "layerling-versiones.txt";
const NOTE = "Versiones guardadas de este diseño. No borres ni edites este archivo: se usa en el árbol de versiones.";
const MARK = "layerling-versions:1:";

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const piped = new Blob([bytes as BlobPart]).stream().pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(piped as unknown as BodyInit).arrayBuffer());
}

export async function packVersions(versions: readonly DesignVersion[]): Promise<string> {
  const plain = versions.map((version) => ({ ...version, filed: undefined }));
  const packed = await through(new TextEncoder().encode(packMeshes(plain)), new CompressionStream("gzip"));
  let binary = "";
  for (let at = 0; at < packed.length; at += 0x8000) binary += String.fromCharCode(...packed.subarray(at, at + 0x8000));
  return `${NOTE}\n${MARK}${btoa(binary)}\n`;
}

/** The versions in the file, or null when it is not one of ours or is damaged. */
export async function unpackVersions(text: string): Promise<DesignVersion[] | null> {
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(MARK));
  if (!line) return null;
  try {
    const packed = Uint8Array.from(atob(line.slice(MARK.length).trim()), (char) => char.charCodeAt(0));
    const parsed: unknown = unpackMeshes(new TextDecoder().decode(await through(packed, new DecompressionStream("gzip"))));
    if (!Array.isArray(parsed)) return null;
    return (parsed as DesignVersion[])
      .filter((entry) => entry && typeof entry.id === "string" && typeof entry.name === "string" && Array.isArray(entry.shapes))
      .map((entry) => ({ ...entry, kind: "version" as const, filed: true }));
  } catch {
    return null;
  }
}

/**
 * The design's versions with what only this browser has: its branches, and versions or new names that have not got into
 * the file. One that was in the file and is no longer there was deleted elsewhere.
 */
export function mergeFiledVersions(filed: readonly DesignVersion[], local: readonly DesignVersion[]): DesignVersion[] {
  const own = new Map(local.filter((entry) => entry.kind === "branch" || !entry.filed).map((entry) => [entry.id, entry]));
  const merged = filed.map((entry) => {
    const mine = own.get(entry.id);
    own.delete(entry.id);
    return mine && mine.name !== entry.name ? mine : entry;
  });
  return [...merged, ...own.values()].sort((a, b) => a.at - b.at);
}

export function versionsFileText(attachments: readonly ProjectAttachment[]): string | null {
  const file = findAttachmentByName(attachments, VERSIONS_FILE_NAME);
  return file ? new TextDecoder().decode(file.bytes) : null;
}

/** The design's files with the versions' one put in, replaced or (null) taken out. Throws when it does not fit. */
export async function withVersionsFile(attachments: readonly ProjectAttachment[], text: string | null): Promise<ProjectAttachment[]> {
  const old = findAttachmentByName(attachments, VERSIONS_FILE_NAME);
  if (text === null) return old ? withAttachmentRemoved(attachments, old.id) : [...attachments];
  const file = await projectAttachmentFromBytes(VERSIONS_FILE_NAME, new TextEncoder().encode(text), old?.id);
  return old ? withAttachmentReplaced(attachments, old.id, file) : withAttachmentAdded(attachments, file);
}
