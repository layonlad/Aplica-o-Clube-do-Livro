export async function saveOrShareFile(blob: Blob, filename: string, mime = blob.type) {
  const file = blob.type === mime ? blob : blob.slice(0, blob.size, mime)
  if (import.meta.env.VITE_APP_NATIVE !== '1') {
    const url = URL.createObjectURL(file)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    return
  }
  const { Filesystem, Directory } = await import('@capacitor/filesystem')
  const { Share } = await import('@capacitor/share')
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
  const path = crypto.randomUUID() + '-' + filename.replace(/[^\\/]+[\\/]/g, '').replace(/[\\/]/g, '_')
  const options = { path, directory: Directory.Cache }
  try {
    const { uri } = await Filesystem.writeFile({ ...options, data })
    await Share.share({ title: filename, files: [uri] })
  } finally {
    await Filesystem.deleteFile(options).catch(() => {})
  }
}
