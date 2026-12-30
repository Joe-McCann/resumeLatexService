import { exportDocument, type DocumentState } from "./model";

export async function previewResume(doc: DocumentState) {

  const body = JSON.stringify(exportDocument(doc));

  const tab = window.open("about:blank", "_blank");

  if (!tab) {
    throw new Error("Allow pop-ups to preview the PDF.");
  }

  tab.opener = null;
  tab.document.body.textContent = "Rendering resume…";

  try {
    const response = await fetch("/api/resumes/render", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body,
    });

    if (!response.ok) {
      throw new Error("Failed to render resume.");
    }

    const pdf = await response.blob();
    const url = URL.createObjectURL(pdf);

    tab.location.replace(url);

  } catch (error) {
    tab.close();
    throw error;
  }
}