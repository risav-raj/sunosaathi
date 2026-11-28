export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5MB input file limit
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

export interface UploadProgress {
  progress: number;
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only JPEG, PNG, WebP, and HEIC images are allowed.' };
  }
  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size must be less than ${MAX_PHOTO_SIZE_BYTES / (1024 * 1024)}MB.`,
    };
  }
  return { valid: true };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image client-side so it fits cleanly in Cloudflare D1 storage
 * (<= 1.4MB base64 data URL) without requiring paid R2 billing.
 */
export async function prepareComplaintPhoto(
  file: File,
  onProgress?: (p: UploadProgress) => void
): Promise<{ url: string }> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  onProgress?.({ progress: 25 });
  const rawDataUrl = await readAsDataUrl(file);
  onProgress?.({ progress: 60 });

  if (rawDataUrl.length <= 1_400_000) {
    onProgress?.({ progress: 100 });
    return { url: rawDataUrl };
  }

  // Resize via canvas if larger than ~1MB
  const compressed = await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image compression unavailable in this browser.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => reject(new Error('Could not decode selected image.'));
    img.src = rawDataUrl;
  });

  if (compressed.length > 1_900_000) {
    throw new Error('Image is still too large after compression. Please pick a smaller image.');
  }

  onProgress?.({ progress: 100 });
  return { url: compressed };
}
