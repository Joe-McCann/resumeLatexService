import test from "node:test";
import assert from "node:assert/strict";
import { readDocument, exportDocument, reorder } from "../src/model.ts";
import example from "../src/example.json" with { type: "json" };

test("export matches the input Jinja context when everything is selected", () => {
  assert.deepEqual(exportDocument(readDocument(example)), example);
});
test("full JSON restores edits, hidden content, and ordering", () => {
  const doc = readDocument(example);
  const work = doc.sections[2];
  const bullets = work.entries[0].lists.bullets;
  bullets[1].text = "Edited";
  bullets[1].included = false;
  reorder(bullets, 1, 0);
  work.entries[1].included = false;
  doc.sections[0].entries[0].hidden = ["email"];
  doc.sections[1].included = false;
  reorder(doc.sections, 2, 0);
  const full = exportDocument(doc, true);
  const resume = exportDocument(doc);
  assert.equal(full.work_experience.java.bullets[0], "Edited");
  assert.equal(resume.work_experience.java.bullets.length, 2);
  assert.equal(resume.sections[0], "work_experience");
  assert.equal(resume.contact.email, undefined);
  assert.equal(resume.work_experience.product, undefined);
  assert.equal(resume.education, undefined);
  assert.equal(resume._resumeEditor, undefined);
  assert.deepEqual(exportDocument(readDocument(full)), resume);
});
test("reject malformed imports", () => {
  assert.throws(() =>
    readDocument({ sections: ["skills"], skills: { Languages: "Java" } }),
  );
  assert.throws(() => readDocument({ sections: ["projects", "projects"] }));
});
