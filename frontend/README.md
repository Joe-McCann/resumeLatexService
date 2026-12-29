# Resume editor

Use Node.js 24 and npm. From the extracted project directory run:

    npm ci
    npm run dev

Open the URL printed by Vite. The editor starts with illustrative data. Open JSON replaces it with a resume in the shape of src/example.json. Replace the example before using the exported content for an application.

## Workflow

Select a section by its label. Checkboxes control inclusion separately. Drag a section by its handle or use its arrows. Expand a role to edit its fields, select bullets, or move it. New entries get generated keys. Skill categories use the category name as the key and must be unique.

Save full JSON downloads library.json with all content and an _resumeEditor property for selections and ordering. Reopen this file to continue editing. Keep that metadata paired with its content because list selections use positions within the saved snapshot. Remove _resumeEditor before manually restructuring a library.

Export resume downloads resume.json for your Python CLI. It omits editor metadata, unchecked items and empty sections. Text stays plain. Escape LaTeX special characters in the Python/Jinja rendering step. The browser does not compile PDFs or upload data. Changes live in memory until downloaded.

## Development

- src/main.tsx coordinates state, file import and downloads.
- src/components/Outline.tsx handles navigation and section ordering.
- src/components/Editor.tsx renders entries and fields using the section definitions.
- src/components/Controls.tsx contains shared checkbox and ordering controls.
- src/model.ts translates between the JSON contract and editable state.
- src/styles.css contains the color palette and layout.

Run npm test to check the JSON contract. Run npm run build to type-check and build the static site in dist. Run npm run preview to serve that build locally.
