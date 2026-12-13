// The optional single-file build supplies the same bytes as embedded resources.
export function resource(path) {
  const data = window.AERFALL_ASSETS?.[path]
  if (!data) return path
  const binary = atob(data.base64),
    bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  const url = URL.createObjectURL(new Blob([bytes], { type: data.type }))
  delete window.AERFALL_ASSETS[path]
  return url
}
