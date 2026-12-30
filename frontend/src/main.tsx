import { useEffect, useRef, useState } from "react";
import { previewResume } from "./preview";
import { createRoot } from "react-dom/client";
import { Outline } from "./components/Outline";
import { Editor } from "./components/Editor";
import {
  exportDocument,
  readDocument,
  reorder,
  type DocumentState,
  type Kind,
} from "./model";
import example from "./example.json";
import "./styles.css";

function initialDocument() {
  const doc = readDocument(example);
  for (const section of doc.sections) {
    if (["awards", "hobbies"].includes(section.id)) section.included = false;
    if (section.id === "work_experience") {
      section.entries[0].open = true;
      section.entries[0].lists.bullets[1].included = false;
      section.entries[1].included = false;
    }
  }
  return doc;
}
function App() {
  const [doc, setDoc] = useState(initialDocument);
  const [active, select] = useState<Kind>("work_experience");
  const [filename, setFilename] = useState("Sample resume");
  const [error, setError] = useState("");
  const [rendering, setRendering] = useState(false);
  const [dirty, setDirty] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const current = doc.sections.findIndex((s) => s.id === active);
  const contact = doc.sections.find((s) => s.id === "contact")!;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function commit(edit: (next: DocumentState) => void, content = true) {
    const next = structuredClone(doc);
    edit(next);
    setDoc(next);
    if (content) {
      setDirty(true);
      setError("");
    }
  }
  async function load(input: File) {
    try {
      const next = readDocument(JSON.parse(await input.text()));
      if (
        dirty &&
        !confirm("Replace the current document and its unsaved changes?")
      )
        return;
      setDoc(next);
      select(next.sections[0].id);
      setFilename(input.name);
      setDirty(false);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read JSON.");
    }
  }
  async function preview() {
    setRendering(true);
    setError("");

    try {
      await previewResume(doc);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not preview PDF."
      );
    } finally {
      setRendering(false);
    }
  }
  function save(full: boolean) {
    try {
      const content = exportDocument(doc, full);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(content, null, 2)], {
          type: "application/json",
        }),
      );
      link.download = full ? "library.json" : "resume.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      if (full) setDirty(false);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export JSON.");
    }
  }
  return (
    <main>
      <header>
        <div>
          <h1>{contact.entries[0].fields.name || "Resume"}</h1>
          <small>
            {filename}
            {dirty ? " · Unsaved edits" : ""}
          </small>
        </div>
        <div className="actions">
          <input
            type="file"
            accept="application/json,.json"
            hidden
            ref={file}
            onChange={(e) => {
              const input = e.target.files?.[0];
              e.target.value = "";
              if (input) void load(input);
            }}
          />
          <button onClick={() => file.current?.click()}>Open JSON</button>
          <button
            title="Download all entries, including unchecked items"
            onClick={() => save(true)}
          >
            Save full JSON
          </button>
          <button
            title="Download selected content as resume.json"
            onClick={() => save(false)}
          >
            Export resume
          </button>
          <button
            className="primary"
            disabled={rendering}
            onClick={preview}
          >
            {rendering ? "Rendering…" : "Preview PDF"}
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="workspace">
        <Outline
          sections={doc.sections}
          active={active}
          select={select}
          toggle={(i) =>
            commit((d) => (d.sections[i].included = !d.sections[i].included))
          }
          move={(from, to) => commit((d) => reorder(d.sections, from, to))}
        />
        <Editor
          key={active}
          section={doc.sections[current]}
          update={(edit, content) =>
            commit((d) => edit(d.sections[current]), content)
          }
        />
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
