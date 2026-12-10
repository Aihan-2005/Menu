export async function prepareProductImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('تصویر JPEG، PNG یا WebP تا ۱۲ مگابایت انتخاب کنید.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('آماده‌سازی تصویر انجام نشد.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.84, 0.65, 0.45, 0.3]) {
      const image = canvas.toDataURL('image/jpeg', quality);
      if (image.length <= 409_623) return image;
    }
    throw new Error('تصویر پس از فشرده‌سازی هنوز بزرگ است. تصویر کوچک‌تری انتخاب کنید.');
  } finally {
    bitmap.close();
  }
}

export function normalizePrice(input: string) {
  return input
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[\s,٬]/g, '');
}
