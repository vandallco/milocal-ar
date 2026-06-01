// src/lib/demo-seed.ts
// Datos simulados (mock) para el Modo Demo de MiLocal.ar (Norte Argentino)

export function getDemoMayoristas() {
  return [
    {
      id: 'demo-m-1',
      storeName: 'Distribuidora Norte',
      rubro: 'Bebidas, Lácteos',
      whatsappNumber: '543875123456',
      city: 'Salta Capital',
      latitude: -24.7829,
      longitude: -65.4232,
      credits: 87,
      offersDelivery: true,
      deliveryCost: 1500,
    },
    {
      id: 'demo-m-2',
      storeName: 'Mayorista Salta',
      rubro: 'Golosinas, Tabaco',
      whatsappNumber: '543875987654',
      city: 'Salta Capital',
      latitude: -24.7850,
      longitude: -65.4190,
      credits: 42,
      offersDelivery: true,
      deliveryCost: 1200,
    },
    {
      id: 'demo-m-3',
      storeName: 'Distribuidora La Merced',
      rubro: 'Limpieza, Perfumería',
      whatsappNumber: '543874112233',
      city: 'La Merced',
      latitude: -24.9658,
      longitude: -65.4859,
      credits: 120,
      offersDelivery: false,
      deliveryCost: null,
    }
  ];
}

export function getDemoMinoristas() {
  const towns = ['Salta Capital', 'San Lorenzo', 'Cerrillos', 'Rosario de Lerma', 'Vaqueros'];
  return Array.from({ length: 25 }, (_, i) => ({
    id: `demo-u-${i + 1}`,
    storeName: `Kiosco ${['El Sol', 'La Esquina', 'Benja', 'Fran', 'Norte', 'Milagro', 'Güemes', 'Naranjito'][i % 8]} ${i + 1}`,
    whatsappNumber: `5438750000${String(i).padStart(2, '0')}`,
    city: towns[i % towns.length],
    role: 'MINORISTA',
    isActive: true,
  }));
}

