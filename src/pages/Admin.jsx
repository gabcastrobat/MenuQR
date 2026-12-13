import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { supabase, pesos, subirFoto, borrarFoto } from '../supabase.js'

export default function Admin() {
  const [sesion, setSesion] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (sesion === undefined) return <p className="centro">Cargando…</p>
  if (!sesion) return <Login />
  return <Panel user={sesion.user} />
}

/* ---------------- Login ---------------- */
function Login() {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [modo, setModo] = useState('entrar')
  const [msg, setMsg] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setMsg('')
    setCargando(true)
    const fn = modo === 'entrar' ? 'signInWithPassword' : 'signUp'
    const { data, error } = await supabase.auth[fn]({ email: correo, password: clave })
    setCargando(false)
    if (error) return setMsg(error.message)
    if (modo === 'registro' && !data.session) setMsg('Revisa tu correo para confirmar la cuenta y luego entra.')
  }

  return (
    <main className="contenedor estrecho">
      <h1>Panel del negocio</h1>
      <form className="form" onSubmit={enviar}>
        <label>
          Correo
          <input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            required
            minLength={6}
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          />
        </label>
        <button className="btn" disabled={cargando}>
          {cargando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}
        </button>
        {msg && <p className="msg">{msg}</p>}
      </form>
      <button className="enlace" onClick={() => setModo(modo === 'entrar' ? 'registro' : 'entrar')}>
        {modo === 'entrar' ? '¿Primera vez? Crea tu cuenta' : 'Ya tengo cuenta'}
      </button>
    </main>
  )
}

