import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import connectDB from '../api/connectDB';
import emailjs from '@emailjs/browser';

export default function Carrito() {
  const contexto = useCart() || {};
  const carrito = contexto.carrito || [];
  const usuario =
    contexto.usuario || JSON.parse(localStorage.getItem('dulceSelvaUser') || 'null');
  const navigate = useNavigate();

  const [pasoPago, setPasoPago] = useState(false);
  const [metodoPago, setMetodoPago] = useState('Yape / Plin');
  const [fechaEntrega, setFechaEntrega] = useState(() => {
    const hoy = new Date();
    return hoy.toISOString().split('T')[0];
  });
  const [direccion, setDireccion] = useState('');
  const [operacionYape, setOperacionYape] = useState('');
  const [datosTarjeta, setDatosTarjeta] = useState({
    numero: '',
    titular: '',
    vencimiento: '',
    cvv: '',
  });
  const [procesando, setProcesando] = useState(false);

  const totalPagar = carrito.reduce(
    (acc, item) => acc + Number(item.precio) * Number(item.cantidad || 1),
    0
  );

  const totalUnidades = carrito.reduce((acc, item) => acc + Number(item.cantidad || 1), 0);

  const quitarProducto = (id) => {
    if (typeof contexto.eliminarDelCarrito === 'function') {
      contexto.eliminarDelCarrito(id);
    } else if (typeof contexto.quitarDelCarrito === 'function') {
      contexto.quitarDelCarrito(id);
    } else if (typeof contexto.setCarrito === 'function') {
      contexto.setCarrito(carrito.filter((item) => item.id !== id));
    }
  };

  const cambiarCantidad = (item, delta) => {
    const nuevaCantidad = Number(item.cantidad || 1) + delta;
    if (nuevaCantidad <= 0) {
      quitarProducto(item.id);
      return;
    }
    if (item.stock && nuevaCantidad > item.stock) {
      alert(`Solo hay ${item.stock} unidades disponibles de ${item.nombre}`);
      return;
    }
    if (typeof contexto.actualizarCantidad === 'function') {
      contexto.actualizarCantidad(item.id, nuevaCantidad);
    } else if (typeof contexto.setCarrito === 'function') {
      contexto.setCarrito(
        carrito.map((prod) =>
          prod.id === item.id ? { ...prod, cantidad: nuevaCantidad } : prod
        )
      );
    }
  };

  const vaciarTodoElCarrito = () => {
    if (typeof contexto.vaciarCarrito === 'function') {
      contexto.vaciarCarrito();
    } else if (typeof contexto.limpiarCarrito === 'function') {
      contexto.limpiarCarrito();
    } else if (typeof contexto.setCarrito === 'function') {
      contexto.setCarrito([]);
    }
  };

  const cancelarPedidoCompleto = () => {
    if (!window.confirm('¿Deseas cancelar este pedido y volver a la vitrina para elegir otros productos?')) {
      return;
    }
    vaciarTodoElCarrito();
    setPasoPago(false);
    navigate('/');
  };

  // Mercado Pago solo aparece si está activado en Render (VITE_MP_HABILITADO=true)
  const mpHabilitado = import.meta.env.VITE_MP_HABILITADO === 'true';

  // Datos que se ponen en el correo del recibo
  const armarDatosRecibo = (pedido) => ({
    to_email: usuario?.email,
    nombre: usuario?.nombre || 'cliente',
    pedido_id: pedido?.id ?? '-',
    productos: carrito
      .map((i) => `${i.cantidad || 1} x ${i.nombre} - S/ ${(Number(i.precio) * Number(i.cantidad || 1)).toFixed(2)}`)
      .join('\n'),
    total: totalPagar.toFixed(2),
    metodo:
      metodoPago === 'Yape / Plin'
        ? `Yape/Plin (Op. ${operacionYape.trim()})`
        : metodoPago === 'Mercado Pago'
          ? 'Mercado Pago'
          : 'Tarjeta',
    fecha_entrega: fechaEntrega,
    direccion: direccion.trim() || 'Recojo en tienda',
  });

  // Envía el recibo del pedido al correo del cliente (EmailJS)
  const enviarRecibo = async (pedido) => {
    if (!usuario?.email) return; // sin sesión no hay correo al que enviar
    try {
      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        armarDatosRecibo(pedido),
        { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY }
      );
    } catch (err) {
      console.error('No se pudo enviar el recibo:', err);
    }
  };

  const confirmarPedido = async (e) => {
    e.preventDefault();
    if (carrito.length === 0) return;

    if (metodoPago === 'Yape / Plin' && !operacionYape.trim()) {
      alert('Ingresa el número de operación de Yape o Plin para validar tu pago.');
      return;
    }

    setProcesando(true);
    try {
      const detalleEntrega = direccion.trim()
        ? `${fechaEntrega} — ${direccion.trim()}`
        : fechaEntrega;

      const { data: pedido } = await connectDB.post('/pedidos', {
        nombreCliente: usuario?.nombre
          ? `${usuario.nombre} ${usuario.apellido || ''}`.trim()
          : 'Cliente Web',
        emailUsuario: usuario?.email || 'cliente@dulceselva.pe',
        usuarioId: usuario?.id && Number(usuario.id) > 0 ? Number(usuario.id) : null,
        fechaEntrega: detalleEntrega,
        metodoPago:
          metodoPago === 'Yape / Plin'
            ? `Yape/Plin (Op. ${operacionYape.trim()})`
            : metodoPago === 'Mercado Pago'
              ? 'Mercado Pago (pendiente)'
              : 'Tarjeta Crédito/Débito',
        total: Number(totalPagar.toFixed(2)),
        items: carrito.map((item) => ({
          id: Number(item.id),
          nombre: item.nombre,
          cantidad: Number(item.cantidad || 1),
          precio: Number(item.precio),
        })),
      });

      // Mercado Pago: se cobra en su página y el recibo sale cuando el pago se aprueba
      if (metodoPago === 'Mercado Pago') {
        if (usuario?.email) {
          localStorage.setItem('dulceSelvaReciboPendiente', JSON.stringify(armarDatosRecibo(pedido)));
        }
        const { data: pago } = await connectDB.post('/pagos/crear', { pedidoId: pedido.id });
        vaciarTodoElCarrito();
        window.location.href = pago.url;
        return;
      }

      await enviarRecibo(pedido);

      vaciarTodoElCarrito();
      setPasoPago(false);
      alert('¡Pago confirmado! Tu pedido ya fue registrado en Dulce Selva.');
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo procesar el pedido. Verifica el servidor.');
    } finally {
      setProcesando(false);
    }
  };

  // QR real de Yape (imagen guardada en frontend/public)
  const qrUrl = encodeURI('/WhatsApp Image 2026-12-21 at 2.59.00 PM.jpeg');

  return (
    <div className="checkout_page">
      <header className="checkout_header">
        <div className="checkout_header__inner">
          <Link to="/" className="checkout_brand">
            <strong>DULCE SELVA</strong>
            <span>FINALIZAR COMPRA</span>
          </Link>
          <Link to="/" className="boton boton_contorno">
            ← Seguir comprando
          </Link>
        </div>
      </header>

      <main className="checkout_main">
        {carrito.length === 0 ? (
          <div className="checkout_empty">
            <h2>Tu carrito está vacío</h2>
            <p>Explora nuestra vitrina artesanal y elige tus tortas o postres favoritos.</p>
            <Link to="/" className="boton boton_primario">
              Ir a la vitrina de productos
            </Link>
          </div>
        ) : (
          <div className="checkout_grid">
            <section className="checkout_card">
              <div className="checkout_card__header">
                <div>
                  <h2>Tu Carrito de Compras</h2>
                  <p>
                    {totalUnidades} {totalUnidades === 1 ? 'producto seleccionado' : 'productos seleccionados'}
                  </p>
                </div>
                <button
                  type="button"
                  className="checkout_cancel_link"
                  onClick={cancelarPedidoCompleto}
                >
                  Cancelar pedido
                </button>
              </div>

              <div className="checkout_items">
                {carrito.map((item) => (
                  <div key={item.id} className="checkout_item">
                    {item.imagen && (
                      <img
                        src={item.imagen}
                        alt={item.nombre}
                        className="checkout_item__img"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    <div className="checkout_item__info">
                      <strong>{item.nombre}</strong>
                      <span>S/ {Number(item.precio).toFixed(2)} c/u</span>
                      <div className="checkout_qty">
                        <button
                          type="button"
                          onClick={() => cambiarCantidad(item, -1)}
                          aria-label="Disminuir cantidad"
                        >
                          −
                        </button>
                        <span>{item.cantidad || 1}</span>
                        <button
                          type="button"
                          onClick={() => cambiarCantidad(item, 1)}
                          aria-label="Aumentar cantidad"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="checkout_item__right">
                      <strong className="checkout_item__subtotal">
                        S/ {(Number(item.precio) * Number(item.cantidad || 1)).toFixed(2)}
                      </strong>
                      <button
                        type="button"
                        className="checkout_remove_btn"
                        onClick={() => quitarProducto(item.id)}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="checkout_summary_bar">
                <div className="checkout_total_row">
                  <span>Total a Pagar:</span>
                  <strong>S/ {totalPagar.toFixed(2)}</strong>
                </div>

                {!pasoPago && (
                  <div className="checkout_actions_row">
                    <Link to="/" className="boton boton_contorno">
                      ← Elegir más productos
                    </Link>
                    <button
                      type="button"
                      className="boton boton_carrito"
                      onClick={() => setPasoPago(true)}
                    >
                      Ir a Pagar
                    </button>
                  </div>
                )}
              </div>
            </section>

            {pasoPago && (
              <section className="checkout_card checkout_payment_card">
                <div className="checkout_card__header">
                  <h2>Selecciona tu Método de Pago</h2>
                  <button
                    type="button"
                    className="checkout_close_btn"
                    onClick={() => setPasoPago(false)}
                    title="Volver a revisar productos"
                  >
                    ×
                  </button>
                </div>

                <form className="formulario" onSubmit={confirmarPedido}>
                  <div className="campo_grupo">
                    <label className="campo_etiqueta">Fecha de Entrega del Pedido:</label>
                    <input
                      type="date"
                      required
                      className="campo_input"
                      value={fechaEntrega}
                      onChange={(e) => setFechaEntrega(e.target.value)}
                    />
                  </div>

                  <div className="campo_grupo">
                    <label className="campo_etiqueta">Dirección en Puerto Maldonado (o Recojo):</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Jr. León Velarde 420 / Recojo en taller"
                      className="campo_input"
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                    />
                  </div>

                  <div className="checkout_method_tabs">
                    <button
                      type="button"
                      className={metodoPago === 'Yape / Plin' ? 'activo' : ''}
                      onClick={() => setMetodoPago('Yape / Plin')}
                    >
                      Yape / Plin
                    </button>
                    <button
                      type="button"
                      className={metodoPago === 'Tarjeta' ? 'activo' : ''}
                      onClick={() => setMetodoPago('Tarjeta')}
                    >
                      Tarjeta Crédito/Débito
                    </button>
                    {mpHabilitado && (
                      <button
                        type="button"
                        className={metodoPago === 'Mercado Pago' ? 'activo' : ''}
                        onClick={() => setMetodoPago('Mercado Pago')}
                      >
                        Mercado Pago
                      </button>
                    )}
                  </div>

                  {metodoPago === 'Mercado Pago' ? (
                    <p className="checkout_qr_hint">
                      Al confirmar te llevaremos a la página segura de <strong>Mercado Pago</strong>,
                      donde puedes pagar con <strong>Yape</strong> o con tarjeta. El pedido se confirma
                      cuando Mercado Pago aprueba el pago.
                    </p>
                  ) : metodoPago === 'Yape / Plin' ? (
                    <>
                      <p className="checkout_qr_hint">
                        Escanea el QR empresarial o transfiere al <strong>982 345 678</strong>:
                      </p>
                      <div className="checkout_qr_box">
                        <img src={qrUrl} alt="QR Yape Plin Dulce Selva" />
                        <strong>DULCE SELVA E.I.R.L.</strong>
                        <span>RUC: 20608451290 | Yape / Plin: 982 345 678</span>
                      </div>
                      <div className="campo_grupo">
                        <label className="campo_etiqueta">Número de Operación Yape / Plin:</label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. 123456"
                          className="campo_input"
                          value={operacionYape}
                          onChange={(e) => setOperacionYape(e.target.value)}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="formulario_grid">
                      <div className="campo_grupo campo_completo">
                        <label className="campo_etiqueta">Número de Tarjeta:</label>
                        <input
                          type="text"
                          required
                          maxLength="19"
                          placeholder="4557 •••• •••• 1234"
                          className="campo_input"
                          value={datosTarjeta.numero}
                          onChange={(e) =>
                            setDatosTarjeta({ ...datosTarjeta, numero: e.target.value })
                          }
                        />
                      </div>
                      <div className="campo_grupo campo_completo">
                        <label className="campo_etiqueta">Nombre del Titular:</label>
                        <input
                          type="text"
                          required
                          placeholder="Como figura en la tarjeta"
                          className="campo_input"
                          value={datosTarjeta.titular}
                          onChange={(e) =>
                            setDatosTarjeta({ ...datosTarjeta, titular: e.target.value })
                          }
                        />
                      </div>
                      <div className="campo_grupo">
                        <label className="campo_etiqueta">Vencimiento (MM/AA):</label>
                        <input
                          type="text"
                          required
                          maxLength="5"
                          placeholder="08/29"
                          className="campo_input"
                          value={datosTarjeta.vencimiento}
                          onChange={(e) =>
                            setDatosTarjeta({ ...datosTarjeta, vencimiento: e.target.value })
                          }
                        />
                      </div>
                      <div className="campo_grupo">
                        <label className="campo_etiqueta">CVV:</label>
                        <input
                          type="password"
                          required
                          maxLength="4"
                          placeholder="•••"
                          className="campo_input"
                          value={datosTarjeta.cvv}
                          onChange={(e) =>
                            setDatosTarjeta({ ...datosTarjeta, cvv: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={procesando}
                    className="boton boton_carrito boton_completo"
                  >
                    {procesando
                      ? 'Confirmando pago...'
                      : metodoPago === 'Mercado Pago'
                        ? `Ir a pagar S/ ${totalPagar.toFixed(2)} con Mercado Pago`
                        : `Confirmar Pago de S/ ${totalPagar.toFixed(2)}`}
                  </button>

                  <div className="checkout_footer_links">
                    <button
                      type="button"
                      className="checkout_back_btn"
                      onClick={() => setPasoPago(false)}
                    >
                      ← Modificar productos del carrito
                    </button>
                    <button
                      type="button"
                      className="checkout_cancel_link"
                      onClick={cancelarPedidoCompleto}
                    >
                      Cancelar y volver a la tienda
                    </button>
                  </div>
                </form>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
