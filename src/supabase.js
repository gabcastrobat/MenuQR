import { createClient } from '@supabase/supabase-js'
import { crearMockSupabase } from './mockSupabase.js'
import { demo } from './demo.js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)

// Sin .env → modo demo con datos de ejemplo en memoria
export const supabase = configurado ? createClient(url, key) : crearMockSupabase(demo)

export const BUCKET = 'menu-fotos'

const formato = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})
export const pesos = (n) => formato.format(Number(n) || 0)

// Sube un archivo a Storage dentro de la carpeta del usuario y devuelve la URL pública
export async function subirFoto(userId, archivo) {
  const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase()
  const ruta = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(ruta, archivo, { cacheControl: '3600', contentType: archivo.type })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl
}

// Borra una foto a partir de su URL pública (si es de nuestro bucket)
export async function borrarFoto(publicUrl) {
  if (!publicUrl) return
  const marca = `/object/public/${BUCKET}/`
  const i = publicUrl.indexOf(marca)
  if (i === -1) return
  await supabase.storage.from(BUCKET).remove([publicUrl.slice(i + marca.length)])
}
