import {
  parseFocusListItems,
  type FocusListItem,
} from "@/lib/focus-list";

export interface PlannerData {
  brainDump: string;
  focusList: FocusListItem[];
  lastSaved?: string;
}

export function getDefaultData(): PlannerData {
  return {
    brainDump: "",
    focusList: [],
  };
}

export function hydratePlannerData(raw: unknown): PlannerData | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const parsed = raw as Partial<PlannerData>;
  const defaultData = getDefaultData();

  return {
    ...defaultData,
    brainDump:
      typeof parsed.brainDump === "string"
        ? parsed.brainDump
        : defaultData.brainDump,
    focusList: parseFocusListItems(parsed.focusList),
    lastSaved: typeof parsed.lastSaved === "string" ? parsed.lastSaved : undefined,
  };
}
