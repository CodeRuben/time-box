export interface PinnedNoteTab {
  id: string;
  label: string;
  content: string;
  locked?: boolean;
}

export interface PinnedNotesData {
  tabs: [PinnedNoteTab, ...PinnedNoteTab[]];
  activeTabId: string;
  lastSaved?: string;
}

export const GENERAL_TAB_ID = "general";
export const MAX_PINNED_NOTE_TABS = 6;
export const MAX_PINNED_TAB_LABEL_LENGTH = 32;

export function getDefaultPinnedNotesData(): PinnedNotesData {
  return {
    tabs: [
      { id: GENERAL_TAB_ID, label: "General", content: "", locked: true },
      { id: "waiting-on", label: "Waiting On", content: "" },
      { id: "links", label: "Links", content: "" },
    ],
    activeTabId: GENERAL_TAB_ID,
  };
}

function normalizeTabLabel(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, MAX_PINNED_TAB_LABEL_LENGTH);
  return trimmed.length > 0 ? trimmed : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

export function hydratePinnedNotesData(raw: unknown): PinnedNotesData | null {
  if (!isRecord(raw) || !Array.isArray(raw.tabs)) {
    return null;
  }

  const seenIds = new Set<string>();
  let generalTab: PinnedNoteTab | null = null;
  const otherTabs: PinnedNoteTab[] = [];

  // Scan the full list for the locked General tab so it is never dropped even
  // if a payload contains more than MAX_PINNED_NOTE_TABS entries before it.
  for (const entry of raw.tabs) {
    if (!isRecord(entry) || typeof entry.id !== "string") continue;
    const id = entry.id.trim();
    if (!id || seenIds.has(id)) continue;

    seenIds.add(id);
    const content = typeof entry.content === "string" ? entry.content : "";

    if (id === GENERAL_TAB_ID) {
      generalTab = {
        id: GENERAL_TAB_ID,
        label: "General",
        content,
        locked: true,
      };
    } else if (otherTabs.length < MAX_PINNED_NOTE_TABS - 1) {
      otherTabs.push({
        id,
        label: normalizeTabLabel(entry.label, "Untitled"),
        content,
      });
    }
  }

  const tabs: [PinnedNoteTab, ...PinnedNoteTab[]] = [
    generalTab ?? {
      id: GENERAL_TAB_ID,
      label: "General",
      content: "",
      locked: true,
    },
    ...otherTabs,
  ];

  const requestedActive =
    typeof raw.activeTabId === "string" ? raw.activeTabId : GENERAL_TAB_ID;
  const activeTabId = tabs.some((t) => t.id === requestedActive)
    ? requestedActive
    : GENERAL_TAB_ID;

  return {
    tabs,
    activeTabId,
    ...(typeof raw.lastSaved === "string" ? { lastSaved: raw.lastSaved } : {}),
  };
}

export function selectPinnedTab(
  data: PinnedNotesData,
  tabId: string
): PinnedNotesData {
  if (data.activeTabId === tabId || !data.tabs.some((t) => t.id === tabId)) {
    return data;
  }
  return { ...data, activeTabId: tabId };
}

export function updatePinnedTabContent(
  data: PinnedNotesData,
  tabId: string,
  content: string
): PinnedNotesData {
  const [first, ...rest] = data.tabs;
  const update = (tab: PinnedNoteTab) =>
    tab.id === tabId ? { ...tab, content } : tab;

  return {
    ...data,
    tabs: [update(first), ...rest.map(update)],
  };
}

export function createPinnedTab(
  data: PinnedNotesData,
  rawLabel: string,
  id: string
): PinnedNotesData {
  const label = rawLabel.trim().slice(0, MAX_PINNED_TAB_LABEL_LENGTH);
  if (!label || data.tabs.length >= MAX_PINNED_NOTE_TABS) {
    return data;
  }

  const [first, ...rest] = data.tabs;
  return {
    ...data,
    tabs: [first, ...rest, { id, label, content: "" }],
    activeTabId: id,
  };
}

export function renamePinnedTab(
  data: PinnedNotesData,
  tabId: string,
  rawLabel: string
): PinnedNotesData {
  const label = rawLabel.trim().slice(0, MAX_PINNED_TAB_LABEL_LENGTH);
  if (!label) return data;

  const [first, ...rest] = data.tabs;
  const rename = (tab: PinnedNoteTab) =>
    tab.id === tabId && !tab.locked ? { ...tab, label } : tab;

  return {
    ...data,
    tabs: [rename(first), ...rest.map(rename)],
  };
}

export function closePinnedTab(
  data: PinnedNotesData,
  tabId: string
): PinnedNotesData {
  const target = data.tabs.find((t) => t.id === tabId);
  if (!target || target.locked) return data;

  const [first, ...rest] = data.tabs;
  const nextTabs: [PinnedNoteTab, ...PinnedNoteTab[]] = [
    first,
    ...rest.filter((t) => t.id !== tabId),
  ];
  const nextActiveId =
    data.activeTabId === tabId ? nextTabs[0].id : data.activeTabId;

  return {
    ...data,
    tabs: nextTabs,
    activeTabId: nextActiveId,
  };
}

export function countPinnedTabLines(content: string): number {
  return content
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0).length;
}

export function hasPinnedTabContent(
  tab: Pick<PinnedNoteTab, "content">
): boolean {
  return tab.content.trim().length > 0;
}

export function extractPromotableNoteLines(content: string): string[] {
  const seen = new Set<string>();
  const lines: string[] = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const cleaned = rawLine.replace(/^[•\-*]\s*/, "").trim();
    if (!cleaned || /^https?:\/\//i.test(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(cleaned);
  }

  return lines;
}
