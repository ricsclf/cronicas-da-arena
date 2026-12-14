import codexIndexRaw from "./codex-public-ids.json";

export interface CodexPublicEntryMeta {
  id: string;
  title: string;
  category: string;
  status: string;
  era: string | null;
  summary: string;
}

interface CodexPublicIndexFile {
  source: string;
  baseUrl: string;
  count: number;
  entries: CodexPublicEntryMeta[];
}

const indexData = codexIndexRaw as CodexPublicIndexFile;

export const CODEX_BASE_URL = indexData.baseUrl;
export const CODEX_PUBLIC_ENTRIES: readonly CodexPublicEntryMeta[] = indexData.entries;
export const CODEX_ENTRY_BY_ID: Readonly<Record<string, CodexPublicEntryMeta>> = Object.fromEntries(
  indexData.entries.map((e) => [e.id, e]),
);
export const CODEX_PUBLIC_ID_SET: ReadonlySet<string> = new Set(
  indexData.entries.map((e) => e.id),
);

export function isPublicCodexId(canonId: string): boolean {
  return CODEX_PUBLIC_ID_SET.has(canonId);
}

export function getCodexEntryMeta(canonId: string): CodexPublicEntryMeta | null {
  return CODEX_ENTRY_BY_ID[canonId] ?? null;
}

export function getCodexVerbeteUrl(canonId: string): string {
  const safeId = isPublicCodexId(canonId) ? canonId : "evt-imperio-asterion";
  return `${CODEX_BASE_URL}/verbete/${safeId}/`;
}
