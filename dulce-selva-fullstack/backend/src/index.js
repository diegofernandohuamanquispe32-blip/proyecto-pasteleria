require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const crypto = require('crypto');

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // Render guarda la clave en una sola línea: se convierten los \n en saltos reales
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  }),
});
const prisma = new PrismaClient();
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');
const mpCliente = process.env.MP_ACCESS_TOKEN
  ? new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN })
  : null;
async function enviarAGoogleSheets(payload) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('Error enviando a Google Sheets:', err.message);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => {
  res.send('API de Dulce Selva funcionando. La tienda está en http://localhost:5173');
});

app.get('/api/productos', async (req, res) => {
  try {
    const productos = await prisma.producto.findMany({
      orderBy: { id: 'asc' },
    });
    res.json(productos);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

app.post('/api/productos', async (req, res) => {
  try {
    const { nombre, categoria, precio, stock, descripcion, imagen, destacado } = req.body;
    const nuevo = await prisma.producto.create({
      data: {
        nombre,
        categoria,
        precio: parseFloat(precio),
        stock: parseInt(stock, 10),
        descripcion: descripcion || '',
        imagen: imagen || '/imagen/tortas-finas/torta-fresas.jpg',
        destacado: Boolean(destacado),
      },
    });
    res.status(201).json(nuevo);
  } catch (error) {
    res.status(400).json({ error: 'No se pudo crear el producto' });
  }
});

app.put('/api/productos/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { nombre, categoria, precio, stock, descripcion, imagen, destacado } = req.body;
    const actualizado = await prisma.producto.update({
      where: { id },
      data: {
        ...(nombre !== undefined && { nombre }),
        ...(categoria !== undefined && { categoria }),
        ...(precio !== undefined && { precio: parseFloat(precio) }),
        ...(stock !== undefined && { stock: parseInt(stock, 10) }),
        ...(descripcion !== undefined && { descripcion }),
        ...(imagen !== undefined && { imagen }),
        ...(destacado !== undefined && { destacado: Boolean(destacado) }),
      },
    });
    res.json(actualizado);
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar el producto' });
  }
});

app.patch('/api/productos/:id/stock', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { stock } = req.body;
    const actualizado = await prisma.producto.update({
      where: { id },
      data: { stock: parseInt(stock, 10) },
    });
    res.json(actualizado);
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar stock' });
  }
});

