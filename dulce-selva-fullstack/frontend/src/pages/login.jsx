import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import connectDB from '../api/connectDB';
import { loginConGoogle } from '../services/authService';
import { loginConGoogle, recuperarContrasena } from '../services/authService';

export default function Login() {
  const contexto = useCart() || {};
  const navigate = useNavigate();

  const [usuarioActivo, setUsuarioActivo] = useState(() => {
    const guardado = contexto.usuario || JSON.parse(localStorage.getItem('dulceSelvaUser') || 'null');
    return guardado && guardado.rol !== 'ADMIN' ? guardado : null;
  });
  const [modo, setModo] = useState('login');
  const [verPass, setVerPass] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensajeBienvenida, setMensajeBienvenida] = useState('');
  const [pedidosCliente, setPedidosCliente] = useState([]);
  const [reservasCliente, setReservasCliente] = useState([]);
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    celular: '',
    email: '',
    pass: '',
  });

  useEffect(() => {
    const guardado = contexto.usuario || JSON.parse(localStorage.getItem('dulceSelvaUser') || 'null');
    if (guardado && guardado.rol !== 'ADMIN') {
      setUsuarioActivo(guardado);
      cargarHistorialCliente(guardado);
    } else {
      setUsuarioActivo(null);
    }
  }, []);

  const cargarHistorialCliente = async (userObj) => {
    if (!userObj?.email) return;
    setCargando(true);
    try {
      const [resPed, resRes] = await Promise.all([
        connectDB.get('/pedidos').catch(() => ({ data: [] })),
        connectDB.get('/reservas').catch(() => ({ data: [] })),
      ]);

      const correoUser = userObj.email.trim().toLowerCase();
      const todosPedidos = resPed.data || [];
      const todasReservas = resRes.data || [];

      const misPedidos = todosPedidos.filter(
        (p) =>
          String(p.emailUsuario || '').trim().toLowerCase() === correoUser ||
          (userObj.id && p.usuarioId === userObj.id)
      );

      const misReservas = todasReservas.filter(
        (r) =>
          String(r.emailUsuario || '').trim().toLowerCase() === correoUser ||
          (userObj.id && r.usuarioId === userObj.id)
      );

      setPedidosCliente(misPedidos);
      setReservasCliente(misReservas);
    } catch (err) {
      console.error('Error cargando historial:', err);
    } finally {
      setCargando(false);
    }
  };

  const actualizarEstadoMiPedido = async (pedidoId, nuevoEstado) => {
    const mensajes = {
      Entregado: '¿Confirmas que ya recibiste tu pedido conforme?',
      'Recogido en local': '¿Confirmas que ya recogiste tu pedido en el local?',
      Cancelado: '¿Deseas cancelar este pedido?',
    };
    if (!window.confirm(mensajes[nuevoEstado] || '¿Actualizar estado del pedido?')) {
      return;
    }
    try {
      await connectDB.patch(`/pedidos/${pedidoId}`, { estado: nuevoEstado });
      await cargarHistorialCliente(usuarioActivo);
      alert(
        nuevoEstado === 'Entregado'
          ? '¡Gracias por confirmar! El estado se actualizó a Entregado en el sistema.'
          : `Estado actualizado a: ${nuevoEstado}`
      );
    } catch (err) {
      alert('No se pudo actualizar el estado del pedido');
    }
  };

  const manejarAuth = async (e) => {
    e.preventDefault();
    setCargando(true);
    try {
      const endpoint = modo === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        modo === 'login'
          ? { email: form.email.trim().toLowerCase(), pass: form.pass }
          : { ...form, email: form.email.trim().toLowerCase() };

      const res = await connectDB.post(endpoint, payload);
      const userData = res.data;

      localStorage.setItem('dulceSelvaUser', JSON.stringify(userData));
      if (typeof contexto.setUsuario === 'function') {
        contexto.setUsuario(userData);
      }

      if (userData.rol === 'ADMIN') {
        navigate('/admin');
        return;
      }

      setUsuarioActivo(userData);
      if (modo === 'register') {
        setMensajeBienvenida(
          `¡Bienvenido(a), ${userData.nombre} ${userData.apellido || ''}! Tu cuenta en Dulce Selva ha sido creada.`
        );
      } else {
        setMensajeBienvenida(`¡Bienvenido(a) de nuevo, ${userData.nombre}!`);
      }
      cargarHistorialCliente(userData);
    } catch (err) {
      if (!err.response) {
        alert('No hay conexión con el servidor. Inicia el backend (npm run dev en la carpeta backend).');
      } else {
        alert(err.response.data?.error || 'Verifica tus credenciales e intenta nuevamente.');
      }
    } finally {
      setCargando(false);
    }
  };

  // Firebase confirma la identidad con Google; la API verifica el token
  // y responde con el usuario de la base de datos y el JWT (el rol lo decide el servidor)
  const manejarGoogleAuth = async () => {
    setCargando(true);
    try {
      const cred = await loginConGoogle();
      const idToken = await cred.user.getIdToken();
      const res = await connectDB.post('/auth/firebase', { idToken });
      const userData = res.data;

      localStorage.setItem('dulceSelvaUser', JSON.stringify(userData));
      if (typeof contexto.setUsuario === 'function') {
        contexto.setUsuario(userData);
      }

      if (userData.rol === 'ADMIN') {
        navigate('/admin');
        return;
      }

      setUsuarioActivo(userData);
      setMensajeBienvenida(`¡Bienvenido(a), ${userData.nombre}!`);
      cargarHistorialCliente(userData);
    } catch (err) {
      console.error('Error Google Auth:', err);
      alert(err.response?.data?.error || err.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setCargando(false);
    }
  };

  const manejarRecuperar = async () => {
    const email = form.email.trim().toLowerCase();
    if (!email) {
      alert('Primero escribe tu correo electrónico arriba.');
      return;
    }
    setCargando(true);
    try {
      await recuperarContrasena(email);
      alert('Te enviamos un enlace a tu correo para restablecer tu contraseña. Revisa también Spam.');
    } catch (err) {
      console.error('Error al recuperar contraseña:', err);
      alert(err.message || 'No se pudo enviar el correo de recuperación.');
    } finally {
      setCargando(false);
    }
  };




  const cerrarSesion = () => {
    localStorage.removeItem('dulceSelvaUser');
    if (typeof contexto.setUsuario === 'function') {
      contexto.setUsuario(null);
    }
    setUsuarioActivo(null);
    setMensajeBienvenida('');
    navigate('/');
  };

  const claseEstado = (estado = 'Pendiente') => {
    const val = estado.toLowerCase();
    if (val.includes('entreg') || val.includes('confirm') || val.includes('recog')) {
      return 'status-pill status-pill--entregado';
    }
    if (val.includes('cancel')) return 'status-pill status-pill--cancelado';
    return 'status-pill status-pill--pendiente';
  };

  return (
    <div className="auth-page">
      <header className="admin-header">
        <div className="admin-header__inner">
          <div className="admin-brand">
            <h1 className="admin-brand__title">DULCE SELVA</h1>
            <span className="admin-brand__badge">
              {usuarioActivo ? 'Mi Cuenta y Pedidos' : 'Acceso de Clientes y Administración'}
            </span>
          </div>
          <div className="admin-header__actions">
            <Link to="/" className="btn-admin btn-admin--outline">
              ← Volver a la Tienda
            </Link>
            {usuarioActivo && (
              <button type="button" onClick={cerrarSesion} className="btn-admin btn-admin--danger">
                Cerrar Sesión
              </button>
            )}
          </div>
        </div>
      </header>

      {usuarioActivo ? (
        <main className="admin-dashboard">
          {mensajeBienvenida && (
            <div className="welcome_banner">
              <strong>{mensajeBienvenida}</strong>
              <span>Aquí puedes revisar tus compras, confirmar la llegada de tus pedidos y ver tus reservas.</span>
            </div>
          )}

          <section className="admin-panel-card" style={{ marginBottom: '22px' }}>
            <div className="admin-panel-card__header" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>
              <div>
                <h2 className="admin-panel-card__title">
                  Bienvenido(a), {usuarioActivo.nombre} {usuarioActivo.apellido}
                </h2>
                <p className="admin-panel-card__subtitle">
                  {usuarioActivo.email} · {usuarioActivo.celular || 'Cliente registrado'}
                </p>
              </div>
              <button
                type="button"
                className="btn-admin btn-admin--outline btn-admin--sm"
                onClick={() => cargarHistorialCliente(usuarioActivo)}
                disabled={cargando}
              >
                {cargando ? 'Cargando...' : '↻ Actualizar Historial'}
              </button>
            </div>
          </section>

          <section className="admin-panel-card" style={{ marginBottom: '22px' }}>
            <div className="admin-panel-card__header">
              <div>
                <h2 className="admin-panel-card__title">
                  Historial de Compras ({pedidosCliente.length})
                </h2>
                <p className="admin-panel-card__subtitle">
                  Cuando recibas tu pedido o lo recojas en tienda, confírmalo aquí para actualizar su estado
                </p>
              </div>
            </div>

            {pedidosCliente.length === 0 ? (
              <div className="admin-empty-state">
                Aún no tienes compras registradas con este correo ({usuarioActivo.email}).
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Pedido</th>
                      <th>Productos</th>
                      <th>Entrega / Recojo</th>
                      <th>Pago</th>
                      <th>Total</th>
                      <th>Estado Actual</th>
                      <th>Confirmar Llegada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosCliente.map((p) => {
                      const finalizado =
                        p.estado === 'Entregado' ||
                        p.estado === 'Recogido en local' ||
                        p.estado === 'Cancelado';
                      const esRecojo = String(p.fechaEntrega || '')
                        .toLowerCase()
                        .includes('recojo');

                      return (
                        <tr key={p.id}>
                          <td><strong>#{p.id}</strong></td>
                          <td>
                            {p.productos && p.productos.length > 0 ? (
                              p.productos.map((det) => (
                                <div key={det.id} style={{ fontSize: '0.82rem' }}>
                                  {det.cantidad} × {det.producto?.nombre || 'Producto'}
                                </div>
                              ))
                            ) : (
                              <span>Pedido web</span>
                            )}
                          </td>
                          <td>{p.fechaEntrega}</td>
                          <td>{p.metodoPago}</td>
                          <td><strong>S/ {Number(p.total).toFixed(2)}</strong></td>
                          <td>
                            <span className={claseEstado(p.estado)}>{p.estado}</span>
                          </td>
                          <td>
                            {finalizado ? (
                              <span style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 700 }}>
                                {p.estado === 'Cancelado'
                                  ? 'Pedido cancelado'
                                  : `✓ ${p.estado}`}
                              </span>
                            ) : (
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {esRecojo ? (
                                  <button
                                    type="button"
                                    className="btn-admin btn-admin--primary btn-admin--sm"
                                    onClick={() => actualizarEstadoMiPedido(p.id, 'Recogido en local')}
                                  >
                                    Confirmar recojo en local
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn-admin btn-admin--primary btn-admin--sm"
                                    onClick={() => actualizarEstadoMiPedido(p.id, 'Entregado')}
                                  >
                                    Confirmar que ya llegó
                                  </button>
                                )}

                                <button
                                  type="button"
                                  className="btn-admin btn-admin--outline btn-admin--sm"
                                  onClick={() => actualizarEstadoMiPedido(p.id, 'Recogido en local')}
                                >
                                  Recogido en local
                                </button>

                                {p.estado === 'Pendiente' && (
                                  <button
                                    type="button"
                                    className="btn-admin btn-admin--danger btn-admin--sm"
                                    onClick={() => actualizarEstadoMiPedido(p.id, 'Cancelado')}
                                  >
                                    Cancelar
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-panel-card">
            <div className="admin-panel-card__header">
              <h2 className="admin-panel-card__title">
                Mis Reservas Personalizadas ({reservasCliente.length})
              </h2>
            </div>

            {reservasCliente.length === 0 ? (
              <div className="admin-empty-state">
                No tienes reservas personalizadas registradas todavía.
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Fecha Entrega</th>
                      <th>Detalle</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservasCliente.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.fechaEntrega}</strong></td>
                        <td>{r.detalle}</td>
                        <td>
                          <span className={claseEstado(r.estado)}>{r.estado}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      ) : (
        <div className="auth-container">
          <div className="auth-card">
            <div className="auth-tabs">
              <button
                type="button"
                className={modo === 'login' ? 'activo' : ''}
                onClick={() => setModo('login')}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                className={modo === 'register' ? 'activo' : ''}
                onClick={() => setModo('register')}
              >
                Registrarse
              </button>
            </div>

            <form onSubmit={manejarAuth}>
              {modo === 'register' && (
                <>
                  <input
                    required
                    placeholder="Nombre"
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  />
                  <input
                    required
                    placeholder="Apellido"
                    value={form.apellido}
                    onChange={(e) => setForm({ ...form, apellido: e.target.value })}
                  />
                  <input
                    required
                    placeholder="Celular / WhatsApp"
                    value={form.celular}
                    onChange={(e) => setForm({ ...form, celular: e.target.value })}
                  />
                </>
              )}

              <input
                type="email"
                required
                placeholder="Correo electrónico"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />

              <div className="pass-wrapper">
                <input
                  type={verPass ? 'text' : 'password'}
                  required
                  placeholder="Contraseña"
                  value={form.pass}
                  onChange={(e) => setForm({ ...form, pass: e.target.value })}
                />
                <button type="button" onClick={() => setVerPass((prev) => !prev)}>
                  {verPass ? 'Ocultar' : 'Ver'}
                </button>
              </div>

              {modo === 'login' && (
                <button
                  type="button"
                  onClick={manejarRecuperar}
                  disabled={cargando}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#4A2E2B',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    marginTop: '6px',
                    marginBottom: '10px',
                    textAlign: 'right',
                    width: '100%',
                  }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
               )
              }

              <button type="submit" disabled={cargando} className="btn-ingresar">
                {cargando
                  ? 'Procesando...'
                  : modo === 'login'
                    ? 'Ingresar'
                    : 'Crear Cuenta'}
              </button>

              <button
                type="button"
                disabled={cargando}
                onClick={manejarGoogleAuth}
                className="btn-google"
                style={{ marginTop: '10px', width: '100%' }}
              >
                Continuar con Google
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="auth-footer">
        © 2026 DULCE SELVA · Puerto Maldonado, Madre de Dios
      </footer>
    </div>
  );
}