/* ---------------- Panel ---------------- */
function Panel({ user }) {
  const [negocio, setNegocio] = useState(undefined)
  const [categorias, setCategorias] = useState([])
  const [platos, setPlatos] = useState([])
  const [editando, setEditando] = useState(null) // plato en edición, {} = nuevo
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data: neg, error: e1 } = await supabase
      .from('menu_negocio')
      .select('*')
      .eq('owner_id', user.id)
      .order('created_at')
      .limit(1)
      .maybeSingle()
    if (e1) return setError(e1.message)
    setNegocio(neg)
    if (!neg) return
    const { data: cats } = await supabase.from('menu_categoria').select('*').eq('negocio_id', neg.id).order('orden')
    setCategorias(cats || [])
    const ids = (cats || []).map((c) => c.id)
    const { data: pls } = ids.length
      ? await supabase.from('menu_plato').select('*').in('categoria_id', ids).order('nombre')
      : { data: [] }
    setPlatos(pls || [])
  }, [user.id])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function alternarDisponible(p) {
    setPlatos((ps) => ps.map((x) => (x.id === p.id ? { ...x, disponible: !x.disponible } : x)))
    const { error } = await supabase.from('menu_plato').update({ disponible: !p.disponible }).eq('id', p.id)
    if (error) {
      setError(error.message)
      cargar()
    }
  }

  async function borrarPlato(p) {
    if (!confirm(`¿Borrar "${p.nombre}"?`)) return
    const { error } = await supabase.from('menu_plato').delete().eq('id', p.id)
    if (error) return setError(error.message)
    await borrarFoto(p.foto_url).catch(() => {})
    cargar()
  }

  if (negocio === undefined) return <p className="centro">Cargando…</p>

  return (
    <div>
      <header className="barra">
        <strong>{negocio?.nombre || 'MenuQR'}</strong>
        <div>
          <Link to="/" className="enlace">Ver carta</Link>
          <button className="enlace" onClick={() => supabase.auth.signOut()}>Salir</button>
        </div>
      </header>

      <main className="contenedor">
        {error && (
          <p className="msg error" onClick={() => setError('')}>
            {error} (toca para cerrar)
          </p>
        )}

        {!negocio ? (
          <DatosNegocio user={user} onGuardado={cargar} />
        ) : (
          <>
            <section className="tarjeta">
              <div className="fila-titulo">
                <h2>Platos</h2>
                <button className="btn" onClick={() => setEditando({})} disabled={!categorias.length}>
                  + Nuevo plato
                </button>
              </div>
              {!categorias.length && <p className="suave">Primero crea una categoría (abajo).</p>}

              {editando && (
                <FormPlato
                  user={user}
                  plato={editando}
                  categorias={categorias}
                  onCerrar={() => setEditando(null)}
                  onGuardado={() => {
                    setEditando(null)
                    cargar()
                  }}
                />
              )}

              {categorias.map((c) => {
                const lista = platos.filter((p) => p.categoria_id === c.id)
                return (
                  <div key={c.id} className="grupo">
                    <h3>{c.nombre}</h3>
                    {!lista.length && <p className="suave">Sin platos.</p>}
                    <ul className="lista-admin">
                      {lista.map((p) => (
                        <li key={p.id} className={p.disponible ? '' : 'agotado'}>
                          {p.foto_url ? <img src={p.foto_url} alt="" /> : <div className="sin-foto" />}
                          <div className="crece">
                            <strong>{p.nombre}</strong>
                            <span className="suave">{pesos(p.precio)}</span>
                          </div>
                          <button
                            className={`btn chico ${p.disponible ? 'secundario' : 'peligro'}`}
                            onClick={() => alternarDisponible(p)}
                          >
                            {p.disponible ? 'Disponible' : 'Agotado'}
                          </button>
                          <button className="btn chico secundario" onClick={() => setEditando(p)}>Editar</button>
                          <button className="btn chico secundario" onClick={() => borrarPlato(p)} aria-label="Borrar">✕</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </section>

            <Categorias negocio={negocio} categorias={categorias} onCambio={cargar} setError={setError} />
            <GeneradorQR nombre={negocio.nombre} />
            <DatosNegocio user={user} negocio={negocio} onGuardado={cargar} />
          </>
        )}
      </main>
    </div>
  )
}

/* ---------------- Formulario de plato ---------------- */
function FormPlato({ user, plato, categorias, onCerrar, onGuardado }) {
  const [f, setF] = useState({
    nombre: plato.nombre || '',
    descripcion: plato.descripcion || '',
    precio: plato.precio ?? '',
    categoria_id: plato.categoria_id || categorias[0]?.id,
    disponible: plato.disponible ?? true,
  })
  const [archivo, setArchivo] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [msg, setMsg] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setMsg('')
    try {
      let foto_url = plato.foto_url || null
      if (archivo) {
        foto_url = await subirFoto(user.id, archivo)
        if (plato.foto_url) await borrarFoto(plato.foto_url).catch(() => {})
      }
      const datos = { ...f, precio: Number(f.precio) || 0, foto_url }
      const { error } = plato.id
        ? await supabase.from('menu_plato').update(datos).eq('id', plato.id)
        : await supabase.from('menu_plato').insert(datos)
      if (error) throw error
      onGuardado()
    } catch (err) {
      setMsg(err.message)
      setGuardando(false)
    }
  }

  return (
    <form className="form tarjeta-interna" onSubmit={guardar}>
      <h3>{plato.id ? 'Editar plato' : 'Nuevo plato'}</h3>
      <label>
        Nombre
        <input required value={f.nombre} onChange={set('nombre')} />
      </label>
      <label>
        Descripción
        <textarea rows={2} value={f.descripcion} onChange={set('descripcion')} />
      </label>
      <div className="dos">
        <label>
          Precio (COP)
          <input type="number" inputMode="numeric" min="0" step="100" required value={f.precio} onChange={set('precio')} />
        </label>
        <label>
          Categoría
          <select value={f.categoria_id} onChange={set('categoria_id')}>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Foto {plato.foto_url && !archivo && <span className="suave">(deja vacío para mantener la actual)</span>}
        <input type="file" accept="image/*" capture="environment" onChange={(e) => setArchivo(e.target.files[0] || null)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={f.disponible} onChange={set('disponible')} /> Disponible
      </label>
      <div className="acciones">
        <button className="btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="btn secundario" onClick={onCerrar}>Cancelar</button>
      </div>
      {msg && <p className="msg error">{msg}</p>}
    </form>
  )
}

/* ---------------- Categorías ---------------- */
function Categorias({ negocio, categorias, onCambio, setError }) {
  const [nombre, setNombre] = useState('')

  async function crear(e) {
    e.preventDefault()
    if (!nombre.trim()) return
    const orden = categorias.length ? Math.max(...categorias.map((c) => c.orden)) + 1 : 0
    const { error } = await supabase.from('menu_categoria').insert({ negocio_id: negocio.id, nombre: nombre.trim(), orden })
    if (error) return setError(error.message)
    setNombre('')
    onCambio()
  }

  async function renombrar(c) {
    const nuevo = prompt('Nuevo nombre', c.nombre)
    if (!nuevo?.trim()) return
    const { error } = await supabase.from('menu_categoria').update({ nombre: nuevo.trim() }).eq('id', c.id)
    if (error) return setError(error.message)
    onCambio()
  }

  async function mover(i, dir) {
    const otra = categorias[i + dir]
    if (!otra) return
    const c = categorias[i]
    const r = await Promise.all([
      supabase.from('menu_categoria').update({ orden: otra.orden }).eq('id', c.id),
      supabase.from('menu_categoria').update({ orden: c.orden === otra.orden ? c.orden + dir : c.orden }).eq('id', otra.id),
    ])
    const err = r.find((x) => x.error)
    if (err) setError(err.error.message)
    onCambio()
  }

  async function borrar(c) {
    if (!confirm(`¿Borrar la categoría "${c.nombre}" y TODOS sus platos?`)) return
    const { error } = await supabase.from('menu_categoria').delete().eq('id', c.id)
    if (error) return setError(error.message)
    onCambio()
  }

  return (
    <section className="tarjeta">
      <h2>Categorías</h2>
      <ul className="lista-admin">
        {categorias.map((c, i) => (
          <li key={c.id}>
            <span className="crece">{c.nombre}</span>
            <button className="btn chico secundario" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
            <button className="btn chico secundario" onClick={() => mover(i, 1)} disabled={i === categorias.length - 1} aria-label="Bajar">↓</button>
            <button className="btn chico secundario" onClick={() => renombrar(c)}>Renombrar</button>
            <button className="btn chico secundario" onClick={() => borrar(c)} aria-label="Borrar">✕</button>
          </li>
        ))}
      </ul>
      <form className="en-linea" onSubmit={crear}>
        <input placeholder="Ej: Bebidas, Platos, Postres" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button className="btn">Agregar</button>
      </form>
    </section>
  )
}

/* ---------------- QR ---------------- */
function GeneradorQR({ nombre }) {
  const urlCarta = `${window.location.origin}/`
  const [img, setImg] = useState('')

  useEffect(() => {
    QRCode.toDataURL(urlCarta, { width: 800, margin: 2, errorCorrectionLevel: 'M' }).then(setImg)
  }, [urlCarta])

  function imprimir() {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(`<!DOCTYPE html><html><head><title>QR ${nombre}</title>
      <style>body{font-family:system-ui,sans-serif;text-align:center;padding:40px}
      img{width:9cm;height:9cm}h1{margin:0 0 8px}p{margin:4px 0;color:#444}</style></head>
      <body><h1></h1><p>Escanea para ver la carta</p><img src="${img}" alt="QR"/><p class="u"></p></body></html>`)
    w.document.querySelector('h1').textContent = nombre
    w.document.querySelector('.u').textContent = urlCarta
    w.document.close()
    setTimeout(() => w.print(), 400)
  }

  return (
    <section className="tarjeta qr">
      <h2>Código QR de la carta</h2>
      {img && <img src={img} alt="Código QR de la carta" />}
      <p className="suave">{urlCarta}</p>
      <div className="acciones">
        <a className="btn" href={img} download="carta-qr.png">Descargar PNG</a>
        <button className="btn secundario" onClick={imprimir}>Imprimir</button>
      </div>
      {urlCarta.includes('localhost') && (
        <p className="msg">Ojo: estás en localhost. Genera el QR desde la URL publicada para que funcione en el celular.</p>
      )}
    </section>
  )
}

/* ---------------- Datos del negocio ---------------- */
function DatosNegocio({ user, negocio, onGuardado }) {
  const [f, setF] = useState({ nombre: negocio?.nombre || '', whatsapp: negocio?.whatsapp || '' })
  const [logo, setLogo] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [msg, setMsg] = useState('')

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setMsg('')
    try {
      let logo_url = negocio?.logo_url || null
      if (logo) {
        logo_url = await subirFoto(user.id, logo)
        if (negocio?.logo_url) await borrarFoto(negocio.logo_url).catch(() => {})
      }
      const datos = { nombre: f.nombre.trim(), whatsapp: f.whatsapp.trim() || null, logo_url }
      const { error } = negocio
        ? await supabase.from('menu_negocio').update(datos).eq('id', negocio.id)
        : await supabase.from('menu_negocio').insert({ ...datos, owner_id: user.id })
      if (error) throw error
      setMsg('Guardado.')
      setLogo(null)
      onGuardado()
    } catch (err) {
      setMsg(err.message)
    }
    setGuardando(false)
  }

  return (
    <section className="tarjeta">
      <h2>{negocio ? 'Datos del negocio' : 'Crea tu negocio'}</h2>
      <form className="form" onSubmit={guardar}>
        <label>
          Nombre
          <input required value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
        </label>
        <label>
          WhatsApp (con indicativo, ej: 573001234567)
          <input inputMode="tel" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
        </label>
        <label>
          Logo
          <input type="file" accept="image/*" onChange={(e) => setLogo(e.target.files[0] || null)} />
        </label>
        <button className="btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        {msg && <p className="msg">{msg}</p>}
      </form>
    </section>
  )
}
