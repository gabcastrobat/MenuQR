// Datos de ejemplo que se muestran solo cuando falta configurar Supabase (.env)
const foto = (id) => `https://images.unsplash.com/${id}?w=300&h=300&fit=crop&auto=format`

export const demo = {
  negocios: [
    { id: 'n1', nombre: 'Café de la Plaza', logo_url: null, whatsapp: '573001234567', owner_id: 'demo-user', created_at: '2026-01-01T00:00:00Z' },
  ],
  categorias: [
    { id: 'c1', negocio_id: 'n1', nombre: 'Bebidas', orden: 0 },
    { id: 'c2', negocio_id: 'n1', nombre: 'Platos', orden: 1 },
    { id: 'c3', negocio_id: 'n1', nombre: 'Postres', orden: 2 },
  ],
  platos: [
    { id: 'p1', categoria_id: 'c1', nombre: 'Café americano', descripcion: 'Café de origen nariñense, filtrado.', precio: 4000, foto_url: foto('photo-1509042239860-f550ce710b93'), disponible: true },
    { id: 'p2', categoria_id: 'c1', nombre: 'Capuchino', descripcion: 'Espresso doble con leche espumada.', precio: 6500, foto_url: foto('photo-1572442388796-11668a67e53d'), disponible: true },
    { id: 'p3', categoria_id: 'c1', nombre: 'Jugo de lulo', descripcion: 'En agua o en leche.', precio: 5500, foto_url: null, disponible: false },
    { id: 'p4', categoria_id: 'c2', nombre: 'Sándwich de pollo', descripcion: 'Pan artesanal, pollo desmechado, queso y vegetales.', precio: 14000, foto_url: foto('photo-1528735602780-2552fd46c7af'), disponible: true },
    { id: 'p5', categoria_id: 'c2', nombre: 'Empanadas de pipián', descripcion: 'Porción de 4 con ají de maní.', precio: 9000, foto_url: null, disponible: true },
    { id: 'p6', categoria_id: 'c3', nombre: 'Torta de chocolate', descripcion: 'Porción con helado de vainilla.', precio: 8500, foto_url: foto('photo-1578985545062-69928b1d9587'), disponible: true },
  ],
}
