// The file format is the Jinja context. Editor-only state stays on the rows.
export const definitions = {
  contact: ["Contact", "name", "email", "phone", "website", "github"],
  education: ["Education", "institution", "degree", "major", "dates", "gpa"],
  work_experience: ["Work experience", "employer", "title", "dates", "bullets"],
  skills: ["Skills"],
  projects: ["Projects", "title", "dates", "technologies", "bullets"],
  research: [
    "Research",
    "program",
    "title",
    "dates",
    "advisor",
    "institution",
    "bullets",
  ],
  awards: [
    "Awards and achievements",
    "title",
    "institution",
    "department",
    "dates",
  ],
  volunteering: ["Volunteering", "organization", "title", "dates", "bullets"],
  hobbies: ["Hobbies and fun facts"],
};
export type Kind = keyof typeof definitions;
type Selectable = { id: string; included: boolean };
export type Item = Selectable & { text: string };
export type Entry = Selectable & {
  key: string;
  hidden?: string[];
  fields: Record<string, string | number | null>;
  lists: Record<string, Item[]>;
  open: boolean;
};
export type Section = Selectable & { id: Kind; entries: Entry[] };
export type DocumentState = {
  sections: Section[];
  extras: Record<string, unknown>;
};
export const item = (text = ""): Item => ({
  ...itemIdentity(),
  text,
});
export function newEntry(key: string): Entry {
  return { ...itemIdentity(), key, open: true, fields: {}, lists: {} };
}
function itemIdentity() {
  return { id: crypto.randomUUID(), included: true };
}
export function reorder<T>(items: T[], from: number, to: number) {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return;
  const removed = items.splice(from, 1);
  const element = removed[0];

  items.splice(to, 0, element);
}
function object(value: unknown, where: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Expected an object at " + where);
  return value as Record<string, unknown>;
}
function strings(value: unknown, where: string): string[] {
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string"))
    throw Error("Expected a list of strings at " + where);
  return value;
}
const kinds = Object.keys(definitions) as Kind[];
export function readDocument(value: unknown): DocumentState {
  const input = object(value, "root");
  const order = strings(input.sections, "sections");
  if (new Set(order).size !== order.length)
    throw Error("The sections array contains duplicates.");
  for (const name of order)
    if (!Object.hasOwn(definitions, name))
      throw Error("Unknown section: " + name);
  const extras = { ...input };
  delete extras.sections;
  const sections = [...order, ...kinds.filter((k) => !order.includes(k))].map(
    (name) => {
      const id = name as Kind;
      const included = order.includes(id);
      const raw = input[id];
      delete extras[id];
      const entries: Entry[] = [];
      if (id === "hobbies") {
        const entry = newEntry("hobbies");
        entry.lists.values = strings(raw ?? [], id).map(item);
        entries.push(entry);
      } else {
        const records =
          id === "contact" ? { contact: raw ?? {} } : object(raw ?? {}, id);
        for (const [key, record] of Object.entries(records)) {
          const entry = newEntry(key);
          entry.open = id === "contact";
          if (id === "skills")
            entry.lists.values = strings(record, key).map(item);
          else
            for (const [field, v] of Object.entries(
              object(record, id + "." + key),
            )) {
              if (["__proto__", "constructor", "prototype"].includes(field))
                throw Error("Unsupported field: " + field);
              if (field === "bullets" || field === "technologies")
                entry.lists[field] = strings(v ?? [], field).map(item);
              else if (
                typeof v === "string" ||
                typeof v === "number" ||
                v === null
              )
                entry.fields[field] = v;
              else
                throw Error("Expected text at " + id + "." + key + "." + field);
            }
          entries.push(entry);
        }
      }
      return { id, included, entries };
    },
  );
  // Positions are scoped to this particular snapshot and saved alongside its content.
  const state = extras._resumeEditor;
  if (state !== undefined) {
    const saved = object(state, "_resumeEditor");
    const unchecked = new Set(strings(saved.unchecked, "unchecked"));
    const positions = strings(saved.order, "order");
    if (
      positions.length !== sections.length ||
      new Set(positions).size !== sections.length ||
      positions.some((k) => !kinds.includes(k as Kind))
    )
      throw Error("Invalid editor section order.");
    sections.sort((a, b) => positions.indexOf(a.id) - positions.indexOf(b.id));
    for (const section of sections) {
      for (const row of section.entries) {
        const key = [section.id, row.key];
        row.included = !unchecked.has(JSON.stringify(key));
        row.hidden = Object.keys(row.fields).filter((field) =>
          unchecked.has(JSON.stringify([...key, field])),
        );
        for (const [list, values] of Object.entries(row.lists)) {
          values.forEach(
            (value, i) =>
              (value.included = !unchecked.has(
                JSON.stringify([...key, list, i]),
              )),
          );
        }
      }
    }
    delete extras._resumeEditor;
  }
  return { sections, extras };
}
export function exportDocument(doc: DocumentState, full = false) {
  const order: string[] = [];
  const result: Record<string, unknown> = { ...doc.extras, sections: order };
  for (const section of doc.sections) {
    const { id, entries } = section;
    if (!full && !section.included) continue;
    const rows: [string, unknown][] = [];
    for (const entry of entries) {
      if (!full && !entry.included) continue;
      const lists = Object.fromEntries(
        Object.entries(entry.lists).map(([key, values]) => [
          key,
          values
            .filter((v) => full || (v.included && v.text.trim()))
            .map((v) => v.text),
        ]),
      );
      if (id === "skills" || id === "hobbies") {
        if (full || lists.values.length) rows.push([entry.key, lists.values]);
      } else {
        const fields = Object.fromEntries(
          Object.entries(entry.fields).filter(
            ([key, v]) =>
              full ||
              (!entry.hidden?.includes(key) && v != null && String(v).trim()),
          ),
        );
        if (!full) {
          const required: Partial<Record<Kind, string[]>> = {
            contact: ["name"],
            education: ["institution", "degree", "dates"],
            work_experience: ["employer", "title", "dates"],
            projects: ["title"],
            research: ["program"],
            awards: ["title", "dates"],
            volunteering: ["organization"],
          };
          for (const key of required[id] ?? [])
            if (!(key in fields))
              throw Error(
                definitions[id][0] + " · " + entry.key + " needs " + key + ".",
              );
        }
        if (id === "work_experience") lists.bullets ??= [];
        rows.push([entry.key, { ...fields, ...lists }]);
      }
    }
    if (!rows.length && !full) continue;
    if (
      id === "skills" &&
      (rows.some(([key]) => !key.trim()) ||
        new Set(rows.map(([key]) => key)).size !== rows.length)
    )
      throw Error("Give every skill category a unique name.");
    if (section.included) order.push(id);
    result[id] =
      id === "contact" || id === "hobbies"
        ? rows[0][1]
        : Object.fromEntries(rows);
  }
  if (!full && !order.length)
    throw Error("Include at least one populated section.");
  if (full) {
    const unchecked: string[] = [];
    for (const section of doc.sections) {
      for (const row of section.entries) {
        const key = [section.id, row.key];
        if (!row.included) unchecked.push(JSON.stringify(key));
        for (const field of row.hidden ?? [])
          unchecked.push(JSON.stringify([...key, field]));
        for (const [list, values] of Object.entries(row.lists)) {
          values.forEach((value, i) => {
            if (!value.included)
              unchecked.push(JSON.stringify([...key, list, i]));
          });
        }
      }
    }
    result._resumeEditor = { order: doc.sections.map((s) => s.id), unchecked };
  }
  return result;
}
