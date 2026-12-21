import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import connectDB from '../api/connectDB';
import { loginConGoogle, recuperarContrasena } from '../services/authService';

const RESPALDO_FOTOS = {
  tortas: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80',
  tartas: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=900&q=80',
  cupcakes: 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=900&q=80',
  frios: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=900&q=80',
  equipo: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1200&q=80',
  taller1: 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?auto=format&fit=crop&w=700&q=80',
  taller2: 'https://images.unsplash.com/photo-1607478900766-efe13248b125?auto=format&fit=crop&w=700&q=80',
  taller3: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=700&q=80',
};

const SABORES_BASE = [
  'Fresas',
  'Chocolate',
  'Velvet',
  'Lúcuma',
  'Maracuyá',
  'Limón',
  'Manzana',
  'Frutos Rojos',
  'Tres Leches',
];

function obtenerRespaldoPorCategoria(cat = '') {
  const texto = cat.toLowerCase();
  if (texto.includes('pais') || texto.includes('tarta')) return RESPALDO_FOTOS.tartas;
  if (texto.includes('cupcake') || texto.includes('bocadito')) return RESPALDO_FOTOS.cupcakes;
  if (texto.includes('frío') || texto.includes('frio')) return RESPALDO_FOTOS.frios;
  return RESPALDO_FOTOS.tortas;
}