export function getDemoOfertas() {
  const mayoristas = getDemoMayoristas();
  const categories = [
    { name: 'Bebidas', icon: '�Y��' },
    { name: 'Golosinas', icon: '�Y��' },
    { name: 'Tabaco', icon: '�Ys�' },
    { name: 'Lácteos', icon: '�Y�>' },
    { name: 'Limpieza', icon: '�Y��' },
    { name: 'Perfumería', icon: '�Y��' },
    { name: 'Alimentos', icon: '�YO�' }
  ];

  const products = [
    // Bebidas (8)
    { id: 'dp-1', name: 'Coca Cola 2.25L Retornable', brand: 'Coca Cola', cat: 'Bebidas', price: 1800, stock: 150, minQty: 6 },
    { id: 'dp-2', name: 'Agua Mineral Villavicencio 1.5L', brand: 'Villavicencio', cat: 'Bebidas', price: 900, stock: 300, minQty: 12 },
    { id: 'dp-3', name: 'Cerveza Salta Rubia 1L Retornable', brand: 'Salta', cat: 'Bebidas', price: 1500, stock: 200, minQty: 12 },
    { id: 'dp-4', name: 'Jugo Cepita Naranja 1L', brand: 'Cepita', cat: 'Bebidas', price: 1200, stock: 100, minQty: 6 },
    { id: 'dp-5', name: 'Fernet Branca 750ml', brand: 'Branca', cat: 'Bebidas', price: 7500, stock: 80, minQty: 3 },
    { id: 'dp-6', name: 'Speed Unlimited Energizante 250ml', brand: 'Speed', cat: 'Bebidas', price: 1100, stock: 240, minQty: 24 },
    { id: 'dp-7', name: 'Gatorade Manzana 500ml', brand: 'Gatorade', cat: 'Bebidas', price: 1300, stock: 120, minQty: 12 },
    { id: 'dp-8', name: 'Soda Ivess 1.5L', brand: 'Ivess', cat: 'Bebidas', price: 700, stock: 400, minQty: 6 },

    // Golosinas (6)
    { id: 'dp-9', name: 'Alfajor Guaymallen Chocolate 40g', brand: 'Guaymallen', cat: 'Golosinas', price: 300, stock: 600, minQty: 40 },
    { id: 'dp-10', name: 'Chupetín Pico Dulce', brand: 'Arcor', cat: 'Golosinas', price: 150, stock: 1000, minQty: 50 },
    { id: 'dp-11', name: 'Caramelos masticables Sugus mix', brand: 'Sugus', cat: 'Golosinas', price: 100, stock: 800, minQty: 100 },
    { id: 'dp-12', name: 'Turrón de Maní Arcor 25g', brand: 'Arcor', cat: 'Golosinas', price: 200, stock: 1200, minQty: 50 },
    { id: 'dp-13', name: 'Chicles Beldent Menta', brand: 'Beldent', cat: 'Golosinas', price: 400, stock: 500, minQty: 20 },
    { id: 'dp-14', name: 'Alfajor Jorgito Blanco 50g', brand: 'Jorgito', cat: 'Golosinas', price: 500, stock: 300, minQty: 24 },

    // Tabaco (4)
    { id: 'dp-15', name: 'Philip Morris Box 20', brand: 'Philip Morris', cat: 'Tabaco', price: 2200, stock: 300, minQty: 10 },
    { id: 'dp-16', name: 'Marlboro Red Box 20', brand: 'Marlboro', cat: 'Tabaco', price: 2500, stock: 250, minQty: 10 },
    { id: 'dp-17', name: 'Lucky Strike Double Click 20', brand: 'Lucky Strike', cat: 'Tabaco', price: 2300, stock: 180, minQty: 10 },
    { id: 'dp-18', name: 'Camel Blue Box 20', brand: 'Camel', cat: 'Tabaco', price: 2400, stock: 150, minQty: 10 },

    // Lácteos (5)
    { id: 'dp-19', name: 'Leche Entera La Serenísima 1L', brand: 'La Serenísima', cat: 'Lácteos', price: 1250, stock: 200, minQty: 12 },
    { id: 'dp-20', name: 'Yogurísimo Bebible Frutilla 1kg', brand: 'Yogurísimo', cat: 'Lácteos', price: 2100, stock: 100, minQty: 6 },
    { id: 'dp-21', name: 'Manteca Sancor 200g', brand: 'Sancor', cat: 'Lácteos', price: 1800, stock: 150, minQty: 10 },
    { id: 'dp-22', name: 'Queso Crema Casancrem Original 290g', brand: 'Casancrem', cat: 'Lácteos', price: 2500, stock: 80, minQty: 6 },
    { id: 'dp-23', name: 'Dulce de Leche Colonial La Serenísima 400g', brand: 'La Serenísima', cat: 'Lácteos', price: 1900, stock: 120, minQty: 6 },

    // Limpieza (4)
    { id: 'dp-24', name: 'Detergente Ala Limón 500ml', brand: 'Ala', cat: 'Limpieza', price: 1100, stock: 300, minQty: 12 },
    { id: 'dp-25', name: 'Lavandina Ayudín Común 1L', brand: 'Ayudín', cat: 'Limpieza', price: 800, stock: 400, minQty: 12 },
    { id: 'dp-26', name: 'Jabón Líquido Skip Pouch 800ml', brand: 'Skip', cat: 'Limpieza', price: 3500, stock: 150, minQty: 6 },
    { id: 'dp-27', name: 'Desinfectante Poet Primavera 900ml', brand: 'Poet', cat: 'Limpieza', price: 950, stock: 250, minQty: 12 },

    // Perfumería (3)
    { id: 'dp-28', name: 'Shampoo Dove Reconstrucción Completa 400ml', brand: 'Dove', cat: 'Perfumería', price: 3200, stock: 100, minQty: 6 },
    { id: 'dp-29', name: 'Desodorante Rexona Odorono Crema 48g', brand: 'Rexona', cat: 'Perfumería', price: 1800, stock: 120, minQty: 12 },
    { id: 'dp-30', name: 'Crema Dental Colgate Triple Acción 90g', brand: 'Colgate', cat: 'Perfumería', price: 1500, stock: 200, minQty: 12 },

    // Alimentos (5)
    { id: 'dp-31', name: 'Fideos Lucchetti Tallarín 500g', brand: 'Lucchetti', cat: 'Alimentos', price: 900, stock: 400, minQty: 20 },
    { id: 'dp-32', name: 'Arroz Dos Hermanos Largo Fino 1kg', brand: 'Dos Hermanos', cat: 'Alimentos', price: 1400, stock: 350, minQty: 10 },
    { id: 'dp-33', name: 'Aceite de Girasol Cañuelas 900ml', brand: 'Cañuelas', cat: 'Alimentos', price: 1800, stock: 180, minQty: 12 },
    { id: 'dp-34', name: 'Yerba Mate Playadito 1kg', brand: 'Playadito', cat: 'Alimentos', price: 4200, stock: 150, minQty: 10 },
    { id: 'dp-35', name: 'Puré de Tomate Arcor 520g', brand: 'Arcor', cat: 'Alimentos', price: 750, stock: 500, minQty: 12 }
  ];

  return products.map((p, index) => {
    // Asignar mayorista según la categoría
    let m = mayoristas[0]; // Distribuidora Norte (Bebidas, Lácteos)
    if (p.cat === 'Golosinas' || p.cat === 'Tabaco') {
      m = mayoristas[1]; // Mayorista Salta
    } else if (p.cat === 'Limpieza' || p.cat === 'Perfumería' || p.cat === 'Alimentos') {
      m = mayoristas[2]; // Distribuidora La Merced
    }

    // Clasificar canales para coincidir con las reglas
    const channels = ['app_todas', 'app_cercania'];
    // Distribuir 10 de WhatsApp
    if (index % 3 === 0) channels.push('whatsapp');
    // Distribuir 4 de Flash
    const isFlash = index === 0 || index === 8 || index === 14 || index === 25;

    return {
      id: `demo-off-${index + 1}`,
      wholesalerId: m.id,
      productId: p.id,
      wholesalePrice: p.price,
      stockQty: p.stock,
      isActive: true,
      channels,
      featuredEnabled: index % 6 === 0,
      flashDealEnabled: isFlash,
      flashDealPrice: isFlash ? Math.round(p.price * 0.8) : null,
      flashDealStartAt: isFlash ? new Date() : null,
      flashDealDurationMinutes: 120,
      hasDelivery: m.offersDelivery,
      distance: Math.round((Math.random() * 12 + 1) * 10) / 10,
      product: {
        id: p.id,
        name: p.name,
        brand: p.brand,
        minimumOrderQty: p.minQty,
        category: {
          name: p.cat
        }
      },
      wholesaler: {
        id: m.id,
        storeName: m.storeName,
        whatsappNumber: m.whatsappNumber
      }
    };
  });
}

export function getDemoReservas() {
  const offers = getDemoOfertas();
  const minoristas = getDemoMinoristas();
  const mayoristas = getDemoMayoristas();

  const statuses = ['pending_mayorista', 'confirmed', 'COMPLETADO', 'rejected', 'cancelled'];

  return Array.from({ length: 12 }, (_, i) => {
    const offer = offers[i % offers.length];
    const minorista = minoristas[i % minoristas.length];
    const qty = offer.product.minimumOrderQty * 2;
    const totalAmount = Number(offer.wholesalePrice) * qty;

    return {
      id: `demo-ord-${i + 1}`,
      retailerId: minorista.id,
      wholesalerId: offer.wholesalerId,
      offerId: offer.id,
      status: statuses[i % statuses.length],
      totalAmount,
      createdAt: new Date(Date.now() - (i * 12 * 60 * 60 * 1000)),
      updatedAt: new Date(),
      deliveryType: i % 2 === 0 ? 'DOMICILIO' : 'RETIRO',
      paymentMethod: 'EFECTIVO',
      paymentStatus: i % 3 === 0 ? 'PAID' : 'PENDING',
      notes: i === 0 ? 'Favor de entregar por la mañana.' : null,
      retailer: {
        id: minorista.id,
        storeName: minorista.storeName,
        whatsappNumber: minorista.whatsappNumber
      },
      wholesaler: mayoristas.find(m => m.id === offer.wholesalerId),
      items: [
        {
          id: `demo-item-${i + 1}`,
          productId: offer.product.id,
          quantity: qty,
          unitPrice: offer.wholesalePrice,
          product: offer.product
        }
      ]
    };
  });
}