app.delete('/api/productos/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.producto.delete({ where: { id } });
    res.json({ mensaje: 'Producto eliminado' });
  } catch (error) {
    res.status(400).json({ error: 'No se puede eliminar un producto que ya tiene pedidos asociados' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { nombre, apellido, celular, email, pass, rol } = req.body;
    const existe = await prisma.usuario.findUnique({ where: { email } });
    if (existe) {
      return res.status(400).json({ error: 'Este correo ya está registrado' });
    }
    const rolAsignado =
      rol === 'ADMIN' || email === 'admin@dulceselva.com' ? 'ADMIN' : 'CLIENTE';

    const usuario = await prisma.usuario.create({
      data: {
        nombre,
        apellido: apellido || '',
        celular: celular || '',
        email,
        pass,
        rol: rolAsignado,
      },
    });
    res.status(201).json(usuario);
  } catch (error) {
    res.status(400).json({ error: 'Error al registrar usuario' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, pass } = req.body;

    if (email === 'admin@dulceselva.com' && pass === 'admin123') {
      return res.json({
        id: 0,
        nombre: 'Administrador',
        apellido: 'Dulce Selva',
        celular: '982345678',
        email: 'admin@dulceselva.com',
        rol: 'ADMIN',
      });
    }

    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario || usuario.pass !== pass) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }
    res.json({
      ...usuario,
      rol: usuario.rol || (usuario.email === 'admin@dulceselva.com' ? 'ADMIN' : 'CLIENTE'),
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});
// Ingreso con Google (Firebase): Google confirma quién es la persona
// y aquí buscamos o creamos su usuario en la base de datos
app.post('/api/auth/firebase', async (req, res) => {
  try {
    const { idToken } = req.body;

    // 1. Verificar con Google que el token es real y no venció
    const datos = await getAuth().verifyIdToken(idToken);
    const email = datos.email.toLowerCase();

    // 2. ¿Ya entró antes con Google? Lo buscamos por su identificador de Google
    let usuario = await prisma.usuario.findUnique({ where: { firebaseUid: datos.uid } });

    if (!usuario) {
      // 3. ¿Ya tenía cuenta con ese correo? (registrada con correo y contraseña)
      const existente = await prisma.usuario.findUnique({ where: { email } });

      if (existente) {
        // Solo se vincula si Google confirma que el correo es suyo
        if (!datos.email_verified) {
          return res.status(403).json({ error: 'Verifica tu correo antes de vincular tu cuenta' });
        }
        usuario = await prisma.usuario.update({
          where: { id: existente.id },
          data: { firebaseUid: datos.uid },
        });
      } else {
        // 4. Es nuevo: lo creamos como CLIENTE con los datos de Google
        const partes = (datos.name || 'Cliente').trim().split(' ');
        usuario = await prisma.usuario.create({
          data: {
            nombre: partes[0],
            apellido: partes.slice(1).join(' '),
            celular: '',
            email,
            pass: crypto.randomBytes(32).toString('hex'), // no se usa: la contraseña la maneja Google
            rol: 'CLIENTE',
            firebaseUid: datos.uid,
          },
        });
      }
    }

    // 5. Respondemos con el usuario, pero SIN la contraseña
    const { pass, firebaseUid, ...publico } = usuario;
    res.json(publico);
  } catch (error) {
    console.error('Error en /api/auth/firebase:', error.message);
    res.status(401).json({ error: 'No se pudo verificar la cuenta de Google' });
  }
});
app.get('/api/clientes', async (req, res) => {
  try {
    const clientes = await prisma.usuario.findMany({
      include: { _count: { select: { pedidos: true, reservas: true } } },
      orderBy: { id: 'desc' },
    });
    res.json(clientes);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

app.patch('/api/usuarios/:id/rol', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rol } = req.body;
    const actualizado = await prisma.usuario.update({
      where: { id },
      data: { rol },
    });
    res.json(actualizado);
  } catch (error) {
    res.status(400).json({ error: 'Error al cambiar el rol' });
  }
});

app.get('/api/pedidos', async (req, res) => {
  try {
    const { email } = req.query;
    const where = email ? { emailUsuario: email } : {};
    const pedidos = await prisma.pedido.findMany({
      where,
      include: {
        productos: {
          include: { producto: true },
        },
      },
      orderBy: { id: 'desc' },
    });
    res.json(pedidos);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener pedidos' });
  }
});

app.post('/api/pedidos', async (req, res) => {
  try {
    const { fechaEntrega, metodoPago, total, emailUsuario, nombreCliente, usuarioId, items } = req.body;

    const nuevoPedido = await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const prod = await tx.producto.findUnique({ where: { id: item.id } });
        const cant = item.cantidad || 1;
        if (!prod || prod.stock < cant) {
          throw new Error(`Stock insuficiente para ${item.nombre}`);
        }
        await tx.producto.update({
          where: { id: item.id },
          data: { stock: prod.stock - cant },
        });
      }

      return await tx.pedido.create({
        data: {
          fechaEntrega,
          metodoPago,
          total: parseFloat(total),
          emailUsuario,
          nombreCliente,
          usuarioId: usuarioId || null,
          productos: {
            create: items.map((item) => ({
              productoId: item.id,
              cantidad: item.cantidad || 1,
              precio: parseFloat(item.precio),
            })),
          },
        },
        include: { productos: { include: { producto: true } } },
      });
    });

    res.status(201).json(nuevoPedido);
  } catch (error) {
    res.status(400).json({ error: error.message || 'Error al registrar el pedido' });
  }
});

app.patch('/api/pedidos/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { estado, fechaEntrega } = req.body;

    const pedidoActualizado = await prisma.$transaction(async (tx) => {
      const actual = await tx.pedido.findUnique({
        where: { id },
        include: { productos: true },
      });

      if (estado === 'Cancelado' && actual.estado !== 'Cancelado') {
        for (const det of actual.productos) {
          await tx.producto.update({
            where: { id: det.productoId },
            data: { stock: { increment: det.cantidad } },
          });
        }
      }

      return await tx.pedido.update({
        where: { id },
        data: {
          ...(estado && { estado }),
          ...(fechaEntrega && { fechaEntrega }),
        },
        include: { productos: { include: { producto: true } } },
      });
    });

    res.json(pedidoActualizado);
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar el pedido' });
  }
});

app.get('/api/reservas', async (req, res) => {
  try {
    const { email } = req.query;
    const where = email ? { emailUsuario: email } : {};
    const reservas = await prisma.reserva.findMany({
      where,
      orderBy: { id: 'desc' },
    });
    res.json(reservas);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener reservas' });
  }
});

app.post('/api/reservas', async (req, res) => {
  try {
    const { nombre, telefono, fechaEntrega, detalle, usuarioId } = req.body;

    // Solo se puede reservar con una cuenta: el usuario debe existir
    const usuario = usuarioId
      ? await prisma.usuario.findUnique({ where: { id: Number(usuarioId) } })
      : null;
    if (!usuario) {
      return res.status(401).json({ error: 'Para hacer una reserva primero debes iniciar sesión.' });
    }

    const reserva = await prisma.reserva.create({
      data: {
        nombre,
        telefono,
        fechaEntrega,
        detalle,
        emailUsuario: usuario.email,
        usuarioId: usuario.id,
      },
    });
    res.status(201).json(reserva);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear la reserva' });
  }
});

