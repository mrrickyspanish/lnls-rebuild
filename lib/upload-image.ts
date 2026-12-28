/**
 * Gets a picked image ready to upload, in the browser.
 *
 * The share-graphic renderer reads JPEG and PNG only, so a WebP or GIF cover
 * is redrawn as a JPEG before upload. Very large images are scaled down to
 * `maxWidth` on the way, which also keeps them under the upload limit and
 * keeps storage small (the site never shows a picture wider than 1920px).
 *
 * Covers only, as written: a picture inside a story may be a transparent PNG
 * or an animated GIF, and redrawing those as JPEG would break them. The
 * editor calls this for JPEG photos only.
 */
export async function toUploadableImage(file: File, maxWidth = 2400): Promise<File> {
  const drawable = file.type === 'image/jpeg' || file.type === 'image/png'
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file
  const scale = Math.min(1, maxWidth / bitmap.width)
  if (drawable && scale === 1) { bitmap.close(); return file }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  if (!blob) return file
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
}
