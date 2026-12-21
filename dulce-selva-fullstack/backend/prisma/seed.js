require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const productosIniciales = [
  // TORTAS FINAS (9)
  {
    nombre: "Torta de Fresas",
    categoria: "Tortas Finas",
    precio: 72.00,
    stock: 4,
    descripcion: "Suave bizcochuelo de vainilla bañado en almíbar, relleno con abundante crema chantilly y fresas frescas.",
    imagen: "/imagen/tortas-finas/torta-fresas.jpg",
    destacado: true
  },
  {
    nombre: "Torta Velvet Imperial",
    categoria: "Tortas Finas",
    precio: 85.00,
    stock: 3,
    descripcion: "Bizcocho aterciopelado de cacao suave con capas de frosting de queso crema Philadelphia y toque de vainilla.",
    imagen: "/imagen/tortas-finas/torta-velvet.jpg",
    destacado: true
  },
  {
    nombre: "Torta de Chocolate",
    categoria: "Tortas Finas",
    precio: 78.00,
    stock: 5,
    descripcion: "Bizcocho húmedo de cacao amazónico con relleno de fudge artesanal y cobertura brillante de ganache.",
    imagen: "/imagen/tortas-finas/torta-chocolate.jpg",
    destacado: false
  },
  {
    nombre: "Torta de Lúcuma",
    categoria: "Tortas Finas",
    precio: 80.00,
    stock: 5,
    descripcion: "Suave bizcochuelo relleno con mousse de pura pulpa de lúcuma y capas de dulce de leche artesanal.",
    imagen: "/imagen/tortas-finas/torta-lucuma.jpg",
    destacado: true
  },
  {
    nombre: "Torta Oreo",
    categoria: "Tortas Finas",
    precio: 72.00,
    stock: 4,
    descripcion: "Capas de bizcocho húmedo de chocolate con crema especial de galletas Óreo trituradas y ganache.",
    imagen: "/imagen/tortas-finas/torta-oreo.jpg",
    destacado: false
  },
  {
    nombre: "Torta de Maracuyá",
    categoria: "Tortas Finas",
    precio: 75.00,
    stock: 3,
    descripcion: "Bizcocho liviano con mousse aireado de maracuyá amazónico y espejo brillante de reducción agridulce.",
    imagen: "/imagen/tortas-finas/torta-maracuya.jpg",
    destacado: false
  },
  {
    nombre: "Torta Tres Leches",
    categoria: "Tortas Finas",
    precio: 68.00,
    stock: 6,
    descripcion: "Esponjoso bizcocho empapado en mezcla de tres leches, coronado con merengue suizo flameado y canela.",
    imagen: "/imagen/tortas-finas/torta-3-leches.jpg",
    destacado: true
  },
  {
    nombre: "Torta Selva Negra",
    categoria: "Tortas Finas",
    precio: 82.00,
    stock: 3,
    descripcion: "Capas de bizcocho de chocolate, crema chantilly, cerezas maceradas y virutas de chocolate bitter.",
    imagen: "/imagen/tortas-finas/torta-selva-negra.jpg",
    destacado: false
  },
  {
    nombre: "Torta de Zanahoria y Nueces",
    categoria: "Tortas Finas",
    precio: 74.00,
    stock: 4,
    descripcion: "Bizcocho especiado con zanahoria fresca, pecanas tostadas, pasas y cobertura cremosa de queso crema.",
    imagen: "/imagen/tortas-finas/torta-zanahoria.jpg",
    destacado: false
  },

  // PAISS & TARTAS (4)
  {
    nombre: "Pai de Frutos Rojos",
    categoria: "Paiss & Tartas",
    precio: 70.00,
    stock: 3,
    descripcion: "Suave base de galleta con crema de queso horneada y coulis artesanal de frambuesas y arándanos.",
    imagen: "/imagen/pais-tartas/pai-frutos-rojos.jpg",
    destacado: false
  },
  {
    nombre: "Pai de Manzana",
    categoria: "Paiss & Tartas",
    precio: 58.00,
    stock: 4,
    descripcion: "Masa hojaldrada rellena de manzanas caramelizadas con canela, vainilla y un toque de nuez moscada.",
    imagen: "/imagen/pais-tartas/pai-manzana.jpg",
    destacado: false
  },
  {
    nombre: "Pai de Limón Merengado",
    categoria: "Paiss & Tartas",
    precio: 56.00,
    stock: 5,
    descripcion: "Base crocante de masa sablée rellena de crema cítrica de limón y cubierta con merengue dorado.",
    imagen: "/imagen/pais-tartas/pai-limon.jpg",
    destacado: false
  },
  {
    nombre: "Tarta de Durazno y Crema",
    categoria: "Paiss & Tartas",
    precio: 64.00,
    stock: 3,
    descripcion: "Base de tarta artesanal con crema pastelera de vainilla natural y láminas jugosas de durazno.",
    imagen: "/imagen/pais-tartas/tarta-durazno.jpg",
    destacado: false
  },

  // CUPCAKES & BOCADITOS (4)
  {
    nombre: "Cupcakes Red Velvet (x6)",
    categoria: "Cupcakes & Bocaditos",
    precio: 38.00,
    stock: 8,
    descripcion: "Caja de 6 esponjosos cupcakes de terciopelo rojo coronados con frosting suave de queso crema.",
    imagen: "/imagen/cupcakes-bocaditos/cupcakes-velvet.jpg",
    destacado: false
  },
  {
    nombre: "Alfajores de Maicena (x12)",
    categoria: "Cupcakes & Bocaditos",
    precio: 28.00,
    stock: 10,
    descripcion: "Caja de 12 alfajores que se deshacen en la boca, rellenos de abundante manjar blanco y coco rallado.",
    imagen: "/imagen/cupcakes-bocaditos/alfajores.jpg",
    destacado: false
  },
  {
    nombre: "Brownies con Pecanas (x6)",
    categoria: "Cupcakes & Bocaditos",
    precio: 34.00,
    stock: 7,
    descripcion: "Porciones húmedas e intensas de chocolate oscuro horneadas con pecanas tostadas crujientes.",
    imagen: "/imagen/cupcakes-bocaditos/brownies.jpg",
    destacado: false
  },
  {
    nombre: "Trufas de Cacao Amazónico (x10)",
    categoria: "Cupcakes & Bocaditos",
    precio: 32.00,
    stock: 9,
    descripcion: "Trufas artesanales de ganache de cacao puro cubiertas con cacao en polvo, grageas y nueces.",
    imagen: "/imagen/cupcakes-bocaditos/trufas-cacao.jpg",
    destacado: false
  },

  // POSTRES FRÍOS (5)
  {
    nombre: "Crema Volteada",
    categoria: "Postres Fríos",
    precio: 48.00,
    stock: 4,
    descripcion: "Textura suave, sedosa y fresca, bañada en abundante caramelo dorado con toque de vainilla.",
    imagen: "/imagen/postres-frios/crema-volteada.jpg",
    destacado: false
  },
  {
    nombre: "Mousse de Chocolate",
    categoria: "Postres Fríos",
    precio: 42.00,
    stock: 5,
    descripcion: "Espuma aireada y ligera elaborada con chocolate negro al 70% de cacao y delicadas virutas crocantes.",
    imagen: "/imagen/postres-frios/mousse-chocolate.jpg",
    destacado: false
  },
  {
    nombre: "Tiramisú Clásico",
    categoria: "Postres Fríos",
    precio: 62.00,
    stock: 3,
    descripcion: "Capas de bizcotelas artesanales bañadas en café espresso, suave queso mascarpone y cacao puro en polvo.",
    imagen: "/imagen/postres-frios/tiramisu.jpg",
    destacado: false
  },
  {
    nombre: "Cheesecake de Maracuyá",
    categoria: "Postres Fríos",
    precio: 66.00,
    stock: 4,
    descripcion: "Cremoso cheesecake frío sobre base de galleta crujiente con cobertura natural de maracuyá.",
    imagen: "/imagen/postres-frios/cheesecake-maracuya.jpg",
    destacado: true
  },
  {
    nombre: "Panna Cotta de Frutos Rojos",
    categoria: "Postres Fríos",
    precio: 45.00,
    stock: 5,
    descripcion: "Postre italiano sedoso de crema infusionada con vainilla y salsa fresca de frutos del bosque.",
    imagen: "/imagen/postres-frios/panna-cotta.jpg",
    destacado: false
  }
];

async function main() {
  console.log("Poblando base de datos de Dulce Selva...");

  await prisma.usuario.upsert({
    where: { email: "cliente@dulceselva.pe" },
    update: {},
    create: {
      nombre: "Cliente",
      apellido: "Demo",
      celular: "987654321",
      email: "cliente@dulceselva.pe",
      pass: "123456"
    }
  });

  const totalProductos = await prisma.producto.count();
  if (totalProductos === 0) {
    await prisma.producto.createMany({
      data: productosIniciales
    });
    console.log(`Se insertaron ${productosIniciales.length} productos correctamente.`);
  } else {
    console.log("Los productos ya existen en la base de datos.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });