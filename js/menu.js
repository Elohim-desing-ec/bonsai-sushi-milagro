/* ============================================================
   DATOS DEL LOCAL Y MENÚ
   Este es el único archivo que hay que tocar para cambiar
   precios, platos, horario o teléfono.
   precio: null  ->  se muestra "Consultar" y se confirma por WhatsApp
   ============================================================ */
const LOCAL = {
  nombre: 'Bonsai Sushi Milagro',
  whatsapp: '593984352808',
  // Horario por día (0 = domingo … 6 = sábado), en hora de Ecuador
  horario: {
    0: ['12:00', '22:00'], 1: ['12:00', '22:00'], 2: ['12:00', '22:00'],
    3: ['12:00', '22:00'], 4: ['12:00', '22:00'], 5: ['12:00', '22:00'],
    6: ['12:00', '22:00']
  }
};

const CATEGORIAS = [
  { id: 'todo',       nombre: 'Todo' },
  { id: 'especiales', nombre: 'Rolls especiales' },
  { id: 'clasicos',   nombre: 'Rolls clásicos' },
  { id: 'combos',     nombre: 'Combos' },
  { id: 'casa',       nombre: 'De la casa' },
  { id: 'bebidas',    nombre: 'Bebidas' }
];

const PLATOS = [
  { id: 'tokio',      cat: 'especiales', nombre: 'Tokio Roll',      precio: 11.99, img: 'img/menu/tokio.jpg', nota: 'El más pedido' },
  { id: 'dragon',     cat: 'especiales', nombre: 'Dragón Especial', precio: 11.99, img: 'img/menu/dragon.jpg' },
  { id: 'royce',      cat: 'especiales', nombre: 'Roll Royce',      precio: 11.99, img: 'img/menu/royce.jpg' },
  { id: 'sakana',     cat: 'especiales', nombre: 'Sakana Especial', precio: 11.99, img: 'img/menu/sakana.jpg' },
  { id: 'fuji',       cat: 'especiales', nombre: 'Fuji Roll',       precio: 11.99, img: 'img/menu/fuji.jpg' },
  { id: 'samurai',    cat: 'especiales', nombre: 'Samurai Roll',    precio: 11.99, img: 'img/menu/samurai.jpg' },
  { id: 'sensei',     cat: 'especiales', nombre: 'Sensei Roll',     precio: 11.99, img: 'img/menu/sensei.jpg' },
  { id: 'alaska',     cat: 'especiales', nombre: 'Alaska Especial', precio: 11.99, img: 'img/menu/alaska.jpg' },
  { id: 'explosion',  cat: 'especiales', nombre: 'Explosión Roll',  precio: 11.99, img: 'img/menu/explosion.jpg' },

  { id: 'panko',      cat: 'clasicos',   nombre: 'Panko Roll',      precio: 8.50,  img: 'img/menu/panko.jpg' },
  { id: 'cevichado',  cat: 'clasicos',   nombre: 'Cevichado Roll',  precio: 8.50,  img: 'img/menu/cevichado.jpg' },
  { id: 'hiyashi',    cat: 'clasicos',   nombre: 'Hiyashi Roll',    precio: 8.50,  img: 'img/menu/hiyashi.jpg' },

  { id: 'combo1',     cat: 'combos',     nombre: 'Combo 1',         precio: 16.99, img: 'img/menu/combo1.jpg', desc: '20 bocados: Cevichado, Dragón Especial, Panko y Tokio' },
  { id: 'combo2',     cat: 'combos',     nombre: 'Combo 2',         precio: 26.99, img: 'img/menu/combo2.jpg', desc: '40 bocados' },
  { id: 'combo3',     cat: 'combos',     nombre: 'Combo 3',         precio: 40.00, img: 'img/menu/combo3.jpg', desc: '60 bocados' },
  { id: 'eco',        cat: 'combos',     nombre: 'Combo Económico', precio: 21.99, img: 'img/menu/eco.jpg' },

  { id: 'roraima',    cat: 'casa',       nombre: 'Roraima Roll',      precio: null, img: 'img/aguacate.jpg', desc: 'Surimi, queso crema y aguacate, cubierto de aguacate y masago' },
  { id: 'barco',      cat: 'casa',       nombre: 'Barco de sushi',    precio: null, img: 'img/barco.jpg',    desc: 'Tú eliges los sabores' },
  { id: 'hamburguesa',cat: 'casa',       nombre: 'Hamburguesa sushi', precio: null, img: null,               nota: 'Nueva' },
  { id: 'protein',    cat: 'casa',       nombre: 'Protein Roll',      precio: null, img: null,               desc: 'Sin arroz, en cama de salmón con queso crema' },

  { id: 'cola',       cat: 'bebidas',    nombre: 'Coca-Cola 300 ml',  precio: 1.00, img: null }
];
