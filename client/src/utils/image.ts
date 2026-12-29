export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 960,
  quality = 0.78
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_IMAGE');
  }

  const bitmapUrl = await readAsDataUrl(file);
  const img = await loadImage(bitmapUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('INVALID_IMAGE');

  // Fill soft alabaster backing for transparent PNGs converted to JPEG
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let currentQuality = quality;
  let dataUrl = canvas.toDataURL('image/jpeg', currentQuality);

  // Step down quality slightly if image is still large
  while (dataUrl.length > 520_000 && currentQuality > 0.42) {
    currentQuality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
  }

  if (dataUrl.length > 600_000) {
    const scale = 0.75;
    const small = document.createElement('canvas');
    small.width = Math.round(width * scale);
    small.height = Math.round(height * scale);
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.fillStyle = '#FAF7F2';
      sctx.fillRect(0, 0, small.width, small.height);
      sctx.drawImage(canvas, 0, 0, small.width, small.height);
      dataUrl = small.toDataURL('image/jpeg', 0.65);
    }
  }

  const base64Length = dataUrl.split(',')[1]?.length ?? 0;
  const sizeKb = Math.max(1, Math.round((base64Length * 0.75) / 1024));
  return { dataUrl, sizeKb };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('INVALID_IMAGE'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('INVALID_IMAGE'));
    img.src = src;
  });
}
