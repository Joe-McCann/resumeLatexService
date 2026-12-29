import {
  definitions,
  item,
  newEntry,
  reorder,
  type Entry,
  type Section,
} from "../model";
import { Check, Move } from "./Controls";
type Update = (edit: (section: Section) => void, content?: boolean) => void;
const names: Record<string, string> = {
  gpa: "GPA",
  github: "GitHub",
  name: "Full name",
  technologies: "Technologies",
};
const label = (s: string) => names[s] ?? s.charAt(0).toUpperCase() + s.slice(1);
const nouns: Record<string, string> = {
  skills: "category",
  work_experience: "role",
  education: "degree",
  projects: "project",
  awards: "award",
};
function heading(row: Entry, section: Section) {
  const f = row.fields;
  if (section.id === "skills") return row.key || "New category";
  return (
    [f.employer || f.organization || f.program || f.degree, f.title]
      .filter(Boolean)
      .join(" — ") || "New " + (nouns[section.id] ?? "entry")
  );
}
function Fields({
  section,
  index,
  update,
}: {
  section: Section;
  index: number;
  update: Update;
}) {
  const row = section.entries[index];
  const change = (edit: (r: Entry) => void) =>
    update((s) => edit(s.entries[index]));
  const keys = [
    ...new Set([
      ...definitions[section.id].slice(1),
      ...Object.keys(row.fields),
      ...Object.keys(row.lists),
    ]),
  ];
  return (
    <div className="fields">
      {section.id === "skills" && (
        <label className="field">
          Category
          <input
            value={row.key}
            onChange={(e) => change((r) => (r.key = e.target.value))}
          />
        </label>
      )}
      {keys.map((key) => {
        if (["values", "bullets", "technologies"].includes(key)) {
          const list = row.lists[key] ?? [];
          const noun =
            key === "values"
              ? section.id === "skills"
                ? "skill"
                : "hobby"
              : key === "bullets"
                ? "bullet"
                : "technology";
          return (
            <div className="items" key={key}>
              <div className="bar">
                {key === "values" ? definitions[section.id][0] : label(key)}
                <button
                  onClick={() =>
                    change((r) => {
                      const v = item();
                      (r.lists[key] ??= []).push(v);
                      requestAnimationFrame(() =>
                        document.getElementById(v.id)?.focus(),
                      );
                    })
                  }
                >
                  + Add {noun}
                </button>
              </div>
              {list.map((v, i) => (
                <div className="item" key={v.id}>
                  <Check
                    label={noun + " " + (i + 1)}
                    value={v.included}
                    onChange={() =>
                      change((r) => (r.lists[key][i].included = !v.included))
                    }
                  />
                  <textarea
                    rows={1}
                    id={v.id}
                    ref={(el) => {
                      if (el) {
                        el.style.height = "auto";
                        el.style.height = el.scrollHeight + 3 + "px";
                      }
                    }}
                    aria-label={label(noun) + " " + (i + 1)}
                    value={v.text}
                    onChange={(e) =>
                      change((r) => (r.lists[key][i].text = e.target.value))
                    }
                  />
                  <Move
                    label={noun}
                    index={i}
                    count={list.length}
                    move={(to) => change((r) => reorder(r.lists[key], i, to))}
                  />
                  <button
                    title={"Delete " + noun}
                    className="remove"
                    onClick={() => {
                      if (
                        !v.text ||
                        confirm("Delete this " + noun + " from the library?")
                      )
                        change((r) => r.lists[key].splice(i, 1));
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          );
        }
        const optional = section.id === "contact" && key !== "name";
        return (
          <div className="field" key={key}>
            <span>
              {optional && (
                <Check
                  label={key}
                  value={!row.hidden?.includes(key)}
                  onChange={() =>
                    change((r) => {
                      const hidden = new Set(r.hidden);
                      if (hidden.has(key)) hidden.delete(key);
                      else hidden.add(key);
                      r.hidden = [...hidden];
                    })
                  }
                />
              )}
              <label htmlFor={row.id + key}>{label(key)}</label>
            </span>
            <input
              id={row.id + key}
              value={row.fields[key] ?? ""}
              onChange={(e) => change((r) => (r.fields[key] = e.target.value))}
            />
          </div>
        );
      })}
    </div>
  );
}
export function Editor({
  section,
  update,
}: {
  section: Section;
  update: Update;
}) {
  const simple = ["contact", "hobbies"].includes(section.id);
  const noun = nouns[section.id] ?? "entry";
  const rows = section.entries;
  function add() {
    const entry = newEntry(
      section.id === "skills" ? "" : section.id + "_" + crypto.randomUUID(),
    );
    if (section.id === "skills") entry.lists.values = [];
    update((s) => s.entries.push(entry));
    requestAnimationFrame(() =>
      document
        .getElementById(entry.id)
        ?.querySelector<HTMLInputElement>("input:not([type=checkbox])")
        ?.focus(),
    );
  }
  return (
    <section>
      <div className="bar">
        <span>
          {!section.included
            ? "Excluded from export"
            : simple
              ? "Included in export"
              : rows.filter((r) => r.included).length +
                " of " +
                rows.length +
                " included"}
        </span>
        {!simple && rows.length > 0 && (
          <button
            onClick={() =>
              update((s) => s.entries.forEach((e) => (e.open = false)), false)
            }
          >
            Collapse all
          </button>
        )}
      </div>
      <div className="sheet">
        <div className="section-title">
          <h2>{definitions[section.id][0]}</h2>
          {!simple && <button onClick={add}>+ Add {noun}</button>}
        </div>
        {rows.map((row, i) => {
          if (simple)
            return (
              <Fields
                key={row.id}
                section={section}
                index={i}
                update={update}
              />
            );
          const title = heading(row, section);
          return (
            <article key={row.id} id={row.id}>
              <div className="entry">
                <Check
                  label={title}
                  value={row.included}
                  onChange={() =>
                    update((s) => (s.entries[i].included = !row.included))
                  }
                />
                <button
                  className="expand"
                  aria-expanded={row.open}
                  onClick={() =>
                    update((s) => (s.entries[i].open = !row.open), false)
                  }
                >
                  <strong>{title}</strong>
                  <small>{row.fields.dates}</small>
                  <span aria-hidden="true">{row.open ? "−" : "+"}</span>
                </button>
              </div>
              {row.open && (
                <>
                  <Fields section={section} index={i} update={update} />
                  <footer>
                    <Move
                      label={noun}
                      index={i}
                      count={rows.length}
                      move={(to) => update((s) => reorder(s.entries, i, to))}
                    />
                    <button
                      className="remove"
                      onClick={() => {
                        if (confirm("Delete " + title + " from the library?"))
                          update((s) => s.entries.splice(i, 1));
                      }}
                    >
                      Delete {noun}
                    </button>
                  </footer>
                </>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
