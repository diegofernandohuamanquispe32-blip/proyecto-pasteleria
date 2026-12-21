import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import connectDB from '../api/connectDB';
import ProductForm from '../components/ProductForm';

const NOMBRES_MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function obtenerClaveMes(registro) {
  const fechaRaw = registro.fecha || registro.createdAt || registro.fechaEntrega;
  if (!fechaRaw) {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  }
  const fecha = new Date(fechaRaw);
  if (Number.isNaN(fecha.getTime())) {
    const match = String(fechaRaw).match(/(\d{4})-(\d{2})/);
    if (match) return `${match[1]}-${match[2]}`;
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  }
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
}

function formatearEtiquetaMes(claveMes) {
  if (claveMes === 'TODOS') return 'Histórico General';
  const [anio, mesStr] = claveMes.split('-');
  const idx = parseInt(mesStr, 10) - 1;
  return `${NOMBRES_MESES[idx] || mesStr} ${anio}`;
}

export default function Admin() {
  const contexto = useCart() || {};
  const navigate = useNavigate();
  const [tab, setTab] = useState('historial');
  const [mesSeleccionado, setMesSeleccionado] = useState('TODOS');
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(false);

  const [productoEditando, setProductoEditando] = useState(null);
  const [modoImagenEdit, setModoImagenEdit] = useState('url');
  const [nombreArchivoEdit, setNombreArchivoEdit] = useState('');

  const [clavesVisibles, setClavesVisibles] = useState({});
  const [nuevoUsuario, setNuevoUsuario] = useState({
    nombre: '',
    apellido: '',
    celular: '',
    email: '',
    pass: '',
    rol: 'ADMIN',
  });

  const userActivo =
    contexto.usuario || JSON.parse(localStorage.getItem('dulceSelvaUser') || 'null');

  useEffect(() => {
    if (!userActivo || userActivo.rol !== 'ADMIN') {
      navigate('/login');
      return;
    }
    cargarTodo();
  }, []);

  const cargarTodo = async () => {
    setCargando(true);
    try {
      const [resProd, resPed, resRes, resCli] = await Promise.all([
        connectDB.get('/productos'),
        connectDB.get('/pedidos').catch(() => ({ data: [] })),
        connectDB.get('/reservas').catch(() => ({ data: [] })),
        connectDB.get('/clientes').catch(() => ({ data: [] })),
      ]);
      setProductos(resProd.data || []);
      setPedidos(resPed.data || []);
      setReservas(resRes.data || []);
      setClientes(resCli.data || []);
    } catch (err) {
      console.error('Error al cargar datos del panel:', err);
    } finally {
      setCargando(false);
    }
  };

  const abrirEditorProducto = (prod) => {
    setProductoEditando({
      id: prod.id,
      nombre: prod.nombre,
      categoria: prod.categoria,
      precio: prod.precio,
      stock: prod.stock,
      descripcion: prod.descripcion || '',
      imagen: prod.imagen || '',
      destacado: Boolean(prod.destacado),
    });
    setModoImagenEdit(prod.imagen?.startsWith('data:') ? 'archivo' : 'url');
    setNombreArchivoEdit('');
  };

  const manejarArchivoEdicion = (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setNombreArchivoEdit(archivo.name);
    const lector = new FileReader();
    lector.onloadend = () => {
      setProductoEditando((prev) => ({ ...prev, imagen: lector.result }));
    };
    lector.readAsDataURL(archivo);
  };

  const guardarEdicionProducto = async (e) => {
    e.preventDefault();
    if (!productoEditando) return;
    try {
      await connectDB.put(`/productos/${productoEditando.id}`, {
        nombre: productoEditando.nombre,
        categoria: productoEditando.categoria,
        precio: parseFloat(productoEditando.precio),
        stock: parseInt(productoEditando.stock, 10),
        descripcion: productoEditando.descripcion,
        imagen: productoEditando.imagen,
        destacado: Boolean(productoEditando.destacado),
      });
      setProductoEditando(null);
      cargarTodo();
      alert('Producto actualizado correctamente');
    } catch (err) {
      alert('Error al guardar los cambios del producto');
    }
  };

  const actualizarStock = async (id, nuevoStock) => {
    const stockLimpio = Math.max(0, nuevoStock);
    const stockPrevio = productos.find((p) => p.id === id)?.stock;

    setProductos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: stockLimpio } : p))
    );

    try {
      const res = await connectDB.patch(`/productos/${id}/stock`, { stock: stockLimpio });
      const stockServidor =
        typeof res?.data?.stock === 'number' ? res.data.stock : stockLimpio;
      setProductos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, stock: stockServidor } : p))
      );
    } catch (err) {
      if (typeof stockPrevio === 'number') {
        setProductos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, stock: stockPrevio } : p))
        );
      }
      alert('No se pudo actualizar el stock');
    }
  };

  const eliminarProducto = async (id, nombre) => {
    if (!window.confirm(`¿Eliminar "${nombre}" del catálogo?`)) return;
    try {
      await connectDB.delete(`/productos/${id}`);
      cargarTodo();
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar el producto');
    }
  };

  const cambiarEstadoPedido = async (id, nuevoEstado) => {
    try {
      await connectDB.patch(`/pedidos/${id}`, { estado: nuevoEstado });
      cargarTodo();
    } catch (err) {
      alert('Error al actualizar el estado del pedido');
    }
  };

  const cambiarEstadoReserva = async (id, nuevoEstado) => {
    try {
      await connectDB.patch(`/reservas/${id}`, { estado: nuevoEstado });
      cargarTodo();
    } catch (err) {
      alert('Error al actualizar la reserva');
    }
  };

  const crearCuentaDesdeAdmin = async (e) => {
    e.preventDefault();
    try {
      await connectDB.post('/auth/register', nuevoUsuario);
      alert(`Cuenta ${nuevoUsuario.rol} creada con éxito para ${nuevoUsuario.email}`);
      setNuevoUsuario({
        nombre: '',
        apellido: '',
        celular: '',
        email: '',
        pass: '',
        rol: 'ADMIN',
      });
      cargarTodo();
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo crear la cuenta');
    }
  };

  const cambiarRolUsuario = async (id, nuevoRol) => {
    try {
      await connectDB.patch(`/usuarios/${id}/rol`, { rol: nuevoRol });
      cargarTodo();
    } catch (err) {
      alert('No se pudo cambiar el rol del usuario');
    }
  };

  const eliminarUsuario = async (id, nombre, email) => {
    if (email === 'admin@dulceselva.com') {
      alert('La cuenta principal admin@dulceselva.com no se puede eliminar.');
      return;
    }
    if (!window.confirm(`¿Eliminar permanentemente la cuenta de "${nombre}" (${email})?`)) {
      return;
    }
    try {
      await connectDB.delete(`/usuarios/${id}`);
      cargarTodo();
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar la cuenta');
    }
  };

  const toggleVerClave = (id) => {
    setClavesVisibles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const cerrarPanel = () => {
    localStorage.removeItem('dulceSelvaUser');
    if (typeof contexto.setUsuario === 'function') {
      contexto.setUsuario(null);
    }
    navigate('/');
  };

  const productosFiltradosAdmin = useMemo(() => {
    const q = busquedaProducto.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q)
    );
  }, [productos, busquedaProducto]);

  const resumenMensual = useMemo(() => {
    const mapa = new Map();
    const hoy = new Date();

    for (let i = 5; i >= 0; i -= 1) {
      const fechaRef = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const clave = `${fechaRef.getFullYear()}-${String(fechaRef.getMonth() + 1).padStart(2, '0')}`;
      mapa.set(clave, {
        clave,
        etiqueta: formatearEtiquetaMes(clave),
        etiquetaCorta: `${NOMBRES_MESES[fechaRef.getMonth()].slice(0, 3)} ${fechaRef.getFullYear()}`,
        ingresos: 0,
        pedidosValidos: 0,
        cancelados: 0,
        reservas: 0,
      });
    }

    pedidos.forEach((p) => {
      const clave = obtenerClaveMes(p);
      if (!mapa.has(clave)) {
        const [anio, mesStr] = clave.split('-');
        const idx = parseInt(mesStr, 10) - 1;
        mapa.set(clave, {
          clave,
          etiqueta: formatearEtiquetaMes(clave),
          etiquetaCorta: `${(NOMBRES_MESES[idx] || mesStr).slice(0, 3)} ${anio}`,
          ingresos: 0,
          pedidosValidos: 0,
          cancelados: 0,
          reservas: 0,
        });
      }
      const item = mapa.get(clave);
      if (p.estado === 'Cancelado') {
        item.cancelados += 1;
      } else {
        item.ingresos += Number(p.total || 0);
        item.pedidosValidos += 1;
      }
    });

    reservas.forEach((r) => {
      const clave = obtenerClaveMes(r);
      if (!mapa.has(clave)) {
        const [anio, mesStr] = clave.split('-');
        const idx = parseInt(mesStr, 10) - 1;
        mapa.set(clave, {
          clave,
          etiqueta: formatearEtiquetaMes(clave),
          etiquetaCorta: `${(NOMBRES_MESES[idx] || mesStr).slice(0, 3)} ${anio}`,
          ingresos: 0,
          pedidosValidos: 0,
          cancelados: 0,
          reservas: 0,
        });
      }
      mapa.get(clave).reservas += 1;
    });

    const ordenado = Array.from(mapa.values()).sort((a, b) => a.clave.localeCompare(b.clave));

    return ordenado.map((item, index) => {
      const anterior = index > 0 ? ordenado[index - 1].ingresos : null;
      let variacion = null;
      if (anterior !== null && anterior > 0) {
        variacion = ((item.ingresos - anterior) / anterior) * 100;
      } else if (anterior === 0 && item.ingresos > 0) {
        variacion = 100;
      }
      return {
        ...item,
        ticketPromedio: item.pedidosValidos > 0 ? item.ingresos / item.pedidosValidos : 0,
        variacion,
      };
    });
  }, [pedidos, reservas]);

  const pedidosFiltrados = useMemo(() => {
    if (mesSeleccionado === 'TODOS') return pedidos;
    return pedidos.filter((p) => obtenerClaveMes(p) === mesSeleccionado);
  }, [pedidos, mesSeleccionado]);

  const reservasFiltradas = useMemo(() => {
    if (mesSeleccionado === 'TODOS') return reservas;
    return reservas.filter((r) => obtenerClaveMes(r) === mesSeleccionado);
  }, [reservas, mesSeleccionado]);

  const ingresosTotales = pedidosFiltrados
    .filter((p) => p.estado !== 'Cancelado')
    .reduce((acc, p) => acc + Number(p.total || 0), 0);

  const maximoIngresoMes = Math.max(...resumenMensual.map((m) => m.ingresos), 1);

  const claseEstado = (estado = 'Pendiente') => {
    const val = estado.toLowerCase();
    if (val.includes('entreg') || val.includes('confirm') || val.includes('recog')) {
      return 'status-pill status-pill--entregado';
    }
    if (val.includes('cancel')) return 'status-pill status-pill--cancelado';
    return 'status-pill status-pill--pendiente';
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-header__inner">
          <div className="admin-brand">
            <h1 className="admin-brand__title">DULCE SELVA</h1>
            <span className="admin-brand__badge">Panel de Administración</span>
          </div>
          <div className="admin-header__actions">
            <select
              aria-label="Filtrar por mes"
              className="admin-month-select"
              value={mesSeleccionado}
              onChange={(e) => setMesSeleccionado(e.target.value)}
            >
              <option value="TODOS">Todos los meses</option>
              {[...resumenMensual].reverse().map((m) => (
                <option key={m.clave} value={m.clave}>
                  {m.etiqueta}
                </option>
              ))}
            </select>
            <Link to="/" className="btn-admin btn-admin--outline">
              ← Ver Tienda
            </Link>
            <button type="button" onClick={cerrarPanel} className="btn-admin btn-admin--danger">
              Cerrar Panel
            </button>
          </div>
        </div>
      </header>

      <main className="admin-dashboard">
        <section className="admin-kpi-grid">
          <article className="admin-kpi-card admin-kpi-card--ingresos">
            <span className="admin-kpi-card__label">
              Ingresos ({formatearEtiquetaMes(mesSeleccionado)})
            </span>
            <strong className="admin-kpi-card__value">S/ {ingresosTotales.toFixed(2)}</strong>
          </article>
          <article className="admin-kpi-card admin-kpi-card--pedidos">
            <span className="admin-kpi-card__label">Pedidos del Período</span>
            <strong className="admin-kpi-card__value">{pedidosFiltrados.length}</strong>
          </article>
          <article className="admin-kpi-card admin-kpi-card--clientes">
            <span className="admin-kpi-card__label">Usuarios y Admins</span>
            <strong className="admin-kpi-card__value">{clientes.length}</strong>
          </article>
          <article className="admin-kpi-card admin-kpi-card--productos">
            <span className="admin-kpi-card__label">Productos en Catálogo</span>
            <strong className="admin-kpi-card__value">{productos.length}</strong>
          </article>
        </section>

        <nav className="admin-nav-tabs" aria-label="Secciones de administración">
          <button
            type="button"
            className={`admin-nav-tab ${tab === 'historial' ? 'activo' : ''}`}
            onClick={() => setTab('historial')}
          >
            Historial Mensual ({resumenMensual.length})
          </button>
          <button
            type="button"
            className={`admin-nav-tab ${tab === 'pedidos' ? 'activo' : ''}`}
            onClick={() => setTab('pedidos')}
          >
            Gestión de Pedidos ({pedidosFiltrados.length})
          </button>
          <button
            type="button"
            className={`admin-nav-tab ${tab === 'catalogo' ? 'activo' : ''}`}
            onClick={() => setTab('catalogo')}
          >
            Catálogo y Stock ({productos.length})
          </button>
          <button
            type="button"
            className={`admin-nav-tab ${tab === 'reservas' ? 'activo' : ''}`}
            onClick={() => setTab('reservas')}
          >
            Reservas Personalizadas ({reservasFiltradas.length})
          </button>
          <button
            type="button"
            className={`admin-nav-tab ${tab === 'clientes' ? 'activo' : ''}`}
            onClick={() => setTab('clientes')}
          >
            Usuarios y Administradores ({clientes.length})
          </button>
        </nav>

        <section className="admin-panel-card">
          {tab === 'historial' && (
            <>
              <div className="admin-panel-card__header">
                <div>
                  <h2 className="admin-panel-card__title">Evolución de Ingresos por Mes</h2>
                  <p className="admin-panel-card__subtitle">
                    Comparativa mensual de ventas cerradas (excluye pedidos cancelados)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={cargarTodo}
                  className="btn-admin btn-admin--outline btn-admin--sm"
                  disabled={cargando}
                >
                  {cargando ? 'Actualizando...' : '↻ Actualizar Datos'}
                </button>
              </div>

              <div className="stats_board">
                <div className="stats_board__yaxis">
                  <span>S/ {Math.ceil(maximoIngresoMes).toLocaleString('es-PE')}</span>
                  <span>S/ {Math.ceil(maximoIngresoMes / 2).toLocaleString('es-PE')}</span>
                  <span>S/ 0</span>
                </div>

                <div className="stats_board__plot">
                  <div className="stats_board__gridlines">
                    <div />
                    <div />
                    <div />
                  </div>

                  <div className="stats_board__bars">
                    {resumenMensual.map((mes) => {
                      const alturaPct =
                        mes.ingresos > 0
                          ? Math.max(8, Math.round((mes.ingresos / maximoIngresoMes) * 100))
                          : 3;
                      const activo = mesSeleccionado === mes.clave;

                      return (
                        <button
                          type="button"
                          key={mes.clave}
                          className={`stats_col ${activo ? 'activo' : ''}`}
                          onClick={() =>
                            setMesSeleccionado(activo ? 'TODOS' : mes.clave)
                          }
                          title={`${mes.etiqueta}: S/ ${mes.ingresos.toFixed(2)} (${mes.pedidosValidos} pedidos)`}
                        >
                          <span className="stats_col__val">
                            {mes.ingresos > 0 ? `S/ ${mes.ingresos.toFixed(0)}` : '—'}
                          </span>
                          <div className="stats_col__bar_wrap">
                            <div
                              className={`stats_col__bar ${mes.ingresos === 0 ? 'vacio' : ''}`}
                              style={{ height: `${alturaPct}%` }}
                            />
                          </div>
                          <span className="stats_col__label">{mes.etiquetaCorta}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mes</th>
                      <th>Pedidos Válidos</th>
                      <th>Cancelados</th>
                      <th>Reservas</th>
                      <th>Ticket Promedio</th>
                      <th>Total Ingresos</th>
                      <th>Variación</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...resumenMensual].reverse().map((mes) => (
                      <tr key={mes.clave}>
                        <td><strong>{mes.etiqueta}</strong></td>
                        <td>{mes.pedidosValidos}</td>
                        <td>{mes.cancelados}</td>
                        <td>{mes.reservas}</td>
                        <td>S/ {mes.ticketPromedio.toFixed(2)}</td>
                        <td>
                          <strong>
                            S/ {mes.ingresos.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </strong>
                        </td>
                        <td>
                          {mes.variacion === null ? (
                            <span className="status-pill status-pill--pendiente">Mes base</span>
                          ) : mes.variacion >= 0 ? (
                            <span className="status-pill status-pill--entregado">
                              +{mes.variacion.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="status-pill status-pill--cancelado">
                              {mes.variacion.toFixed(1)}%
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-admin btn-admin--outline btn-admin--sm"
                            onClick={() => {
                              setMesSeleccionado(mes.clave);
                              setTab('pedidos');
                            }}
                          >
                            Ver pedidos
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'pedidos' && (
            <>
              <div className="admin-panel-card__header">
                <h2 className="admin-panel-card__title">
                  Pedidos de Clientes — {formatearEtiquetaMes(mesSeleccionado)}
                </h2>
                <button
                  type="button"
                  onClick={cargarTodo}
                  className="btn-admin btn-admin--outline btn-admin--sm"
                  disabled={cargando}
                >
                  {cargando ? 'Actualizando...' : '↻ Actualizar Lista'}
                </button>
              </div>

              {pedidosFiltrados.length === 0 ? (
                <div className="admin-empty-state">
                  No hay pedidos registrados en {formatearEtiquetaMes(mesSeleccionado)}.
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Cliente</th>
                        <th>Entrega / Recojo</th>
                        <th>Pago</th>
                        <th>Total</th>
                        <th>Estado</th>
                        <th>Actualizar Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pedidosFiltrados.map((p) => (
                        <tr key={p.id}>
                          <td><strong>#{p.id}</strong></td>
                          <td>
                            <div><strong>{p.nombreCliente || 'Cliente'}</strong></div>
                            <small style={{ color: '#777' }}>{p.emailUsuario}</small>
                          </td>
                          <td>{p.fechaEntrega || '-'}</td>
                          <td>{p.metodoPago}</td>
                          <td><strong>S/ {Number(p.total).toFixed(2)}</strong></td>
                          <td>
                            <span className={claseEstado(p.estado)}>{p.estado || 'Pendiente'}</span>
                          </td>
                          <td>
                            <select
                              className="admin-input-inline"
                              value={p.estado || 'Pendiente'}
                              onChange={(e) => cambiarEstadoPedido(p.id, e.target.value)}
                            >
                              <option value="Pendiente">Pendiente</option>
                              <option value="En preparación">En preparación</option>
                              <option value="Listo para recojo">Listo para recojo</option>
                              <option value="Entregado">Entregado</option>
                              <option value="Recogido en local">Recogido en local</option>
                              <option value="Cancelado">Cancelado</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {tab === 'catalogo' && (
            <>
              <div className="admin-panel-card__header">
                <h2 className="admin-panel-card__title">Catálogo, Precios e Imágenes</h2>
                <button
                  type="button"
                  onClick={cargarTodo}
                  className="btn-admin btn-admin--outline btn-admin--sm"
                >
                  ↻ Actualizar Stock
                </button>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <ProductForm onProductoCreado={cargarTodo} />
              </div>

              <div className="admin-search-bar">
                <input
                  type="text"
                  className="admin-search-input"
                  placeholder="Buscar producto por nombre o categoría para editar precio o imagen..."
                  value={busquedaProducto}
                  onChange={(e) => setBusquedaProducto(e.target.value)}
                />
                {busquedaProducto && (
                  <button
                    type="button"
                    className="btn-admin btn-admin--outline btn-admin--sm"
                    onClick={() => setBusquedaProducto('')}
                  >
                    Limpiar
                  </button>
                )}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Ajustar Stock</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productosFiltradosAdmin.map((prod) => (
                      <tr key={prod.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img
                              src={prod.imagen}
                              alt={prod.nombre}
                              style={{
                                width: '46px',
                                height: '46px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid #E8DFD8',
                              }}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                            <div>
                              <strong>{prod.nombre}</strong>
                              <div style={{ fontSize: '0.75rem', color: '#7A6E68' }}>
                                {prod.descripcion?.slice(0, 48)}
                                {prod.descripcion?.length > 48 ? '...' : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{prod.categoria}</td>
                        <td><strong>S/ {Number(prod.precio).toFixed(2)}</strong></td>
                        <td>
                          <span
                            className={`status-pill ${
                              prod.stock > 0 ? 'status-pill--entregado' : 'status-pill--cancelado'
                            }`}
                          >
                            {prod.stock}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              className="btn-admin btn-admin--outline btn-admin--sm"
                              onClick={() => actualizarStock(prod.id, prod.stock - 1)}
                              aria-label="Disminuir stock"
                            >
                              −
                            </button>
                            <button
                              type="button"
                              className="btn-admin btn-admin--primary btn-admin--sm"
                              onClick={() => actualizarStock(prod.id, prod.stock + 1)}
                              aria-label="Aumentar stock"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              className="btn-admin btn-admin--outline btn-admin--sm"
                              onClick={() => abrirEditorProducto(prod)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-admin btn-admin--danger btn-admin--sm"
                              onClick={() => eliminarProducto(prod.id, prod.nombre)}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'reservas' && (
            <>
              <div className="admin-panel-card__header">
                <h2 className="admin-panel-card__title">
                  Reservas Personalizadas — {formatearEtiquetaMes(mesSeleccionado)}
                </h2>
                <button
                  type="button"
                  onClick={cargarTodo}
                  className="btn-admin btn-admin--outline btn-admin--sm"
                >
                  ↻ Actualizar Lista
                </button>
              </div>

              {reservasFiltradas.length === 0 ? (
                <div className="admin-empty-state">
                  No hay reservas personalizadas registradas en {formatearEtiquetaMes(mesSeleccionado)}.
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Cliente</th>
                        <th>Teléfono</th>
                        <th>Fecha Entrega</th>
                        <th>Detalle</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reservasFiltradas.map((r) => (
                        <tr key={r.id}>
                          <td>
                            <div><strong>{r.nombre}</strong></div>
                            <small style={{ color: '#777' }}>{r.emailUsuario}</small>
                          </td>
                          <td>{r.telefono}</td>
                          <td>{r.fechaEntrega}</td>
                          <td>{r.detalle}</td>
                          <td>
                            <select
                              className="admin-input-inline"
                              value={r.estado || 'Pendiente'}
                              onChange={(e) => cambiarEstadoReserva(r.id, e.target.value)}
                            >
                              <option value="Pendiente">Pendiente</option>
                              <option value="Confirmada">Confirmada</option>
                              <option value="Entregada">Entregada</option>
                              <option value="Recogido en local">Recogido en local</option>
                              <option value="Cancelada">Cancelada</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {tab === 'clientes' && (
            <>
              <div className="admin-panel-card__header">
                <div>
                  <h2 className="admin-panel-card__title">Usuarios, Administradores y Recuperación de Claves</h2>
                  <p className="admin-panel-card__subtitle">
                    Crea cuentas de administrador o consulta contraseñas registradas para soporte al cliente
                  </p>
                </div>
                <button
                  type="button"
                  onClick={cargarTodo}
                  className="btn-admin btn-admin--outline btn-admin--sm"
                >
                  ↻ Actualizar Lista
                </button>
              </div>

              <form onSubmit={crearCuentaDesdeAdmin} className="admin-form">
                <div className="admin-form__header">
                  <h3>Crear Nueva Cuenta (Administrador o Cliente)</h3>
                </div>
                <div className="admin-form__grid">
                  <div className="admin-form__field">
                    <label>Nombre</label>
                    <input
                      required
                      placeholder="Ej. Carlos"
                      value={nuevoUsuario.nombre}
                      onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, nombre: e.target.value })}
                    />
                  </div>
                  <div className="admin-form__field">
                    <label>Apellido</label>
                    <input
                      required
                      placeholder="Ej. Mendoza"
                      value={nuevoUsuario.apellido}
                      onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, apellido: e.target.value })}
                    />
                  </div>
                  <div className="admin-form__field">
                    <label>Celular</label>
                    <input
                      required
                      placeholder="982 000 000"
                      value={nuevoUsuario.celular}
                      onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, celular: e.target.value })}
                    />
                  </div>
                  <div className="admin-form__field">
                    <label>Correo electrónico</label>
                    <input
                      type="email"
                      required
                      placeholder="admin2@dulceselva.com"
                      value={nuevoUsuario.email}
                      onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, email: e.target.value })}
                    />
                  </div>
                  <div className="admin-form__field">
                    <label>Contraseña</label>
                    <input
                      type="text"
                      required
                      placeholder="Contraseña de acceso"
                      value={nuevoUsuario.pass}
                      onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, pass: e.target.value })}
                    />
                  </div>
                  <div className="admin-form__field">
                    <label>Tipo de Cuenta (Rol)</label>
                    <select
                      value={nuevoUsuario.rol}
                      onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })}
                    >
                      <option value="ADMIN">Administrador (Acceso al Panel)</option>
                      <option value="CLIENTE">Cliente (Tienda Web)</option>
                    </select>
                  </div>
                </div>
                <div className="admin-form__actions">
                  <button type="submit" className="btn-admin btn-admin--primary">
                    Registrar Cuenta
                  </button>
                </div>
              </form>

              {clientes.length === 0 ? (
                <div className="admin-empty-state">
                  Aún no hay usuarios registrados en la base de datos.
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Nombre</th>
                        <th>Correo</th>
                        <th>Celular</th>
                        <th>Contraseña (Recuperación)</th>
                        <th>Rol</th>
                        <th>Actividad</th>
                        <th>Eliminar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientes.map((c) => {
                        const esAdmin = c.rol === 'ADMIN' || c.email === 'admin@dulceselva.com';
                        const visible = Boolean(clavesVisibles[c.id]);
                        return (
                          <tr key={c.id}>
                            <td><strong>{c.nombre} {c.apellido}</strong></td>
                            <td>{c.email}</td>
                            <td>{c.celular || '-'}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <code className="admin-pass-pill">
                                  {visible ? c.pass : '••••••••'}
                                </code>
                                <button
                                  type="button"
                                  className="btn-admin btn-admin--outline btn-admin--sm"
                                  onClick={() => toggleVerClave(c.id)}
                                >
                                  {visible ? 'Ocultar' : 'Ver clave'}
                                </button>
                              </div>
                            </td>
                            <td>
                              <select
                                className="admin-input-inline"
                                value={esAdmin ? 'ADMIN' : 'CLIENTE'}
                                onChange={(e) => cambiarRolUsuario(c.id, e.target.value)}
                              >
                                <option value="CLIENTE">Cliente</option>
                                <option value="ADMIN">Administrador</option>
                              </select>
                            </td>
                            <td>
                              {c._count ? `${c._count.pedidos} pedidos · ${c._count.reservas} reservas` : 'Activo'}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn-admin btn-admin--danger btn-admin--sm"
                                onClick={() => eliminarUsuario(c.id, `${c.nombre} ${c.apellido}`, c.email)}
                              >
                                Eliminar
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {productoEditando && (
        <div className="modal" onClick={() => setProductoEditando(null)}>
          <div className="modal__content modal__content--wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3 style={{ color: '#3E2420' }}>Editar Producto: {productoEditando.nombre}</h3>
              <button
                type="button"
                className="modal__close"
                onClick={() => setProductoEditando(null)}
              >
                ×
              </button>
            </div>

            <div className="modal__body">
              <form onSubmit={guardarEdicionProducto} className="admin-form" style={{ marginBottom: 0 }}>
                <div className="admin-form__grid">
                  <div className="admin-form__field">
                    <label>Nombre del producto</label>
                    <input
                      required
                      value={productoEditando.nombre}
                      onChange={(e) =>
                        setProductoEditando({ ...productoEditando, nombre: e.target.value })
                      }
                    />
                  </div>

                  <div className="admin-form__field">
                    <label>Categoría</label>
                    <select
                      value={productoEditando.categoria}
                      onChange={(e) =>
                        setProductoEditando({ ...productoEditando, categoria: e.target.value })
                      }
                    >
                      <option value="Tortas Finas">Tortas Finas</option>
                      <option value="Paiss & Tartas">Paiss &amp; Tartas</option>
                      <option value="Cupcakes & Bocaditos">Cupcakes &amp; Bocaditos</option>
                      <option value="Postres Fríos">Postres Fríos</option>
                    </select>
                  </div>

                  <div className="admin-form__field">
                    <label>Precio (S/)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={productoEditando.precio}
                      onChange={(e) =>
                        setProductoEditando({ ...productoEditando, precio: e.target.value })
                      }
                    />
                  </div>

                  <div className="admin-form__field">
                    <label>Stock</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={productoEditando.stock}
                      onChange={(e) =>
                        setProductoEditando({ ...productoEditando, stock: e.target.value })
                      }
                    />
                  </div>

                  <div className="admin-form__field admin-form__field--wide">
                    <div className="admin-form__img-top">
                      <label>Imagen del producto</label>
                      <div className="admin-form__mode-switch">
                        <button
                          type="button"
                          className={modoImagenEdit === 'archivo' ? 'activo' : ''}
                          onClick={() => setModoImagenEdit('archivo')}
                        >
                          Subir desde PC
                        </button>
                        <button
                          type="button"
                          className={modoImagenEdit === 'url' ? 'activo' : ''}
                          onClick={() => setModoImagenEdit('url')}
                        >
                          Pegar URL
                        </button>
                      </div>
                    </div>

                    {modoImagenEdit === 'archivo' ? (
                      <label className="admin-form__file-box">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={manejarArchivoEdicion}
                          hidden
                        />
                        <span>
                          {nombreArchivoEdit
                            ? `Archivo nuevo: ${nombreArchivoEdit}`
                            : 'Haz clic para subir una foto nueva (JPG, PNG, WEBP)'}
                        </span>
                      </label>
                    ) : (
                      <input
                        type="text"
                        required
                        placeholder="https://... o /imagen/..."
                        value={productoEditando.imagen}
                        onChange={(e) =>
                          setProductoEditando({ ...productoEditando, imagen: e.target.value })
                        }
                      />
                    )}

                    {productoEditando.imagen && (
                      <div className="admin-form__preview">
                        <img src={productoEditando.imagen} alt="Vista previa" />
                        <span>Vista previa actual</span>
                      </div>
                    )}
                  </div>

                  <div className="admin-form__field admin-form__field--full">
                    <label>Descripción</label>
                    <textarea
                      value={productoEditando.descripcion}
                      onChange={(e) =>
                        setProductoEditando({ ...productoEditando, descripcion: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="admin-form__actions" style={{ gap: '10px' }}>
                  <button
                    type="button"
                    className="btn-admin btn-admin--outline"
                    onClick={() => setProductoEditando(null)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-admin btn-admin--primary">
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <footer className="auth-footer">
        © 2026 DULCE SELVA — Administración Interna
      </footer>
    </div>
  );
}