export async function uploadWithPresignedUrl(file: File, presignedUrl: string, contentType: string): Promise<void> {
  try {
    const response = await fetch(presignedUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    });
    if (!response.ok) {
      console.error("Failed to upload blob");
    }
  } catch (err) {
    console.error("Failed to upload blob", err);
  }
}