app.patch('/api/reservas/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { estado } = req.body;
    const actualizada = await prisma.reserva.update({
      where: { id },
      data: { estado },
    });
    res.json(actualizada);
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar la reserva' });
  }
});
app.delete('/api/usuarios/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const usuario = await prisma.usuario.findUnique({ where: { id } });

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (usuario.email === 'admin@dulceselva.com') {
      return res.status(400).json({ error: 'No se puede eliminar la cuenta principal del sistema' });
    }

    await prisma.$transaction([
      prisma.pedido.updateMany({
        where: { usuarioId: id },
        data: { usuarioId: null },
      }),
      prisma.reserva.updateMany({
        where: { usuarioId: id },
        data: { usuarioId: null },
      }),
      prisma.usuario.delete({
        where: { id },
      }),
    ]);

    res.json({ mensaje: 'Cuenta eliminada correctamente' });
  } catch (error) {
    res.status(400).json({ error: 'No se pudo eliminar la cuenta' });
  }
});

async function actualizarPagoPedido(pedidoId, pago) {
  const actual = await prisma.pedido.findUnique({
    where: { id: pedidoId },
    include: { productos: true },
  });
  if (!actual) return null;

  const textos = {
    approved: 'aprobado',
    rejected: 'rechazado',
    cancelled: 'cancelado',
    in_process: 'en proceso',
    pending: 'pendiente',
  };
  const metodoPago = `Mercado Pago (${textos[pago.status] || pago.status} · pago ${pago.id})`;
  const fallido = pago.status === 'rejected' || pago.status === 'cancelled';

  return prisma.$transaction(async (tx) => {
    // Si el pago falló, el pedido se cancela y el stock vuelve a la vitrina
    if (fallido && actual.estado !== 'Cancelado') {
      for (const det of actual.productos) {
        await tx.producto.update({
          where: { id: det.productoId },
          data: { stock: { increment: det.cantidad } },
        });
      }
    }
    return tx.pedido.update({
      where: { id: pedidoId },
      data: { metodoPago, ...(fallido && { estado: 'Cancelado' }) },
    });
  });
}

// 1) Crea el cobro en Mercado Pago y devuelve el enlace de pago
app.post('/api/pagos/crear', async (req, res) => {
  if (!mpCliente) {
    return res.status(503).json({ error: 'Mercado Pago no está configurado en el servidor' });
  }
  try {
    const pedidoId = parseInt(req.body.pedidoId, 10);
    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: { productos: { include: { producto: true } } },
    });
    if (!pedido) return res.status(404).json({ error: 'El pedido no existe' });

    const frontend = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
    const api = (process.env.API_URL || '').replace(/\/$/, '');

    const body = {
      // Los precios salen de la base de datos, no del navegador
      items: pedido.productos.map((d) => ({
        id: String(d.productoId),
        title: d.producto.nombre,
        quantity: d.cantidad,
        unit_price: Number(d.producto.precio),
        currency_id: 'PEN',
      })),
      payer: { email: pedido.emailUsuario },
      external_reference: String(pedido.id),
      back_urls: {
        success: `${frontend}/pago-resultado`,
        failure: `${frontend}/pago-resultado`,
        pending: `${frontend}/pago-resultado`,
      },
      auto_return: 'approved',
      statement_descriptor: 'DULCE SELVA',
    };
    if (api) body.notification_url = `${api}/api/pagos/webhook`;

    const preferencia = await new Preference(mpCliente).create({ body });
    const esPrueba = process.env.MP_ACCESS_TOKEN.startsWith('TEST-');
    const url = esPrueba
      ? preferencia.sandbox_init_point || preferencia.init_point
      : preferencia.init_point;

    res.json({ url, preferenciaId: preferencia.id });
  } catch (error) {
    console.error('Error creando el pago en Mercado Pago:', error.message);
    res.status(500).json({ error: 'No se pudo iniciar el pago con Mercado Pago' });
  }
});

// 2) Mercado Pago avisa aquí cuando cambia el estado de un pago (webhook)
app.post('/api/pagos/webhook', async (req, res) => {
  res.sendStatus(200); // se responde de inmediato para que Mercado Pago no reintente
  if (!mpCliente) return;
  try {
    const tipo = req.body?.type || req.query.type || req.query.topic;
    const pagoId = req.body?.data?.id || req.query['data.id'] || req.query.id;
    if (tipo !== 'payment' || !pagoId) return;

    const pago = await new Payment(mpCliente).get({ id: pagoId });
    const pedidoId = parseInt(pago.external_reference, 10);
    if (pedidoId) await actualizarPagoPedido(pedidoId, pago);
  } catch (error) {
    console.error('Error en el webhook de Mercado Pago:', error.message);
  }
});

// 3) La tienda consulta el estado real del pago al volver de Mercado Pago
app.get('/api/pagos/estado/:pagoId', async (req, res) => {
  if (!mpCliente) {
    return res.status(503).json({ error: 'Mercado Pago no está configurado en el servidor' });
  }
  try {
    const pago = await new Payment(mpCliente).get({ id: req.params.pagoId });
    const pedidoId = parseInt(pago.external_reference, 10) || null;
    if (pedidoId) await actualizarPagoPedido(pedidoId, pago);
    res.json({ status: pago.status, pedidoId, monto: pago.transaction_amount });
  } catch (error) {
    console.error('Error consultando el pago:', error.message);
    res.status(400).json({ error: 'No se pudo verificar el pago' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor Dulce Selva corriendo en http://localhost:${PORT}`);
});
process.stdin.resume();
