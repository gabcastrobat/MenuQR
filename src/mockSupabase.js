// Cliente Supabase falso, en memoria, para el modo demo (cuando no hay .env).
// Imita solo lo que usa la app: auth básica, select/insert/update/delete con
// eq/in/order/limit/maybeSingle, y storage (las fotos quedan como blob: URLs).
// Los cambios se pierden al recargar la página.

const DEMO_USER = { id: 'demo-user', email: 'demo@menuqr.test' }

export function crearMockSupabase(semilla) {
  const db = {
    menu_negocio: semilla.negocios.map((x) => ({ ...x })),
    menu_categoria: semilla.categorias.map((x) => ({ ...x })),
    menu_plato: semilla.platos.map((x) => ({ ...x })),
  }
  let sesion = { user: DEMO_USER }
  const oyentes = new Set()
  const avisar = (evento) => oyentes.forEach((fn) => fn(evento, sesion))
  const nuevoId = () => Math.random().toString(36).slice(2, 10)
  const fotos = new Map()

  function consulta(tabla) {
    let op = 'select'
    let datos = null
    const filtros = []
    let orden = null
    let limite = null
    let uno = false

    const q = {
      select() { return q },
      insert(d) { op = 'insert'; datos = d; return q },
      update(d) { op = 'update'; datos = d; return q },
      delete() { op = 'delete'; return q },
      eq(campo, valor) { filtros.push((r) => r[campo] === valor); return q },
      in(campo, valores) { filtros.push((r) => valores.includes(r[campo])); return q },
      order(campo, { ascending = true } = {}) { orden = { campo, ascending }; return q },
      limit(n) { limite = n; return q },
      maybeSingle() { uno = true; return q },
      then(ok, mal) { return Promise.resolve(ejecutar()).then(ok, mal) },
    }

    function ejecutar() {
      const filas = db[tabla]
      const pasa = (r) => filtros.every((f) => f(r))
      if (op === 'insert') {
        const lista = (Array.isArray(datos) ? datos : [datos]).map((d) => ({
          id: nuevoId(),
          created_at: new Date().toISOString(),
          ...(tabla === 'menu_plato' ? { disponible: true } : {}),
          ...d,
        }))
        filas.push(...lista)
        return { data: null, error: null }
      }
      if (op === 'update') {
        filas.filter(pasa).forEach((r) => Object.assign(r, datos))
        return { data: null, error: null }
      }
      if (op === 'delete') {
        const borrar = filas.filter(pasa).map((r) => r.id)
        db[tabla] = filas.filter((r) => !borrar.includes(r.id))
        // borrado en cascada como en Postgres
        if (tabla === 'menu_categoria')
          db.menu_plato = db.menu_plato.filter((p) => !borrar.includes(p.categoria_id))
        return { data: null, error: null }
      }
      let res = filas.filter(pasa).map((r) => ({ ...r }))
      if (orden) {
        const { campo, ascending } = orden
        res.sort((a, b) => (a[campo] > b[campo] ? 1 : a[campo] < b[campo] ? -1 : 0) * (ascending ? 1 : -1))
      }
      if (limite != null) res = res.slice(0, limite)
      return { data: uno ? res[0] ?? null : res, error: null }
    }
    return q
  }

  return {
    from: consulta,
    auth: {
      async getSession() { return { data: { session: sesion }, error: null } },
      onAuthStateChange(fn) {
        oyentes.add(fn)
        return { data: { subscription: { unsubscribe: () => oyentes.delete(fn) } } }
      },
      async signInWithPassword() { sesion = { user: DEMO_USER }; avisar('SIGNED_IN'); return { data: { session: sesion }, error: null } },
      async signUp() { return this.signInWithPassword() },
      async signOut() { sesion = null; avisar('SIGNED_OUT'); return { error: null } },
    },
    storage: {
      from() {
        return {
          async upload(ruta, archivo) { fotos.set(ruta, URL.createObjectURL(archivo)); return { error: null } },
          getPublicUrl(ruta) { return { data: { publicUrl: fotos.get(ruta) } } },
          async remove() { return { error: null } },
        }
      },
    },
  }
}