export default function Catalogo() {
  const contexto = useCart() || {};
  const carrito = contexto.carrito || [];
  const agregarAlCarrito = contexto.agregarAlCarrito;
  const usuario =
    contexto.usuario || JSON.parse(localStorage.getItem('dulceSelvaUser') || 'null');
  const navigate = useNavigate();

  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todos');
  const [orden, setOrden] = useState('populares');
  const [vistaActual, setVistaActual] = useState('inicio');
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [drawerCarrito, setDrawerCarrito] = useState(false);
  const [campanaActiva, setCampanaActiva] = useState(null);
  const [categoriaExplorador, setCategoriaExplorador] = useState('');
  const [saborSeleccionado, setSaborSeleccionado] = useState('');
  const [opcionElegida, setOpcionElegida] = useState('');
  const [precioMaximoPromo, setPrecioMaximoPromo] = useState(600);
  const [articuloActivo, setArticuloActivo] = useState(null);
  const [infoModal, setInfoModal] = useState(null);

  const [modalAuth, setModalAuth] = useState(false);
  const [modoAuth, setModoAuth] = useState('login');
  const [verPass, setVerPass] = useState(false);
  const [recordar, setRecordar] = useState(true);
  const [errorAuth, setErrorAuth] = useState('');
  const [cargandoAuth, setCargandoAuth] = useState(false);
  const [formAuth, setFormAuth] = useState({
    nombre: '',
    apellido: '',
    celular: '',
    email: '',
    pass: '',
  });

  const [reserva, setReserva] = useState({
    nombreCliente: '',
    telefono: '',
    fechaEntrega: '',
    descripcion: '',
  });

  useEffect(() => {
    connectDB
      .get('/productos')
      .then((res) => setProductos(res.data || []))
      .catch((err) => console.error('Error cargando productos:', err));
  }, []);

  const totalItems = carrito.reduce((acc, item) => acc + Number(item.cantidad || 1), 0);
  const totalParcialCarrito = carrito.reduce(
    (acc, item) => acc + Number(item.precio) * Number(item.cantidad || 1),
    0
  );

  const categoriasDisponibles = [
    'Todos',
    ...Array.from(new Set(productos.map((p) => p.categoria).filter(Boolean))),
  ];

  const categoriasSinTodos = categoriasDisponibles.filter((cat) => cat !== 'Todos');

  const productosFiltrados = productos
    .filter((p) => categoria === 'Todos' || p.categoria === categoria)
    .filter((p) => p.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    .sort((a, b) => {
      if (orden === 'menor') return Number(a.precio) - Number(b.precio);
      if (orden === 'mayor') return Number(b.precio) - Number(a.precio);
      return 0;
    });

  const categoriasVisuales = categoriasSinTodos.slice(0, 4).map((cat) => {
    const prodEjemplo = productos.find((p) => p.categoria === cat && p.imagen);
    return {
      nombre: cat,
      imagen: prodEjemplo?.imagen || obtenerRespaldoPorCategoria(cat),
      respaldo: obtenerRespaldoPorCategoria(cat),
    };
  });

  const fotoHero =
    productos.find((p) => p.destacado && p.imagen)?.imagen ||
    productos[0]?.imagen ||
    RESPALDO_FOTOS.tortas;

  const fotoEnamorados =
    productos.find((p) => p.nombre.toLowerCase().includes('fresa'))?.imagen ||
    RESPALDO_FOTOS.tortas;
  const fotoMatrimonio =
    productos.find(
      (p) =>
        p.nombre.toLowerCase().includes('velvet') ||
        p.nombre.toLowerCase().includes('chocolate')
    )?.imagen || RESPALDO_FOTOS.tortas;
  const fotoAmistad =
    productos.find(
      (p) =>
        p.nombre.toLowerCase().includes('lúcuma') ||
        p.nombre.toLowerCase().includes('cheesecake')
    )?.imagen || RESPALDO_FOTOS.frios;

  const campanasEventos = [
    {
      id: 'enamorados',
      etiqueta: 'Colección Romántica',
      titulo: 'Enamorados y Aniversarios',
      subtitulo: 'Tortas corazón con fresas y dedicatoria',
      boton: 'RESERVAR TORTA',
      imagen: fotoEnamorados,
      tema: 'rosa',
      sabores: ['Fresas con Chantilly', 'Red Velvet', 'Chocolate Bitter', 'Frutos Rojos'],
      opciones: [
        {
          id: 'ena-1',
          nombre: 'Torta Corazón Velvet & Fresas',
          detalle: '12 porciones · Bizcocho red velvet, crema de queso y dedicatoria en chocolate',
          precioNum: 95,
          precio: 'S/ 95.00',
          imagen: fotoEnamorados,
        },
        {
          id: 'ena-2',
          nombre: 'Box Romántico Cacao Amazónico',
          detalle: 'Mini torta de chocolate bitter + 6 trufas artesanales + tarjeta personalizada',
          precioNum: 68,
          precio: 'S/ 68.00',
          imagen: fotoMatrimonio,
        },
        {
          id: 'ena-3',
          nombre: 'Torta Fresas con Chantilly Especial',
          detalle: '16 porciones · Relleno doble de fresas frescas y mensaje personalizado',
          precioNum: 88,
          precio: 'S/ 88.00',
          imagen: fotoEnamorados,
        },
      ],
    },
    {
      id: 'matrimonio',
      etiqueta: 'Bodas & Recepciones',
      titulo: 'Bodas y Matrimonios',
      subtitulo: 'Diseños de 2 y 3 pisos bajo pedido',
      boton: 'COTIZAR EVENTO',
      imagen: fotoMatrimonio,
      tema: 'crema',
      sabores: ['Vainilla & Buttercream', 'Cacao Madre de Dios', 'Frutos del Bosque', 'Novia Tradicional'],
      opciones: [
        {
          id: 'bod-1',
          nombre: 'Torta Nupcial Clásica 2 Pisos',
          detalle: '45 porciones · Cobertura buttercream suizo, flores naturales y relleno a elección',
          precioNum: 320,
          precio: 'S/ 320.00',
          imagen: fotoMatrimonio,
        },
        {
          id: 'bod-2',
          nombre: 'Torta Imperial 3 Pisos + Mesa Dulce',
          detalle: '80 porciones · Torta principal + 40 bocaditos finos surtidos para invitados',
          precioNum: 540,
          precio: 'S/ 540.00',
          imagen: fotoEnamorados,
        },
        {
          id: 'bod-3',
          nombre: 'Torta Íntima Civil (1 Piso Alto)',
          detalle: '25 porciones · Acabado semi-naked con frutos rojos y cacao de Madre de Dios',
          precioNum: 165,
          precio: 'S/ 165.00',
          imagen: fotoMatrimonio,
        },
      ],
    },
    {
      id: 'amistad',
      etiqueta: 'Celebraciones & Compartir',
      titulo: 'Amistad y Cumpleaños',
      subtitulo: 'Postres para compartir o recoger en tienda',
      boton: 'VER OPCIONES',
      imagen: fotoAmistad,
      tema: 'verde',
      sabores: ['Lúcuma & Manjar', 'Maracuyá', 'Doble Fudge', 'Limón & Merengue'],
      opciones: [
        {
          id: 'ami-1',
          nombre: 'Pack Cumpleaños Dulce Selva',
          detalle: 'Torta de Lúcuma o Chocolate (16 porc.) + vela bengala + topper Feliz Cumpleaños',
          precioNum: 92,
          precio: 'S/ 92.00',
          imagen: fotoAmistad,
        },
        {
          id: 'ami-2',
          nombre: 'Box Degustación Amigos (12 unid.)',
          detalle: '4 mini pies de limón, 4 cupcakes decorados y 4 shots de cheesecake de maracuyá',
          precioNum: 64,
          precio: 'S/ 64.00',
          imagen: RESPALDO_FOTOS.cupcakes,
        },
        {
          id: 'ami-3',
          nombre: 'Torta Drip Chocolate & Trufas',
          detalle: '20 porciones · Doble fudge artesanal con decoración festiva personalizada',
          precioNum: 98,
          precio: 'S/ 98.00',
          imagen: fotoMatrimonio,
        },
      ],
    },
  ];

  const articulosBlog = [
    {
      id: 'amor',
      categoria: 'COLECCIÓN ROMÁNTICA',
      fecha: 'Edición Especial · Puerto Maldonado',
      titulo: 'Dulce Amor: Novedades para celebrar en pareja',
      resumen: 'Combinaciones de cacao amazónico, frutos rojos y dedicatorias escritas a mano.',
      introduccion:
        'Las fechas especiales en pareja merecen un detalle elaborado desde cero. En nuestro taller de Puerto Maldonado combinamos cacao fino de Madre de Dios con fresas frescas y cremas ligeras pensadas para compartir.',
      puntos: [
        'Torta Corazón Velvet & Fresas con dedicatoria escrita a mano en chocolate blanco.',
        'Boxes románticos con trufas rellenas de ganache de maracuyá y cacao al 60 %.',
        'Entregas programadas a domicilio en todo Puerto Maldonado o recojo directo en taller.',
      ],
      cierre:
        'Cada pedido de esta colección incluye tarjeta personalizada sin costo adicional y puede reservarse con 24 horas de anticipación.',
      imagen: fotoEnamorados,
    },
    {
      id: 'bodas',
      categoria: 'GUÍA DE EVENTOS',
      fecha: 'Atelier Nupcial · Dulce Selva',
      titulo: 'Cómo elegir tu torta de matrimonio en clima cálido',
      resumen: 'Rellenos estables, ganache artesanal y porciones ideales para tu recepción.',
      introduccion:
        'Organizar una boda o recepción en la Amazonía requiere elegir coberturas y rellenos que mantengan su textura, altura y frescura durante toda la celebración.',
      puntos: [
        'Buttercream suizo y ganache semiamargo de alta estabilidad frente a temperaturas cálidas.',
        'Bizcochos húmedos de vainilla natural, cacao amazónico o naranja con frutos secos.',
        'Asesoría personalizada en cálculo de porciones desde ceremonias íntimas (25 porc.) hasta recepciones de 80 invitados.',
      ],
      cierre:
        'Recomendamos agendar tu cotización con al menos 48 horas a una semana de anticipación para definir flores naturales, paleta de colores y mesa de bocaditos.',
      imagen: fotoMatrimonio,
    },
    {
      id: 'amistad',
      categoria: 'COMPARTIR & CELEBRAR',
      fecha: 'Temporada de Reuniones · Madre de Dios',
      titulo: 'Mesas dulces para compartir entre amigos',
      resumen: 'Ideas para combinar tartas, bocaditos y postres fríos en reuniones y cumpleaños.',
      introduccion:
        'Cuando se trata de celebrar un cumpleaños entre amigos o una reunión en oficina, los formatos individuales y surtidos facilitan servir sin complicaciones y permiten probar varios sabores.',
      puntos: [
        'Mini pies de limón y maracuyá con base crocante recién horneada.',
        'Cupcakes decorados en sabores variados: red velvet, chocolate y vainilla.',
        'Postres fríos en presentación lista para servir: cheesecake de maracuyá y panna cotta de frutos rojos.',
      ],
      cierre:
        'Puedes armar tu propio surtido combinando productos de vitrina o reservar un pack cerrado con vela bengala y topper conmemorativo.',
      imagen: fotoAmistad,
    },
  ];

  const quitarItemDrawer = (id) => {
    if (typeof contexto.eliminarDelCarrito === 'function') {
      contexto.eliminarDelCarrito(id);
    } else if (typeof contexto.quitarDelCarrito === 'function') {
      contexto.quitarDelCarrito(id);
    } else if (typeof contexto.setCarrito === 'function') {
      contexto.setCarrito(carrito.filter((item) => item.id !== id));
    }
  };

  const cambiarCantidadDrawer = (item, delta) => {
    const actual = Number(item.cantidad || 1);
    const nueva = actual + delta;
    const stockMax = Number(item.stock ?? 99);

    if (nueva <= 0) {
      quitarItemDrawer(item.id);
      return;
    }

    if (delta > 0 && actual >= stockMax) {
      alert(`Solo hay ${stockMax} unidades disponibles de ${item.nombre}`);
      return;
    }

    if (typeof contexto.actualizarCantidad === 'function') {
      contexto.actualizarCantidad(item.id, nueva);
      return;
    }

    if (typeof contexto.cambiarCantidad === 'function') {
      contexto.cambiarCantidad(item.id, nueva);
      return;
    }

    if (typeof contexto.setCarrito === 'function') {
      contexto.setCarrito(
        carrito.map((p) => (p.id === item.id ? { ...p, cantidad: nueva } : p))
      );
      return;
    }

    if (delta > 0 && typeof agregarAlCarrito === 'function') {
      agregarAlCarrito(item);
    }
  };

  const seleccionarCategoriaYDesplazar = (cat) => {
    setMenuAbierto(false);
    setArticuloActivo(null);
    setSaborSeleccionado('');

    if (vistaActual === 'explorador') {
      if (cat === 'Todos') {
        abrirSeccionInicio('catalogo');
        return;
      }
      setCampanaActiva(null);
      setCategoriaExplorador(cat);
      setReserva((prev) => ({
        ...prev,
        nombreCliente: prev.nombreCliente || usuario?.nombre || '',
        telefono: prev.telefono || usuario?.celular || '',
        descripcion: `Pedido especial categoría ${cat}: `,
      }));
      return;
    }

    setVistaActual('inicio');
    setCampanaActiva(null);
    setCategoria(cat);
    setTimeout(() => {
      const el = document.getElementById('catalogo');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const abrirCategoriaEnExplorador = (cat) => {
    setMenuAbierto(false);
    setArticuloActivo(null);
    setCampanaActiva(null);
    setCategoriaExplorador(cat);
    setSaborSeleccionado('');
    setPrecioMaximoPromo(600);
    setVistaActual('explorador');
    setReserva((prev) => ({
      ...prev,
      nombreCliente: prev.nombreCliente || usuario?.nombre || '',
      telefono: prev.telefono || usuario?.celular || '',
      descripcion: `Pedido personalizado en ${cat}: `,
    }));
  };

  const abrirSeccionInicio = (ancla) => {
    setVistaActual('inicio');
    setCampanaActiva(null);
    setCategoriaExplorador('');
    setSaborSeleccionado('');
    setArticuloActivo(null);
    setMenuAbierto(false);
    setTimeout(() => {
      if (!ancla) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(ancla);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const abrirCatalogoTematico = (campana) => {
    const primera = campana.opciones[0];
    setMenuAbierto(false);
    setArticuloActivo(null);
    setCategoriaExplorador('');
    setSaborSeleccionado('');
    setCampanaActiva(campana);
    setVistaActual('explorador');
    setPrecioMaximoPromo(600);
    setOpcionElegida(primera.id);
    setReserva((prev) => ({
      ...prev,
      nombreCliente: prev.nombreCliente || usuario?.nombre || '',
      telefono: prev.telefono || usuario?.celular || '',
      descripcion: `${campana.titulo} — ${primera.nombre} (${primera.precio}): `,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSaborExplorador = (sabor) => {
    const nuevoSabor = saborSeleccionado === sabor ? '' : sabor;
    setSaborSeleccionado(nuevoSabor);

    if (nuevoSabor) {
      setReserva((prev) => {
        const base = campanaActiva
          ? `${campanaActiva.titulo} (Sabor: ${nuevoSabor}): `
          : categoriaExplorador
            ? `${categoriaExplorador} (Sabor: ${nuevoSabor}): `
            : `Pedido con sabor ${nuevoSabor}: `;
        return {
          ...prev,
          descripcion: base,
        };
      });
    }
  };

  const abrirArticuloBlog = (articulo) => {
    setMenuAbierto(false);
    setCampanaActiva(null);
    setCategoriaExplorador('');
    setArticuloActivo(articulo);
    setVistaActual('articulo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const elegirOpcionTematica = (campana, opcion) => {
    setOpcionElegida(opcion.id);
    setReserva((prev) => ({
      ...prev,
      descripcion: `${campana.titulo} — ${opcion.nombre} (${opcion.precio})${
        saborSeleccionado ? ` [Sabor: ${saborSeleccionado}]` : ''
      }: `,
    }));
  };

  const enviarReserva = async (e) => {
    e.preventDefault();

    // Para reservar hay que iniciar sesión: así la reserva queda en "Mi cuenta"
    if (!usuario?.id) {
      alert('Para hacer una reserva primero debes iniciar sesión o crear una cuenta.');
      setModoAuth('login');
      setErrorAuth('');
      setModalAuth(true);
      return;
    }

    try {
      await connectDB.post('/reservas', {
        ...reserva,
        nombre: reserva.nombreCliente,
        detalle: reserva.descripcion,
        emailUsuario: usuario.email,
        usuarioId: Number(usuario.id),
      });
      alert('¡Solicitud de reserva enviada! Te confirmaremos por WhatsApp en breve.');
      setReserva({ nombreCliente: '', telefono: '', fechaEntrega: '', descripcion: '' });
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo enviar la reserva. Verifica que el backend esté activo.');
    }
  };

  const manejarSubmitAuth = async (e) => {
    e.preventDefault();
    setErrorAuth('');
    setCargandoAuth(true);
    try {
      const endpoint = modoAuth === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        modoAuth === 'login'
          ? { email: formAuth.email.trim().toLowerCase(), pass: formAuth.pass }
          : { ...formAuth, email: formAuth.email.trim().toLowerCase() };

      const res = await connectDB.post(endpoint, payload);
      const userData = res.data;

      localStorage.setItem('dulceSelvaUser', JSON.stringify(userData));
      if (typeof contexto.setUsuario === 'function') {
        contexto.setUsuario(userData);
      }

      setModalAuth(false);
      setFormAuth({ nombre: '', apellido: '', celular: '', email: '', pass: '' });

      if (modoAuth === 'register') {
        alert(`¡Bienvenido(a), ${userData.nombre} ${userData.apellido || ''}! Tu cuenta en Dulce Selva fue creada con éxito.`);
      }

      if (userData.rol === 'ADMIN') {
        navigate('/admin');
      }
    } catch (err) {
      if (!err.response) {
        setErrorAuth('No hay conexión con el servidor. Inicia el backend (npm run dev en la carpeta backend).');
      } else {
        setErrorAuth(err.response.data?.error || 'Verifica tus datos e intenta nuevamente.');
      }
    } finally {
      setCargandoAuth(false);
    }
  };

  // Ingreso con Google desde la ventana de la página principal
  const manejarGoogleCatalogo = async () => {
    setErrorAuth('');
    setCargandoAuth(true);
    try {
      const cred = await loginConGoogle();
      const idToken = await cred.user.getIdToken();
      const res = await connectDB.post('/auth/firebase', { idToken });
      const userData = res.data;

      localStorage.setItem('dulceSelvaUser', JSON.stringify(userData));
      if (typeof contexto.setUsuario === 'function') {
        contexto.setUsuario(userData);
      }
      setModalAuth(false);

      if (userData.rol === 'ADMIN') {
        navigate('/admin');
      }
    } catch (err) {
      setErrorAuth(err.response?.data?.error || 'No se pudo iniciar sesión con Google.');
    } finally {
      setCargandoAuth(false);
    }
  };
  // Recuperar contraseña desde la ventana de la página principal
  const manejarRecuperarCatalogo = async () => {
    const email = formAuth.email.trim().toLowerCase();
    if (!email) {
      setErrorAuth('Primero escribe tu correo electrónico arriba.');
      return;
    }
    setErrorAuth('');
    setCargandoAuth(true);
    try {
      await recuperarContrasena(email);
      alert('Te enviamos un enlace a tu correo para restablecer tu contraseña. Revisa también Spam.');
    } catch (err) {
      setErrorAuth('No se pudo enviar el correo de recuperación. Verifica el correo.');
    } finally {
      setCargandoAuth(false);
    }
  };
  const saboresDisponiblesExplorador = campanaActiva
    ? campanaActiva.sabores
    : SABORES_BASE;

  const palabraClaveSabor = saborSeleccionado
    .toLowerCase()
    .split(' ')[0]
    .replace('fresas', 'fresa');

  const opcionesCampanaFiltradas = campanaActiva
    ? campanaActiva.opciones.filter((op) => {
        const cumplePrecio = op.precioNum <= precioMaximoPromo;
        if (!saborSeleccionado) return cumplePrecio;
        const texto = `${op.nombre} ${op.detalle}`.toLowerCase();
        return cumplePrecio && texto.includes(palabraClaveSabor);
      })
    : [];

  const productosCategoriaFiltrados = categoriaExplorador
    ? productos.filter((p) => {
        const mismaCat = p.categoria === categoriaExplorador;
        const cumplePrecio = Number(p.precio) <= precioMaximoPromo;
        if (!saborSeleccionado) return mismaCat && cumplePrecio;
        const texto = `${p.nombre} ${p.descripcion || ''}`.toLowerCase();
        return mismaCat && cumplePrecio && texto.includes(palabraClaveSabor);
      })
    : [];

  return (
    <>
      <div className="barra_promo">
        Envíos en todo Puerto Maldonado • Pedidos personalizados con 24h de anticipación
      </div>

      <header className="boutique_header">
        <div className="boutique_header__top">
          <a
            href="#inicio"
            className="boutique_logo"
            onClick={(e) => {
              e.preventDefault();
              setCategoria('Todos');
              abrirSeccionInicio(null);
            }}
          >
            <span className="boutique_logo__main">dulce selva</span>
            <span className="boutique_logo__sub">PASTELERÍA ARTESANAL · PUERTO MALDONADO</span>
          </a>

          <div className="boutique_search">
            <input
              type="text"
              placeholder="Buscar tortas, pies, postres..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                if (vistaActual !== 'inicio') setVistaActual('inicio');
              }}
            />
            <button
              type="button"
              aria-label="Buscar"
              onClick={() => abrirSeccionInicio('catalogo')}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
              </svg>
            </button>
          </div>

          <div className="boutique_user_bar">
            {usuario ? (
              <Link
                to={usuario.rol === 'ADMIN' ? '/admin' : '/login'}
                className="boutique_icon_action"
              >
                <span className="avatar_inicial">{usuario.nombre.charAt(0).toUpperCase()}</span>
                <span>{usuario.nombre.split(' ')[0]}</span>
              </Link>
            ) : (
              <button
                type="button"
                className="boutique_icon_action boutique_icon_btn"
                onClick={() => {
                  setModoAuth('login');
                  setErrorAuth('');
                  setModalAuth(true);
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c1.8-3.8 5-5.5 8-5.5s6.2 1.7 8 5.5" />
                </svg>
                <span>Cuenta</span>
              </button>
            )}

            <button
              type="button"
              className="boutique_icon_action boutique_icon_btn boutique_icon_action--cart"
              onClick={() => setDrawerCarrito(true)}
            >
              <div className="boutique_cart_badge_wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="18" cy="20" r="1.5" />
                  <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 7H6" />
                </svg>
                {totalItems > 0 && <em className="boutique_cart_count">{totalItems}</em>}
              </div>
              <span>Carrito</span>
            </button>
          </div>
        </div>

        <nav className="boutique_nav">
          <div className="boutique_nav__inner">
            <div
              className="boutique_mega_wrap"
              onMouseEnter={() => setMenuAbierto(true)}
              onMouseLeave={() => setMenuAbierto(false)}
            >
              <button
                type="button"
                className="boutique_cat_pill"
                onClick={() => setMenuAbierto((prev) => !prev)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="14" y2="17" />
                </svg>
                <span>NUESTRAS CATEGORÍAS</span>
              </button>

              {menuAbierto && (
                <div className="boutique_mega_panel">
                  <div className="boutique_mega_col">
                    <span className="boutique_mega_heading">Vitrina Diaria</span>
                    {categoriasDisponibles.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        className={`boutique_mega_link ${
                          (vistaActual === 'explorador' ? categoriaExplorador === cat : categoria === cat)
                            ? 'activo'
                            : ''
                        }`}
                        onClick={() => seleccionarCategoriaYDesplazar(cat)}
                      >
                        <span className="boutique_mega_star">✦</span>
                        <span>{cat}</span>
                      </button>
                    ))}
                  </div>

                  <div className="boutique_mega_col">
                    <span className="boutique_mega_heading">Ocasiones y Eventos</span>
                    {campanasEventos.map((camp) => (
                      <button
                        type="button"
                        key={camp.id}
                        className={`boutique_mega_link ${campanaActiva?.id === camp.id ? 'activo' : ''}`}
                        onClick={() => abrirCatalogoTematico(camp)}
                      >
                        <span className="boutique_mega_star">✦</span>
                        <span>{camp.titulo}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="boutique_nav_links">
              <button
                type="button"
                className={`boutique_nav_item ${vistaActual === 'inicio' ? 'activo' : ''}`}
                onClick={() => {
                  setCategoria('Todos');
                  abrirSeccionInicio(null);
                }}
              >
                <span className="boutique_nav_dot">✦</span>
                <span>INICIO</span>
              </button>

              <button
                type="button"
                className={`boutique_nav_item ${vistaActual === 'nosotros' ? 'activo' : ''}`}
                onClick={() => {
                  setCampanaActiva(null);
                  setCategoriaExplorador('');
                  setArticuloActivo(null);
                  setVistaActual('nosotros');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <span className="boutique_nav_dot">♥</span>
                <span>NOSOTROS</span>
              </button>

              <button
                type="button"
                className={`boutique_nav_item ${vistaActual === 'explorador' ? 'activo' : ''}`}
                onClick={() => abrirSeccionInicio('promociones')}
              >
                <span className="boutique_nav_dot">✦</span>
                <span>CAMPAÑAS</span>
              </button>

              <button
                type="button"
                className={`boutique_nav_item ${vistaActual === 'articulo' ? 'activo' : ''}`}
                onClick={() => abrirSeccionInicio('blog')}
              >
                <span className="boutique_nav_dot">✦</span>
                <span>BLOG</span>
              </button>

              <button
                type="button"
                className="boutique_nav_item"
                onClick={() => abrirSeccionInicio('reserva-personalizada')}
              >
                <span className="boutique_nav_dot">✦</span>
                <span>PEDIDOS A MEDIDA</span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {vistaActual === 'articulo' && articuloActivo ? (
        <main className="article_page">
          <div className="nosotros_banner">
            <span className="article_page__kicker">{articuloActivo.categoria}</span>
            <h1>{articuloActivo.titulo}</h1>
            <div className="nosotros_breadcrumb">
              <button type="button" onClick={() => abrirSeccionInicio(null)}>
                Inicio
              </button>
              <span>/</span>
              <button type="button" onClick={() => abrirSeccionInicio('blog')}>
                Blog
              </button>
              <span>/</span>
              <span>Artículo</span>
            </div>
          </div>

          <article className="article_reader">
            <div className="article_reader__cover">
              <img
                src={articuloActivo.imagen}
                alt={articuloActivo.titulo}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = RESPALDO_FOTOS.tortas;
                }}
              />
            </div>

            <div className="article_reader__meta">
              <span>{articuloActivo.fecha}</span>
              <span>•</span>
              <span>Por Equipo Artesanal Dulce Selva</span>
            </div>

            <h2 className="article_reader__headline">{articuloActivo.titulo}</h2>

            <p className="article_reader__lead">{articuloActivo.introduccion}</p>

            <div className="article_reader__highlights">
              <strong>Nuestras recomendaciones en taller:</strong>
              <ul>
                {articuloActivo.puntos.map((punto, idx) => (
                  <li key={idx}>{punto}</li>
                ))}
              </ul>
            </div>

            <p className="article_reader__closing">{articuloActivo.cierre}</p>

            <div className="article_reader__cta">
              <button
                type="button"
                className="boton boton_carrito"
                onClick={() => {
                  const camp =
                    campanasEventos.find((c) => c.id === articuloActivo.id) || campanasEventos[0];
                  abrirCatalogoTematico(camp);
                }}
              >
                Explorar colección y reservar para esta ocasión
              </button>
              <button
                type="button"
                className="boton boton_contorno"
                onClick={() => abrirSeccionInicio('blog')}
              >
                ← Volver al inicio
              </button>
            </div>
          </article>

          <section className="article_related">
            <div className="seccion_contenedor">
              <h3 className="article_related__title">Artículos Relacionados</h3>
              <div className="blog_grid">
                {articulosBlog
                  .filter((item) => item.id !== articuloActivo.id)
                  .map((rel) => (
                    <article
                      key={rel.id}
                      className="blog_card"
                      onClick={() => abrirArticuloBlog(rel)}
                    >
                      <div className="blog_card__media">
                        <img
                          src={rel.imagen}
                          alt={rel.titulo}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = RESPALDO_FOTOS.tortas;
                          }}
                        />
                      </div>
                      <div className="blog_card__body">
                        <h3>{rel.titulo}</h3>
                        <p>{rel.resumen}</p>
                      </div>
                    </article>
                  ))}
              </div>
            </div>
          </section>
        </main>
      ) : vistaActual === 'explorador' && (campanaActiva || categoriaExplorador) ? (
        <main className="promo_page">
          <div className="nosotros_banner promo_page__banner">
            <div className="promo_page__ring" />
            <h1>{campanaActiva ? campanaActiva.titulo : categoriaExplorador}</h1>
            <div className="nosotros_breadcrumb">
              <button type="button" onClick={() => abrirSeccionInicio(null)}>
                Inicio
              </button>
              <span>/</span>
              <span>{campanaActiva ? campanaActiva.titulo : categoriaExplorador}</span>
            </div>
          </div>

          <section className="promo_page__body">
            <aside className="promo_sidebar">
              <div className="promo_sidebar__block">
                <h3>Campañas</h3>
                {campanasEventos.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    className={`promo_sidebar__link ${campanaActiva?.id === c.id ? 'activo' : ''}`}
                    onClick={() => abrirCatalogoTematico(c)}
                  >
                    › {c.titulo}
                  </button>
                ))}
              </div>

              <div className="promo_sidebar__block">
                <h3>Categorías Vitrina</h3>
                {categoriasSinTodos.map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    className={`promo_sidebar__link ${categoriaExplorador === cat ? 'activo' : ''}`}
                    onClick={() => abrirCategoriaEnExplorador(cat)}
                  >
                    › {cat}
                  </button>
                ))}
              </div>

              <div className="promo_sidebar__block">
                <div className="promo_sidebar__title_row">
                  <h3>Sabores Disponibles</h3>
                  {saborSeleccionado && (
                    <button
                      type="button"
                      className="promo_clear_chip"
                      onClick={() => setSaborSeleccionado('')}
                    >
                      Limpiar
                    </button>
                  )}
                </div>
                <div className="promo_tags_cloud">
                  {saboresDisponiblesExplorador.map((sab) => (
                    <button
                      type="button"
                      key={sab}
                      className={`promo_tag_chip ${saborSeleccionado === sab ? 'activo' : ''}`}
                      onClick={() => toggleSaborExplorador(sab)}
                    >
                      {sab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="promo_sidebar__block">
                <h3>Precio máximo: S/ {precioMaximoPromo}</h3>
                <input
                  type="range"
                  min="25"
                  max="600"
                  step="5"
                  value={precioMaximoPromo}
                  onChange={(e) => setPrecioMaximoPromo(Number(e.target.value))}
                  className="promo_price_slider"
                />
              </div>
            </aside>

            <div className="promo_main_col">
              <div className="promo_main_topbar">
                <span>
                  Mostrando{' '}
                  <strong>{campanaActiva ? campanaActiva.titulo : categoriaExplorador}</strong>
                  {saborSeleccionado ? ` · Sabor: ${saborSeleccionado}` : ''}
                </span>
                <button
                  type="button"
                  className="boton boton_contorno"
                  onClick={() => abrirSeccionInicio(null)}
                >
                  ← Volver a la tienda
                </button>
              </div>

              {campanaActiva ? (
                opcionesCampanaFiltradas.length === 0 ? (
                  <div className="admin-empty-state">
                    No hay diseños de esta campaña con el filtro "{saborSeleccionado}".{' '}
                    <button
                      type="button"
                      className="promo_clear_chip"
                      onClick={() => {
                        setSaborSeleccionado('');
                        setPrecioMaximoPromo(600);
                      }}
                    >
                      Ver todos los diseños
                    </button>
                  </div>
                ) : (
                  <div className="promo_cards_grid">
                    {opcionesCampanaFiltradas.map((op) => (
                      <article
                        key={op.id}
                        className={`promo_product_card ${opcionElegida === op.id ? 'seleccionada' : ''}`}
                        onClick={() => elegirOpcionTematica(campanaActiva, op)}
                      >
                        <div className="promo_product_card__img">
                          <img
                            src={op.imagen}
                            alt={op.nombre}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = RESPALDO_FOTOS.tortas;
                            }}
                          />
                        </div>
                        <div className="promo_product_card__body">
                          <h3>{op.nombre}</h3>
                          <span className="promo_product_card__price">{op.precio}</span>
                          <p>{op.detalle}</p>
                          <button
                            type="button"
                            className={`boton ${opcionElegida === op.id ? 'boton_carrito' : 'boton_primario'} boton_completo`}
                            onClick={(e) => {
                              e.stopPropagation();
                              elegirOpcionTematica(campanaActiva, op);
                              const el = document.getElementById('form-reserva-tematica');
                              if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }}
                          >
                            {opcionElegida === op.id ? 'Seleccionado para reservar' : 'Elegir este diseño'}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )
              ) : productosCategoriaFiltrados.length === 0 ? (
                <div className="admin-empty-state">
                  No encontramos productos en <strong>{categoriaExplorador}</strong> con ese filtro.{' '}
                  <button
                    type="button"
                    className="promo_clear_chip"
                    onClick={() => {
                      setSaborSeleccionado('');
                      setPrecioMaximoPromo(600);
                    }}
                  >
                    Mostrar toda la categoría
                  </button>
                </div>
              ) : (
                <div className="promo_cards_grid">
                  {productosCategoriaFiltrados.map((prod) => {
                    const agotado = prod.stock <= 0;
                    return (
                      <article
                        key={prod.id}
                        className={`promo_product_card ${agotado ? 'tarjeta_agotado' : ''}`}
                      >
                        <div className="promo_product_card__img" style={{ position: 'relative' }}>
                          <img
                            src={prod.imagen || obtenerRespaldoPorCategoria(prod.categoria)}
                            alt={prod.nombre}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = obtenerRespaldoPorCategoria(prod.categoria);
                            }}
                          />
                          <span className={`badge_stock ${agotado ? 'badge_agotado' : ''}`}>
                            {agotado ? 'AGOTADO' : `Stock: ${prod.stock}`}
                          </span>
                        </div>
                        <div className="promo_product_card__body">
                          <h3>{prod.nombre}</h3>
                          <span className="promo_product_card__price">
                            S/ {Number(prod.precio).toFixed(2)}
                          </span>
                          <p>{prod.descripcion}</p>
                          <button
                            type="button"
                            disabled={agotado}
                            className={`boton ${agotado ? 'boton_deshabilitado' : 'boton_agregar'} boton_completo`}
                            onClick={() => {
                              if (typeof agregarAlCarrito === 'function') {
                                agregarAlCarrito(prod);
                                setDrawerCarrito(true);
                              }
                            }}
                          >
                            {agotado ? 'Agotado' : 'Añadir al carrito'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div id="form-reserva-tematica" className="promo_reserva_panel">
                <div>
                  <span className="etiqueta_seccion">RESERVA DIRECTA &amp; PERSONALIZACIÓN</span>
                  <h3>¿Deseas este producto con dedicatoria o fecha especial?</h3>
                  <p>
                    Nuestro equipo en Puerto Maldonado confirmará disponibilidad, sabor y horario de entrega.
                  </p>
                </div>

                <form className="formulario" onSubmit={enviarReserva}>
                  <div className="formulario_grid">
                    <div className="campo_grupo">
                      <label className="campo_etiqueta">Nombre Completo</label>
                      <input
                        required
                        placeholder="Ej. María Fernanda López"
                        className="campo_input"
                        value={reserva.nombreCliente}
                        onChange={(e) => setReserva({ ...reserva, nombreCliente: e.target.value })}
                      />
                    </div>
                    <div className="campo_grupo">
                      <label className="campo_etiqueta">Teléfono / WhatsApp</label>
                      <input
                        required
                        placeholder="982 000 000"
                        className="campo_input"
                        value={reserva.telefono}
                        onChange={(e) => setReserva({ ...reserva, telefono: e.target.value })}
                      />
                    </div>
                    <div className="campo_grupo campo_completo">
                      <label className="campo_etiqueta">Fecha de Entrega</label>
                      <input
                        type="date"
                        required
                        className="campo_input"
                        value={reserva.fechaEntrega}
                        onChange={(e) => setReserva({ ...reserva, fechaEntrega: e.target.value })}
                      />
                    </div>
                    <div className="campo_grupo campo_completo">
                      <label className="campo_etiqueta">Diseño, sabor y dedicatoria</label>
                      <textarea
                        rows="3"
                        required
                        className="campo_input"
                        value={reserva.descripcion}
                        onChange={(e) => setReserva({ ...reserva, descripcion: e.target.value })}
                      />
                    </div>
                  </div>
                  <button type="submit" className="boton boton_carrito boton_completo">
                    Confirmar Reserva
                  </button>
                </form>
              </div>
            </div>
          </section>
        </main>
      ) : vistaActual === 'nosotros' ? (
        <main className="nosotros_page">
          <div className="nosotros_banner">
            <h1>Nosotros</h1>
            <div className="nosotros_breadcrumb">
              <button type="button" onClick={() => abrirSeccionInicio(null)}>
                Inicio
              </button>
              <span>/</span>
              <span>Nosotros</span>
            </div>
          </div>

          <section className="nosotros_container">
            <div className="nosotros_hero_photo">
              <img
                src={RESPALDO_FOTOS.equipo}
                alt="Equipo de pasteleros Dulce Selva"
              />
            </div>

            <div className="nosotros_manifesto">
              <h2>
                Preparamos nuestros postres con mucho amor, dedicación y cuidado, para que los disfrutes con toda la familia.
              </h2>
              <p>
                Somos una empresa peruana nacida en Puerto Maldonado que convierte momentos familiares en recuerdos únicos y especiales, elaborando tortas y postres con cacao amazónico, frutas tropicales y recetas artesanales preparadas cada día con dedicación.
              </p>
            </div>

            <div className="nosotros_pillars">
              <article className="nosotros_pillar_card">
                <div className="nosotros_pillar_img">
                  <img src={RESPALDO_FOTOS.taller1} alt="Nuestra Misión Dulce Selva" />
                </div>
                <h3>Nuestra Misión</h3>
                <p>
                  Alegrar a nuestros clientes en sus celebraciones y momentos más especiales con familiares y amigos en Madre de Dios, elaborando productos frescos de calidad artesanal que vuelvan cada ocasión inolvidable.
                </p>
              </article>

              <article className="nosotros_pillar_card">
                <div className="nosotros_pillar_img">
                  <img src={RESPALDO_FOTOS.taller2} alt="Nuestra Visión Dulce Selva" />
                </div>
                <h3>Nuestra Visión</h3>
                <p>
                  Ser reconocidos como la pastelería referente de la Amazonía peruana, destacando por la excelencia de nuestras tortas personalizadas, el uso de insumos regionales y la calidez de nuestro servicio.
                </p>
              </article>

              <article className="nosotros_pillar_card">
                <div className="nosotros_pillar_img">
                  <img src={RESPALDO_FOTOS.taller3} alt="Qué buscamos como empresa" />
                </div>
                <h3>¿Qué buscamos como empresa?</h3>
                <p>
                  Impulsar el talento de nuestro equipo de pasteleros locales, innovar constantemente en sabores de temporada y ofrecer tanto vitrina diaria como pedidos a medida para bodas, aniversarios y eventos corporativos.
                </p>
              </article>
            </div>

            <div className="nosotros_cta_bar">
              <div>
                <strong>¿Listo para elegir tu torta o postre favorito?</strong>
                <span>Explora nuestra vitrina diaria o solicita un diseño personalizado para tu evento.</span>
              </div>
              <button
                type="button"
                className="boton boton_primario"
                onClick={() => abrirSeccionInicio('catalogo')}
              >
                Ir a la Vitrina
              </button>
            </div>
          </section>
        </main>
      ) : (
        <>
          <section id="inicio" className="boutique_hero">
            <div className="boutique_hero__inner">
              <div className="boutique_hero__copy">
                <span className="boutique_hero__eyebrow">CACAO AMAZÓNICO &amp; REPOSTERÍA FINA</span>
                <h1>Tortas artesanales hechas para celebrar</h1>
                <p>
                  Preparamos pasteles frescos en Puerto Maldonado con recetas de autor, frutas tropicales y diseños personalizados para enamorados, bodas y cumpleaños.
                </p>
                <div className="boutique_hero__buttons">
                  <a href="#catalogo" className="boutique_btn_primary">
                    EXPLORAR VITRINA
                  </a>
                  <button
                    type="button"
                    className="boutique_btn_secondary"
                    onClick={() => abrirCatalogoTematico(campanasEventos[0])}
                  >
                    COLECCIÓN ENAMORADOS
                  </button>
                </div>
              </div>

              <div className="boutique_hero__visual">
                <div className="boutique_hero__ring" />
                <div className="boutique_hero__arch">
                  <img
                    src={fotoHero}
                    alt="Pastelería artesanal Dulce Selva"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = RESPALDO_FOTOS.tortas;
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          {categoriasVisuales.length > 0 && (
            <section className="seccion_categorias">
              <div className="seccion_contenedor">
                <h2 className="seccion_titulo_centrado">¿Qué estás buscando hoy?</h2>
                <div className="categorias_visuales_grid">
                  {categoriasVisuales.map((item) => (
                    <button
                      type="button"
                      key={item.nombre}
                      className={`categoria_visual_card ${categoria === item.nombre ? 'activa' : ''}`}
                      onClick={() => seleccionarCategoriaYDesplazar(item.nombre)}
                    >
                      <div className="categoria_visual_img_wrap">
                        <img
                          src={item.imagen}
                          alt={item.nombre}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = item.respaldo;
                          }}
                        />
                      </div>
                      <span className="categoria_visual_titulo">{item.nombre}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section id="promociones" className="seccion_promos">
            <div className="seccion_contenedor">
              <div className="promos_grid">
                {campanasEventos.map((camp) => (
                  <article key={camp.id} className={`promo_editorial promo_editorial--${camp.tema}`}>
                    <div className="promo_editorial__info">
                      <h3>{camp.titulo}</h3>
                      <p>{camp.subtitulo}</p>
                      <button
                        type="button"
                        className="promo_editorial__btn"
                        onClick={() => abrirCatalogoTematico(camp)}
                      >
                        {camp.boton}
                      </button>
                    </div>
                    <div className="promo_editorial__foto">
                      <img
                        src={camp.imagen}
                        alt={camp.titulo}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = RESPALDO_FOTOS.tortas;
                        }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <main id="catalogo" className="contenedor_principal">
            <div className="encabezado_catalogo">
              <h2 className="catalogo_titulo">
                {categoria === 'Todos' ? 'Nuestra Vitrina Dulce' : categoria}
              </h2>

              <div>
                <label style={{ marginRight: '8px', fontSize: '0.86rem', fontWeight: 600 }}>
                  Ordenar por:
                </label>
                <select
                  className="catalogo_select"
                  value={orden}
                  onChange={(e) => setOrden(e.target.value)}
                >
                  <option value="populares">Más populares</option>
                  <option value="menor">Menor precio</option>
                  <option value="mayor">Mayor precio</option>
                </select>
              </div>
            </div>

            <div className="cuadricula_productos">
              {productosFiltrados.map((prod) => {
                const agotado = prod.stock <= 0;
                return (
                  <article key={prod.id} className={`tarjeta ${agotado ? 'tarjeta_agotado' : ''}`}>
                    <div>
                      <div className="tarjeta_encabezado">
                        <img
                          src={prod.imagen || obtenerRespaldoPorCategoria(prod.categoria)}
                          alt={prod.nombre}
                          className="tarjeta_imagen"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = obtenerRespaldoPorCategoria(prod.categoria);
                          }}
                        />
                        <span className={`badge_stock ${agotado ? 'badge_agotado' : ''}`}>
                          {agotado ? 'AGOTADO' : `Stock: ${prod.stock}`}
                        </span>
                      </div>

                      <div className="tarjeta_cuerpo">
                        <div className="tarjeta_meta">
                          <span className="tarjeta_categoria">{prod.categoria}</span>
                          <span className="tarjeta_calificacion">★ 4.9</span>
                        </div>
                        <h3 className="tarjeta_titulo">{prod.nombre}</h3>
                        <p className="tarjeta_descripcion">{prod.descripcion}</p>
                      </div>
                    </div>

                    <div className="tarjeta_pie">
                      <div className="caja_precio">
                        <span className="etiqueta_precio">PRECIO</span>
                        <span className="monto_precio">S/ {Number(prod.precio).toFixed(2)}</span>
                      </div>
                      <button
                        disabled={agotado}
                        onClick={() => {
                          if (typeof agregarAlCarrito === 'function') {
                            agregarAlCarrito(prod);
                            setDrawerCarrito(true);
                          }
                        }}
                        className={`boton ${agotado ? 'boton_deshabilitado' : 'boton_agregar'}`}
                      >
                        {agotado ? 'Agotado' : 'Añadir'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </main>

          <section id="blog" className="seccion_blog">
            <div className="seccion_contenedor">
              <h2 className="seccion_titulo_centrado">Nuestro Blog</h2>

              <div className="blog_grid">
                {articulosBlog.map((art) => (
                  <article
                    key={art.id}
                    className="blog_card"
                    onClick={() => abrirArticuloBlog(art)}
                  >
                    <div className="blog_card__media">
                      <img
                        src={art.imagen}
                        alt={art.titulo}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = RESPALDO_FOTOS.tortas;
                        }}
                      />
                    </div>
                    <div className="blog_card__body">
                      <h3>{art.titulo}</h3>
                      <p>{art.resumen}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section id="reserva-personalizada" className="atelier_section">
            <div className="atelier_container">
              <div className="atelier_info">
                <span className="atelier_tag">ATELIER DE PEDIDOS A MEDIDA</span>
                <h2 className="atelier_title">Diseñamos la torta ideal para tu celebración</h2>
                <p className="atelier_desc">
                  Preparamos tortas personalizadas para enamorados, matrimonios, aniversarios y cumpleaños con cacao amazónico e ingredientes frescos de temporada.
                </p>
                <ul className="atelier_list">
                  <li>
                    <strong>1. Elige la temática y porciones</strong>
                    <span>Desde 12 hasta 80 porciones, en 1, 2 o 3 pisos.</span>
                  </li>
                  <li>
                    <strong>2. Personaliza sabor y dedicatoria</strong>
                    <span>Chocolate bitter, vainilla, red velvet, lúcuma o frutos rojos.</span>
                  </li>
                  <li>
                    <strong>3. Entrega puntual en Puerto Maldonado</strong>
                    <span>Pedidos con 24h a 48h de anticipación o recojo en taller.</span>
                  </li>
                </ul>
              </div>

              <div className="atelier_form_card">
                <h3 className="atelier_form_title">Solicitud de Reserva</h3>
                <form className="formulario" onSubmit={enviarReserva}>
                  <div className="formulario_grid">
                    <div className="campo_grupo">
                      <label className="campo_etiqueta">Nombre Completo</label>
                      <input
                        required
                        placeholder="Ej. María Fernanda López"
                        className="campo_input"
                        value={reserva.nombreCliente}
                        onChange={(e) => setReserva({ ...reserva, nombreCliente: e.target.value })}
                      />
                    </div>
                    <div className="campo_grupo">
                      <label className="campo_etiqueta">Teléfono / WhatsApp</label>
                      <input
                        required
                        placeholder="982 000 000"
                        className="campo_input"
                        value={reserva.telefono}
                        onChange={(e) => setReserva({ ...reserva, telefono: e.target.value })}
                      />
                    </div>
                    <div className="campo_grupo campo_completo">
                      <label className="campo_etiqueta">Fecha de Entrega</label>
                      <input
                        type="date"
                        required
                        className="campo_input"
                        value={reserva.fechaEntrega}
                        onChange={(e) => setReserva({ ...reserva, fechaEntrega: e.target.value })}
                      />
                    </div>
                    <div className="campo_grupo campo_completo">
                      <label className="campo_etiqueta">
                        Detalles del Pedido (Sabor, temática, dedicatoria)
                      </label>
                      <textarea
                        rows="3"
                        required
                        placeholder="Cuéntanos cómo imaginas tu torta..."
                        className="campo_input"
                        value={reserva.descripcion}
                        onChange={(e) => setReserva({ ...reserva, descripcion: e.target.value })}
                      />
                    </div>
                  </div>
                  <button type="submit" className="boton boton_primario boton_completo">
                    Enviar Solicitud de Reserva
                  </button>
                </form>
              </div>
            </div>
          </section>
        </>
      )}

      <footer className="pie_pagina">
        <div className="pie_contenedor pie_contenedor--empresarial">
          <div>
            <h3 className="pie_titulo">DULCE SELVA</h3>
            <p className="pie_texto">Repostería artesanal en Puerto Maldonado, Madre de Dios.</p>
            <p className="pie_texto">RUC: 20608451290</p>
            <div className="pie_pill_list">
              <button
                type="button"
                className="pie_doc_pill"
                onClick={() => {
                  setCampanaActiva(null);
                  setCategoriaExplorador('');
                  setArticuloActivo(null);
                  setVistaActual('nosotros');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Conoce Dulce Selva
              </button>
            </div>
          </div>

          <div>
            <h3 className="pie_titulo">Información</h3>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() => {
                  setCampanaActiva(null);
                  setCategoriaExplorador('');
                  setArticuloActivo(null);
                  setVistaActual('nosotros');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Sobre nosotros
              </button>
            </p>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() =>
                  setInfoModal({
                    titulo: 'Cartilla de Alérgenos',
                    texto:
                      'Nuestros postres artesanales pueden contener gluten, lácteos, huevo, frutos secos y cacao. Consulta opciones personalizadas antes de ordenar.',
                  })
                }
              >
                Cartilla de alérgenos
              </button>
            </p>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() =>
                  setInfoModal({
                    titulo: 'Zonas de Reparto en Puerto Maldonado',
                    texto:
                      'Entregas a domicilio en Cercado de Puerto Maldonado, El Triunfo, La Joya y alrededores de Tambopata. También disponible recojo en taller previa coordinación.',
                  })
                }
              >
                Zonas de reparto
              </button>
            </p>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() => abrirSeccionInicio('reserva-personalizada')}
              >
                Contacto y pedidos
              </button>
            </p>
          </div>

          <div>
            <h3 className="pie_titulo">Políticas</h3>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() =>
                  setInfoModal({
                    titulo: 'Política de Privacidad',
                    texto:
                      'Tus datos personales y de entrega se utilizan exclusivamente para procesar tus pedidos y coordinar el envío en Puerto Maldonado.',
                  })
                }
              >
                Políticas de privacidad
              </button>
            </p>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() =>
                  setInfoModal({
                    titulo: 'Términos y Condiciones',
                    texto:
                      'Las tortas personalizadas y de matrimonio requieren reserva con 24 a 48 horas de anticipación.',
                  })
                }
              >
                Términos y condiciones
              </button>
            </p>
            <p className="pie_texto">
              <button
                type="button"
                className="pie_link_btn"
                onClick={() =>
                  setInfoModal({
                    titulo: 'Preguntas Frecuentes',
                    texto:
                      'Atendemos pedidos inmediatos de vitrina el mismo día y tortas personalizadas con 24 a 48 horas de anticipación en Puerto Maldonado.',
                  })
                }
              >
                Preguntas frecuentes
              </button>
            </p>
          </div>

          <div>
            <div
              className="libro_reclamaciones_box"
              onClick={() =>
                setInfoModal({
                  titulo: 'Libro de Reclamaciones Virtual — Ley N.º 29571',
                  texto:
                    'Conforme al Código de Protección y Defensa del Consumidor (Ley N.º 29571), DULCE SELVA (RUC 20608451290) pone a tu disposición este canal directo para registrar cualquier queja o reclamo.',
                })
              }
            >
              <strong>LIBRO DE RECLAMACIONES</strong>
              <span>LEY N.º 29571 · CÓDIGO DE PROTECCIÓN Y DEFENSA AL CONSUMIDOR</span>
            </div>
            <p className="pie_texto" style={{ marginTop: '12px' }}>
              Central Pedidos: (082) 571-840 · 982 345 678
            </p>
          </div>
        </div>

        <div className="pie_inferior">
          © 2026 DULCE SELVA · RUC 20608451290 · Puerto Maldonado, Madre de Dios. Todos los derechos reservados.
        </div>
      </footer>

      <button
        type="button"
        onClick={() => abrirCatalogoTematico(campanasEventos[0])}
        className="whatsapp_float"
        style={{ border: 'none', cursor: 'pointer' }}
      >
        Cotizar Torta
      </button>

      {drawerCarrito && (
        <div className="cart_drawer_overlay" onClick={() => setDrawerCarrito(false)}>
          <aside className="cart_drawer" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="cart_drawer__close_tab"
              onClick={() => setDrawerCarrito(false)}
              aria-label="Cerrar carrito"
            >
              ›
            </button>

            <div className="cart_drawer__header">
              <h2>Mi carrito</h2>
            </div>

            <div className="cart_drawer__body">
              {carrito.length === 0 ? (
                <div className="cart_drawer__empty">
                  <p>Tu carrito está vacío.</p>
                  <button
                    type="button"
                    className="boton boton_primario"
                    onClick={() => {
                      setDrawerCarrito(false);
                      abrirSeccionInicio('catalogo');
                    }}
                  >
                    Ver vitrina de postres
                  </button>
                </div>
              ) : (
                carrito.map((item) => (
                  <div key={item.id} className="cart_drawer__item">
                    <img
                      src={item.imagen || obtenerRespaldoPorCategoria(item.categoria)}
                      alt={item.nombre}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = obtenerRespaldoPorCategoria(item.categoria);
                      }}
                    />
                    <div className="cart_drawer__item_info">
                      <div className="cart_drawer__item_top">
                        <strong>{item.nombre}</strong>
                        <button
                          type="button"
                          onClick={() => quitarItemDrawer(item.id)}
                          aria-label="Eliminar producto"
                        >
                          ×
                        </button>
                      </div>
                      <div className="cart_drawer__item_bottom">
                        <div className="cart_drawer__qty">
                          <button type="button" onClick={() => cambiarCantidadDrawer(item, -1)}>
                            −
                          </button>
                          <span>{item.cantidad || 1}</span>
                          <button type="button" onClick={() => cambiarCantidadDrawer(item, 1)}>
                            +
                          </button>
                          <small>× S/ {Number(item.precio).toFixed(2)}</small>
                        </div>
                        <span className="cart_drawer__subtotal">
                          S/ {(Number(item.precio) * Number(item.cantidad || 1)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {carrito.length > 0 && (
              <div className="cart_drawer__footer">
                <div className="cart_drawer__total">
                  <span>Total parcial</span>
                  <strong>S/ {totalParcialCarrito.toFixed(2)}</strong>
                </div>
                <Link
                  to="/carrito"
                  className="cart_drawer__btn_sec"
                  onClick={() => setDrawerCarrito(false)}
                >
                  VER CARRITO
                </Link>
                <Link
                  to="/carrito"
                  className="cart_drawer__btn_main"
                  onClick={() => setDrawerCarrito(false)}
                >
                  FINALIZAR COMPRA
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {modalAuth && (
        <div className="modal" onClick={() => setModalAuth(false)}>
          <div className="auth_modal_box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="auth_modal_box__close"
              onClick={() => setModalAuth(false)}
              aria-label="Cerrar ventana"
            >
              ×
            </button>

            <div className="auth_modal_box__brand">
              <span>dulce</span>
              <span>selva</span>
            </div>

            <h2 className="auth_modal_box__title">
              {modoAuth === 'login' ? '¡Qué bueno tenerte de vuelta!' : 'Crea tu cuenta en Dulce Selva'}
            </h2>

            {errorAuth && <div className="auth_modal_box__error">{errorAuth}</div>}

            <form onSubmit={manejarSubmitAuth} className="auth_modal_box__form">
              {modoAuth === 'register' && (
                <>
                  <div className="auth_modal_box__row2">
                    <div className="auth_modal_box__field">
                      <label>Nombre <span>*</span></label>
                      <input
                        type="text"
                        required
                        value={formAuth.nombre}
                        onChange={(e) => setFormAuth({ ...formAuth, nombre: e.target.value })}
                      />
                    </div>
                    <div className="auth_modal_box__field">
                      <label>Apellido <span>*</span></label>
                      <input
                        type="text"
                        required
                        value={formAuth.apellido}
                        onChange={(e) => setFormAuth({ ...formAuth, apellido: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="auth_modal_box__field">
                    <label>Celular / WhatsApp <span>*</span></label>
                    <input
                      type="text"
                      required
                      value={formAuth.celular}
                      onChange={(e) => setFormAuth({ ...formAuth, celular: e.target.value })}
                    />
                  </div>
                </>
              )}

              <div className="auth_modal_box__field">
                <div className="auth_modal_box__label_row">
                  <label>Usuario o correo electrónico <span>*</span></label>
                  {modoAuth === 'login' && (
                    <label className="auth_modal_box__check">
                      <input
                        type="checkbox"
                        checked={recordar}
                        onChange={(e) => setRecordar(e.target.checked)}
                      />
                      <span>Recordar</span>
                    </label>
                  )}
                </div>
                <input
                  type="email"
                  required
                  value={formAuth.email}
                  onChange={(e) => setFormAuth({ ...formAuth, email: e.target.value })}
                />
              </div>

              <div className="auth_modal_box__field">
                <div className="auth_modal_box__label_row">
                  <label>Contraseña <span>*</span></label>
                </div>
                
                <div className="auth_modal_box__pass">
                  <input
                    type={verPass ? 'text' : 'password'}
                    required
                    value={formAuth.pass}
                    onChange={(e) => setFormAuth({ ...formAuth, pass: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setVerPass((prev) => !prev)}
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {verPass ? 'Ocultar' : 'Ver'}
                  </button>
                </div>
              </div>
              {modoAuth === 'login' && (
                <button
                  type="button"
                  onClick={manejarRecuperarCatalogo}
                  disabled={cargandoAuth}
                  style={{ background: 'none', border: 'none', color: '#4A2E2B', cursor: 'pointer', fontSize: '0.85rem', textAlign: 'right', width: '100%', marginBottom: '10px' }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              )}
              <button
                type="submit"
                disabled={cargandoAuth}
                className="auth_modal_box__submit"
              >
                {cargandoAuth
                  ? 'Procesando...'
                  : modoAuth === 'login'
                    ? 'INICIAR SESIÓN EN SU CUENTA'
                    : 'CREAR MI CUENTA'}
              </button>
              <button
                type="button"
                onClick={manejarGoogleCatalogo}
                disabled={cargandoAuth}
                className="auth_modal_box__submit"
                style={{ marginTop: '10px', background: '#fff', color: '#3c4043', border: '1px solid #dadce0' }}
              >
                Continuar con Google
              </button>
            </form>

            <p className="auth_modal_box__switch">
              {modoAuth === 'login' ? (
                <>
                  ¿No es un miembro?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setModoAuth('register');
                      setErrorAuth('');
                    }}
                  >
                    Crea una cuenta
                  </button>
                </>
              ) : (
                <>
                  ¿Ya tienes una cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setModoAuth('login');
                      setErrorAuth('');
                    }}
                  >
                    Inicia sesión
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {infoModal && (
        <div className="modal" onClick={() => setInfoModal(null)}>
          <div className="modal__content" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3 style={{ color: '#3E2420' }}>{infoModal.titulo}</h3>
              <button type="button" className="modal__close" onClick={() => setInfoModal(null)}>
                ×
              </button>
            </div>
            <div className="modal__body">
              <p style={{ color: '#4A3C38', lineHeight: 1.65 }}>{infoModal.texto}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
