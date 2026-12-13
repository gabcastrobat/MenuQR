import { useEffect, useState } from 'react'
import { supabase, pesos } from '../supabase.js'

export default function Carta() {
  const [estado, setEstado] = useState('cargando') // cargando | listo | vacio | error
  const [negocio, setNegocio] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [platos, setPlatos] = useState([])
  const [activa, setActiva] = useState(null)

  useEffect(() => {
    async function cargar() {
      // MVP: un negocio por app → toma el primero que se creó
      const { data: neg, error: e1 } = await supabase
        .from('menu_negocio')
        .select('*')
        .order('created_at')
        .limit(1)
        .maybeSingle()
      if (e1) return setEstado('error')
      if (!neg) return setEstado('vacio')

      const { data: cats, error: e2 } = await supabase
        .from('menu_categoria')
        .select('*')
        .eq('negocio_id', neg.id)
        .order('orden')
      if (e2) return setEstado('error')

      const ids = cats.map((c) => c.id)
      const { data: pls, error: e3 } = ids.length
        ? await supabase.from('menu_plato').select().in('categoria_id', ids).order('nombre')
        : { data: [], error: null }
      if (e3) return setEstado('error')

      document.title = `${neg.nombre} · Carta`
      setNegocio(neg)
      setCategorias(cats)
      setPlatos(pls)
      setEstado('listo')
    }
    cargar()
  }, [])

  if (estado === 'cargando') return <p className="centro">Cargando carta…</p>
  if (estado === 'error') return <p className="centro">No pudimos cargar la carta. Intenta de nuevo.</p>
  if (estado === 'vacio') return <p className="centro">Esta carta todavía no tiene contenido.</p>

  const conPlatos = categorias.filter((c) => platos.some((p) => p.categoria_id === c.id))
  const whatsapp = negocio.whatsapp?.replace(/\D/g, '')

  return (
    <div className="carta">
      <header className="carta-cabecera">
        {negocio.logo_url && <img className="logo" src={negocio.logo_url} alt="" />}
        <h1>{negocio.nombre}</h1>
      </header>

      <nav className="pestanas">
        {conPlatos.map((c) => (
          <a
            key={c.id}
            href={`#cat-${c.id}`}
            className={activa === c.id ? 'activa' : ''}
            onClick={() => setActiva(c.id)}
          >
            {c.nombre}
          </a>
        ))}
      </nav>

      <main className="contenedor">
        {conPlatos.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} className="categoria">
            <h2>{c.nombre}</h2>
            <ul className="platos">
              {platos
                .filter((p) => p.categoria_id === c.id)
                .map((p) => (
                  <li key={p.id} className={`plato ${p.disponible ? '' : 'agotado'}`}>
                    {p.foto_url ? (
                      <img src={p.foto_url} alt={p.nombre} loading="lazy" />
                    ) : (
                      <div className="sin-foto" aria-hidden="true" />
                    )}
                    <div className="plato-info">
                      <div className="plato-fila">
                        <h3>{p.nombre}</h3>
                        <span className="precio">{pesos(p.precio)}</span>
                      </div>
                      {p.descripcion && <p>{p.descripcion}</p>}
                      {!p.disponible && <span className="etiqueta">Agotado</span>}
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </main>

      {whatsapp && (
        <a className="whatsapp" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
          Pedir por WhatsApp
        </a>
      )}
    </div>
  )
}
