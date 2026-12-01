import { getStore } from "@netlify/blobs";

function resumes() {
  return getStore({ name: "adentra-resumes", consistency: "strong" });
}

export async function saveResume(key: string, file: File) {
  await resumes().set(key, await file.arrayBuffer(), {
    metadata: { contentType: "application/pdf" },
  });
}

export async function loadResume(key: string) {
  return resumes().get(key, { type: "arrayBuffer" });
}

export async function deleteResume(key: string) {
  await resumes().delete(key);
}