export function getDemoMetricas(mayoristaId: string) {
  // Retornar métricas simuladas según el mayorista
  if (mayoristaId === 'demo-m-1') {
    return {
      waViews: 156,
      appViews: 89,
      consultations: 24,
      reservations: 15,
      totalViews: 245,
      conversionRate: '6.1',
      trend: [
        { name: 'Lun', waViews: 12, appViews: 8, reservations: 1 },
        { name: 'Mar', waViews: 18, appViews: 10, reservations: 2 },
        { name: 'Mie', waViews: 24, appViews: 15, reservations: 3 },
        { name: 'Jue', waViews: 20, appViews: 12, reservations: 2 },
        { name: 'Vie', waViews: 32, appViews: 18, reservations: 3 },
        { name: 'Sab', waViews: 38, appViews: 20, reservations: 4 },
        { name: 'Dom', waViews: 12, appViews: 6, reservations: 0 }
      ],
      topProducts: [
        { name: 'Coca Cola 2.25L Retornable', views: 82, reservations: 10, conversion: '12.2' },
        { name: 'Cerveza Salta Rubia 1L', views: 56, reservations: 5, conversion: '8.9' }
      ]
    };
  } else if (mayoristaId === 'demo-m-2') {
    return {
      waViews: 240,
      appViews: 120,
      consultations: 38,
      reservations: 23,
      totalViews: 360,
      conversionRate: '6.4',
      trend: [
        { name: 'Lun', waViews: 22, appViews: 10, reservations: 2 },
        { name: 'Mar', waViews: 28, appViews: 15, reservations: 3 },
        { name: 'Mie', waViews: 35, appViews: 20, reservations: 4 },
        { name: 'Jue', waViews: 32, appViews: 18, reservations: 3 },
        { name: 'Vie', waViews: 45, appViews: 25, reservations: 5 },
        { name: 'Sab', waViews: 58, appViews: 22, reservations: 5 },
        { name: 'Dom', waViews: 20, appViews: 10, reservations: 1 }
      ],
      topProducts: [
        { name: 'Alfajor Guaymallen Chocolate', views: 110, reservations: 15, conversion: '13.6' },
        { name: 'Marlboro Red Box 20', views: 78, reservations: 8, conversion: '10.2' }
      ]
    };
  } else {
    return {
      waViews: 92,
      appViews: 45,
      consultations: 12,
      reservations: 8,
      totalViews: 137,
      conversionRate: '5.8',
      trend: [
        { name: 'Lun', waViews: 8, appViews: 4, reservations: 1 },
        { name: 'Mar', waViews: 12, appViews: 6, reservations: 1 },
        { name: 'Mie', waViews: 15, appViews: 8, reservations: 1 },
        { name: 'Jue', waViews: 10, appViews: 5, reservations: 0 },
        { name: 'Vie', waViews: 22, appViews: 10, reservations: 2 },
        { name: 'Sab', waViews: 25, appViews: 12, reservations: 3 },
        { name: 'Dom', waViews: 0, appViews: 0, reservations: 0 }
      ],
      topProducts: [
        { name: 'Detergente Ala Limón 500ml', views: 48, reservations: 5, conversion: '10.4' },
        { name: 'Shampoo Dove Reconstrucción', views: 24, reservations: 3, conversion: '12.5' }
      ]
    };
  }
}

export function getDemoTransacciones(userId: string) {
  return [
    { id: 1, type: 'welcome_bonus', amount: 50, balanceAfter: 50, description: 'Bono de bienvenida', createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
    { id: 2, type: 'consumption', amount: -3, balanceAfter: 47, description: 'Publicación de Coca Cola en WhatsApp', createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
    { id: 3, type: 'purchase', amount: 150, balanceAfter: 197, description: 'Compra de Pack Básico (150 créditos)', createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
    { id: 4, type: 'consumption', amount: -5, balanceAfter: 192, description: 'Oferta Relámpago activa', createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }
  ];
}

