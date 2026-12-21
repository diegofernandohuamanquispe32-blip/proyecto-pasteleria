import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import connectDB from '../api/connectDB';

// Envía el recibo que se guardó antes de ir a Mercado Pago (solo una vez)
async function enviarReciboPendiente(pedidoId) {
  const guardado = JSON.parse(localStorage.getItem('dulceSelvaReciboPendiente') || 'null');
  if (!guardado || String(guardado.pedido_id) !== String(pedidoId) || !guardado.to_email) return;
  localStorage.removeItem('dulceSelvaReciboPendiente');
  try {
    await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      guardado,
      { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY }
    );
  } catch (err) {
    console.error('No se pudo enviar el recibo:', err);
  }
}

const MENSAJES = {
  verificando: { titulo: 'Verificando tu pago…', texto: 'Estamos confirmando el pago con Mercado Pago.', color: '#7A6A66' },
  approved: { titulo: '¡Pago aprobado!', texto: 'Tu pedido está confirmado. Te enviamos el recibo a tu correo.', color: '#1E6B47' },
  in_process: { titulo: 'Pago en revisión', texto: 'Mercado Pago está revisando tu pago. Te avisaremos cuando se apruebe.', color: '#B86A0A' },
  pending: { titulo: 'Pago pendiente', texto: 'Tu pago aún no se completa. Puedes revisarlo en Mi cuenta.', color: '#B86A0A' },
  rejected: { titulo: 'Pago rechazado', texto: 'El pago no se realizó y el pedido fue cancelado. Puedes intentarlo de nuevo.', color: '#A33A2E' },
  failure: { titulo: 'Pago no completado', texto: 'El pago no se realizó. Puedes intentarlo de nuevo.', color: '#A33A2E' },
  null: { titulo: 'Pago no completado', texto: 'Saliste de Mercado Pago sin pagar. Puedes intentarlo de nuevo.', color: '#A33A2E' },
};

export default function PagoResultado() {
  const [params] = useSearchParams();
  const pagoId = params.get('payment_id') || params.get('collection_id');
  const estadoUrl = params.get('status') || params.get('collection_status') || 'null';
  const tienePago = pagoId && pagoId !== 'null';

  const [estado, setEstado] = useState(tienePago ? 'verificando' : estadoUrl);
  const [pedidoId, setPedidoId] = useState(params.get('external_reference'));

  useEffect(() => {
    if (!tienePago) return;
    let activo = true;
    // El estado real se consulta al backend, que a su vez lo pregunta a Mercado Pago
    connectDB
      .get(`/pagos/estado/${pagoId}`)
      .then(async ({ data }) => {
        if (!activo) return;
        setEstado(data.status);
        if (data.pedidoId) setPedidoId(String(data.pedidoId));
        if (data.status === 'approved') await enviarReciboPendiente(data.pedidoId);
      })
      .catch(() => activo && setEstado(estadoUrl));
    return () => {
      activo = false;
    };
  }, [pagoId, tienePago, estadoUrl]);

  const msg = MENSAJES[estado] || MENSAJES.pending;

  return (
    <div style={{ minHeight: '100vh', background: '#F4EFE9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '40px 32px', maxWidth: 460, width: '100%', textAlign: 'center', boxShadow: '0 6px 24px rgba(62,36,32,0.10)' }}>
        <div style={{ fontFamily: 'Georgia, serif', fontSize: 26, color: '#3E2420', marginBottom: 20 }}>dulce selva</div>
        <h1 style={{ color: msg.color, fontSize: 26, margin: '0 0 10px' }}>{msg.titulo}</h1>
        <p style={{ color: '#5E504C', lineHeight: 1.6, margin: '0 0 8px' }}>{msg.texto}</p>
        {pedidoId && pedidoId !== 'null' && (
          <p style={{ color: '#9A8A85', fontSize: 14, margin: '0 0 24px' }}>Pedido N.° {pedidoId}</p>
        )}
        <Link
          to="/"
          style={{ display: 'inline-block', background: '#3E2420', color: '#fff', padding: '12px 28px', borderRadius: 30, textDecoration: 'none', fontWeight: 'bold', letterSpacing: 1 }}
        >
          VOLVER A LA TIENDA
        </Link>
      </div>
    </div>
  );
}
