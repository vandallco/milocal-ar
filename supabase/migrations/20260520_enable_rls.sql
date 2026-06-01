-- ============================================================
-- Migraci�n SQL: Habilitar Row Level Security (RLS)
-- Fecha: 2026-05-20 | Revisi�n: 2026-05-20 (supabase2)
-- Proyecto: Ofertar
--
-- NOTAS IMPORTANTES:
-- 1. Prisma usa service_role ? bypassa RLS autom�ticamente.
--    Las policies solo aplican a llamadas con anon/user JWT.
-- 2. Todos los CREATE/UPDATE de datos cr�ticos (orders, wallets,
--    transactions) ocurren desde Server Actions (Prisma) ? server-side.
-- 3. user_profiles no tiene policy INSERT intencionalmente.
--    El registro se hace 100% server-side (src/lib/auth.ts y
--    src/app/actions/auth.ts usan prisma.userProfile.create).
-- 4. wallets y wallet_movements NO tienen policies INSERT/UPDATE/DELETE
--    para 'authenticated'. Solo el servidor (service_role) puede
--    modificar saldos. Esto es intencional y cr�tico para seguridad.
-- ============================================================

-- ==========================================
-- 0. FUNCIONES AUXILIARES (SECURITY DEFINER)
-- ==========================================
-- Evitan recursi�n infinita al consultar user_profiles dentro de
-- sus propias policies. Corren con privilegios del creador (sin RLS).

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = (SELECT auth.uid())::text AND role = 'ADMIN'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(required_role public."Role")
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = (SELECT auth.uid())::text AND role = required_role
  );
$$;


-- ==========================================
-- 1. ACTIVAR RLS EN TODAS LAS TABLAS
-- ==========================================

DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', r.tablename);
    END LOOP;
END $$;


-- ==========================================
-- 2. ELIMINAR POLICIES EXISTENTES (idempotencia)
-- ==========================================

DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public') LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', r.policyname, r.tablename);
    END LOOP;
END $$;


-- ==========================================
-- 3. POLICIES POR GRUPOS
-- ==========================================

--------------------------------------------
-- GRUPO A: Tablas P�blicas
-- Lectura para autenticados, escritura solo ADMIN
--------------------------------------------

-- categories
DROP POLICY IF EXISTS "Lectura categor�as para autenticados" ON public.categories;
DROP POLICY IF EXISTS "Escritura categor�as solo admin" ON public.categories;
CREATE POLICY "Lectura categor�as para autenticados" ON public.categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura categor�as solo admin" ON public.categories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- master_products
DROP POLICY IF EXISTS "Lectura productos para autenticados" ON public.master_products;
DROP POLICY IF EXISTS "Escritura productos solo admin" ON public.master_products;
CREATE POLICY "Lectura productos para autenticados" ON public.master_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura productos solo admin" ON public.master_products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- provinces
DROP POLICY IF EXISTS "Lectura provincias para autenticados" ON public.provinces;
DROP POLICY IF EXISTS "Escritura provincias solo admin" ON public.provinces;
CREATE POLICY "Lectura provincias para autenticados" ON public.provinces FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura provincias solo admin" ON public.provinces FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- cities
DROP POLICY IF EXISTS "Lectura ciudades para autenticados" ON public.cities;
DROP POLICY IF EXISTS "Escritura ciudades solo admin" ON public.cities;
CREATE POLICY "Lectura ciudades para autenticados" ON public.cities FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura ciudades solo admin" ON public.cities FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- system_configs
DROP POLICY IF EXISTS "Lectura configuraciones sistema para autenticados" ON public.system_configs;
DROP POLICY IF EXISTS "Escritura configuraciones sistema solo admin" ON public.system_configs;
CREATE POLICY "Lectura configuraciones sistema para autenticados" ON public.system_configs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura configuraciones sistema solo admin" ON public.system_configs FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- news_posts
DROP POLICY IF EXISTS "Lectura noticias para autenticados" ON public.news_posts;
DROP POLICY IF EXISTS "Escritura noticias solo admin" ON public.news_posts;
CREATE POLICY "Lectura noticias para autenticados" ON public.news_posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura noticias solo admin" ON public.news_posts FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ad_slots
DROP POLICY IF EXISTS "Lectura espacios publicidad para autenticados" ON public.ad_slots;
DROP POLICY IF EXISTS "Escritura espacios publicidad solo admin" ON public.ad_slots;
CREATE POLICY "Lectura espacios publicidad para autenticados" ON public.ad_slots FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura espacios publicidad solo admin" ON public.ad_slots FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- promotions
DROP POLICY IF EXISTS "Lectura promociones para autenticados" ON public.promotions;
DROP POLICY IF EXISTS "Escritura promociones solo admin" ON public.promotions;
CREATE POLICY "Lectura promociones para autenticados" ON public.promotions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura promociones solo admin" ON public.promotions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- product_tier_prices
DROP POLICY IF EXISTS "Lectura precios por nivel para autenticados" ON public.product_tier_prices;
DROP POLICY IF EXISTS "Escritura precios por nivel solo admin" ON public.product_tier_prices;
CREATE POLICY "Lectura precios por nivel para autenticados" ON public.product_tier_prices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Escritura precios por nivel solo admin" ON public.product_tier_prices FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--------------------------------------------
-- GRUPO B: Tablas del Usuario Propio
-- Cada usuario gestiona solo sus datos
--------------------------------------------

-- user_profiles
-- NOTA DE SEGURIDAD: No hay policy INSERT intencionalmente.
-- El registro es 100% server-side: src/lib/auth.ts (OAuth) y
-- src/app/actions/auth.ts (credentials) usan prisma.userProfile.create()
-- que corre con service_role y bypassa RLS.
DROP POLICY IF EXISTS "Lectura perfil propio o admin" ON public.user_profiles;
DROP POLICY IF EXISTS "Actualizar perfil propio sin cambiar rol" ON public.user_profiles;
CREATE POLICY "Lectura perfil propio o admin" ON public.user_profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid())::text OR public.is_admin());
CREATE POLICY "Actualizar perfil propio sin cambiar rol" ON public.user_profiles
  FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())::text)
  WITH CHECK (id = (SELECT auth.uid())::text AND role IS NOT DISTINCT FROM (SELECT role FROM public.user_profiles WHERE id = (SELECT auth.uid())::text));

-- notifications
DROP POLICY IF EXISTS "Gesti�n notificaciones propias" ON public.notifications;
CREATE POLICY "Gesti�n notificaciones propias" ON public.notifications
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- notification_configs
DROP POLICY IF EXISTS "Gesti�n configuraci�n notificaciones propias" ON public.notification_configs;
CREATE POLICY "Gesti�n configuraci�n notificaciones propias" ON public.notification_configs
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- reminders
DROP POLICY IF EXISTS "Gesti�n recordatorios propios" ON public.reminders;
CREATE POLICY "Gesti�n recordatorios propios" ON public.reminders
  FOR ALL TO authenticated USING ("retailerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("retailerId" = (SELECT auth.uid())::text);

-- user_addresses
DROP POLICY IF EXISTS "Gesti�n direcciones propias" ON public.user_addresses;
CREATE POLICY "Gesti�n direcciones propias" ON public.user_addresses
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- premium_subscriptions
DROP POLICY IF EXISTS "Gesti�n suscripci�n premium propia" ON public.premium_subscriptions;
CREATE POLICY "Gesti�n suscripci�n premium propia" ON public.premium_subscriptions
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- trust_scores
DROP POLICY IF EXISTS "Lectura trust score propio o admin" ON public.trust_scores;
CREATE POLICY "Lectura trust score propio o admin" ON public.trust_scores
  FOR SELECT TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin());

-- wallets
-- NOTA DE SEGURIDAD CR�TICA: Solo SELECT para usuarios autenticados.
-- NO hay policies INSERT, UPDATE ni DELETE para 'authenticated'.
-- Los wallets solo se crean y modifican desde el servidor (service_role)
-- para evitar que usuarios inyecten saldo falso desde el cliente.
-- La columna clave es "wholesalerId" (FK a user_profiles.id).
DROP POLICY IF EXISTS "Lectura billetera propia o admin" ON public.wallets;
CREATE POLICY "Lectura billetera propia o admin" ON public.wallets
  FOR SELECT TO authenticated USING ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin());

-- wallet_movements
-- NOTA DE SEGURIDAD CR�TICA: Solo SELECT para usuarios autenticados.
-- Los movimientos son inmutables - no se pueden insertar, modificar ni
-- eliminar desde el cliente. Solo el servidor (service_role) los crea.
DROP POLICY IF EXISTS "Lectura movimientos billetera propios o admin" ON public.wallet_movements;
CREATE POLICY "Lectura movimientos billetera propios o admin" ON public.wallet_movements
  FOR SELECT TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.wallets w WHERE w.id = "walletId" AND w."wholesalerId" = (SELECT auth.uid())::text)
  );

-- push_tokens
DROP POLICY IF EXISTS "Gesti�n push tokens propios" ON public.push_tokens;
CREATE POLICY "Gesti�n push tokens propios" ON public.push_tokens
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- referral_codes
DROP POLICY IF EXISTS "Gesti�n c�digos de referido propios" ON public.referral_codes;
CREATE POLICY "Gesti�n c�digos de referido propios" ON public.referral_codes
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- referrals
DROP POLICY IF EXISTS "Lectura referidos propios" ON public.referrals;
CREATE POLICY "Lectura referidos propios" ON public.referrals
  FOR SELECT TO authenticated USING (
    "referredId" = (SELECT auth.uid())::text OR
    EXISTS (SELECT 1 FROM public.referral_codes rc WHERE rc.code = "referrerCode" AND rc."userId" = (SELECT auth.uid())::text) OR
    public.is_admin()
  );

-- news_likes
DROP POLICY IF EXISTS "Lectura likes noticias para autenticados" ON public.news_likes;
DROP POLICY IF EXISTS "Gesti�n likes noticias por usuario" ON public.news_likes;
CREATE POLICY "Lectura likes noticias para autenticados" ON public.news_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Gesti�n likes noticias por usuario" ON public.news_likes
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text)
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- alerts
DROP POLICY IF EXISTS "Gesti�n alertas propias" ON public.alerts;
CREATE POLICY "Gesti�n alertas propias" ON public.alerts
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text)
  WITH CHECK ("userId" = (SELECT auth.uid())::text);

-- points_ledger
DROP POLICY IF EXISTS "Lectura puntos propios o admin" ON public.points_ledger;
CREATE POLICY "Lectura puntos propios o admin" ON public.points_ledger
  FOR SELECT TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin());

-- follows
DROP POLICY IF EXISTS "Gesti�n follows propios" ON public.follows;
DROP POLICY IF EXISTS "Lectura follows p�blicos" ON public.follows;
CREATE POLICY "Gesti�n follows propios" ON public.follows
  FOR ALL TO authenticated USING ("followerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("followerId" = (SELECT auth.uid())::text);
CREATE POLICY "Lectura follows p�blicos" ON public.follows FOR SELECT TO authenticated USING (true);

-- favorites
DROP POLICY IF EXISTS "Gesti�n favoritos propios" ON public.favorites;
DROP POLICY IF EXISTS "Lectura favoritos propios" ON public.favorites;
CREATE POLICY "Gesti�n favoritos propios" ON public.favorites
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text);
CREATE POLICY "Lectura favoritos propios" ON public.favorites
  FOR SELECT TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin());

-- retail_stock
DROP POLICY IF EXISTS "Gesti�n stock minorista propio" ON public.retail_stock;
CREATE POLICY "Gesti�n stock minorista propio" ON public.retail_stock
  FOR ALL TO authenticated USING ("retailerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("retailerId" = (SELECT auth.uid())::text OR public.is_admin());

-- retail_sales
DROP POLICY IF EXISTS "Gesti�n ventas minorista propias" ON public.retail_sales;
CREATE POLICY "Gesti�n ventas minorista propias" ON public.retail_sales
  FOR ALL TO authenticated USING ("retailerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("retailerId" = (SELECT auth.uid())::text OR public.is_admin());

-- retail_sale_items
DROP POLICY IF EXISTS "Gesti�n items venta minorista propios" ON public.retail_sale_items;
CREATE POLICY "Gesti�n items venta minorista propios" ON public.retail_sale_items
  FOR ALL TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.retail_sales rs WHERE rs.id = "saleId" AND rs."retailerId" = (SELECT auth.uid())::text)
  );

-- customers
DROP POLICY IF EXISTS "Gesti�n clientes propios" ON public.customers;
CREATE POLICY "Gesti�n clientes propios" ON public.customers
  FOR ALL TO authenticated USING ("retailerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("retailerId" = (SELECT auth.uid())::text OR public.is_admin());

-- external_integrations
DROP POLICY IF EXISTS "Gesti�n integraciones externas propias" ON public.external_integrations;
CREATE POLICY "Gesti�n integraciones externas propias" ON public.external_integrations
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text OR public.is_admin());

-- integration_keys
DROP POLICY IF EXISTS "Gesti�n claves de integraci�n propias" ON public.integration_keys;
CREATE POLICY "Gesti�n claves de integraci�n propias" ON public.integration_keys
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text OR public.is_admin());


--------------------------------------------
-- GRUPO C: Tablas de Mayoristas / F�bricas
-- Acceso al due�o y al ADMIN
--------------------------------------------

-- price_lists
DROP POLICY IF EXISTS "Gesti�n listas de precios propias" ON public.price_lists;
CREATE POLICY "Gesti�n listas de precios propias" ON public.price_lists
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text OR public.is_admin());

-- price_list_items
DROP POLICY IF EXISTS "Gesti�n items lista de precios" ON public.price_list_items;
CREATE POLICY "Gesti�n items lista de precios" ON public.price_list_items
  FOR ALL TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.price_lists pl WHERE pl.id = "priceListId" AND pl."userId" = (SELECT auth.uid())::text)
  );

-- inventory
DROP POLICY IF EXISTS "Gesti�n inventario propio o admin" ON public.inventory;
DROP POLICY IF EXISTS "Lectura inventario para autenticados" ON public.inventory;
CREATE POLICY "Gesti�n inventario propio o admin" ON public.inventory
  FOR ALL TO authenticated USING ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin());
CREATE POLICY "Lectura inventario para autenticados" ON public.inventory
  FOR SELECT TO authenticated USING (true);

-- offers
DROP POLICY IF EXISTS "Gesti�n ofertas propias o admin" ON public.offers;
DROP POLICY IF EXISTS "Lectura ofertas para autenticados" ON public.offers;
CREATE POLICY "Gesti�n ofertas propias o admin" ON public.offers
  FOR ALL TO authenticated USING ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin());
CREATE POLICY "Lectura ofertas para autenticados" ON public.offers
  FOR SELECT TO authenticated USING (true);

-- factory_offers
DROP POLICY IF EXISTS "Gesti�n ofertas f�brica propias o admin" ON public.factory_offers;
DROP POLICY IF EXISTS "Lectura ofertas de f�brica para autenticados" ON public.factory_offers;
CREATE POLICY "Gesti�n ofertas f�brica propias o admin" ON public.factory_offers
  FOR ALL TO authenticated USING ("factoryId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("factoryId" = (SELECT auth.uid())::text OR public.is_admin());
CREATE POLICY "Lectura ofertas de f�brica para autenticados" ON public.factory_offers
  FOR SELECT TO authenticated USING (true);

-- raw_materials
DROP POLICY IF EXISTS "Gesti�n materias primas propias" ON public.raw_materials;
CREATE POLICY "Gesti�n materias primas propias" ON public.raw_materials
  FOR ALL TO authenticated USING ("factoryId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("factoryId" = (SELECT auth.uid())::text OR public.is_admin());

-- warehouses
DROP POLICY IF EXISTS "Gesti�n dep�sitos propios" ON public.warehouses;
CREATE POLICY "Gesti�n dep�sitos propios" ON public.warehouses
  FOR ALL TO authenticated USING ("ownerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("ownerId" = (SELECT auth.uid())::text OR public.is_admin());

-- shipping_zones
DROP POLICY IF EXISTS "Gesti�n zonas de env�o propias" ON public.shipping_zones;
CREATE POLICY "Gesti�n zonas de env�o propias" ON public.shipping_zones
  FOR ALL TO authenticated USING ("sellerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("sellerId" = (SELECT auth.uid())::text OR public.is_admin());

-- production_batches
DROP POLICY IF EXISTS "Gesti�n lotes de producci�n f�brica o admin" ON public.production_batches;
CREATE POLICY "Gesti�n lotes de producci�n f�brica o admin" ON public.production_batches
  FOR ALL TO authenticated USING (
    public.is_admin() OR
    EXISTS (
      SELECT 1 FROM public.master_products mp
      WHERE mp.id = "productId" AND (mp."factoryId" = (SELECT auth.uid())::text OR mp."supplierId" = (SELECT auth.uid())::text)
    )
  );

-- wholesaler_clients
DROP POLICY IF EXISTS "Gesti�n cartera de clientes propia" ON public.wholesaler_clients;
CREATE POLICY "Gesti�n cartera de clientes propia" ON public.wholesaler_clients
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("userId" = (SELECT auth.uid())::text OR public.is_admin());

-- product_shares
DROP POLICY IF EXISTS "Gesti�n compartidos de producto propios" ON public.product_shares;
DROP POLICY IF EXISTS "Lectura compartidos de producto" ON public.product_shares;
CREATE POLICY "Gesti�n compartidos de producto propios" ON public.product_shares
  FOR ALL TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin());
CREATE POLICY "Lectura compartidos de producto" ON public.product_shares FOR SELECT TO authenticated USING (true);


--------------------------------------------
-- GRUPO D: Operaciones Cruzadas
-- (�rdenes, mensajes, transacciones, reservas, etc.)
--------------------------------------------

-- flash_deals
-- FIX 3: Policies granulares por rol para filtrado correcto por ciudad.
-- Los minoristas solo ven deals activos cuya ciudad est� en su perfil.
-- La tabla pivot _FlashDealTargetCities tiene: A = flash_deal.id, B = city.id
DROP POLICY IF EXISTS "Gesti�n ofertas rel�mpago propias o admin" ON public.flash_deals;
DROP POLICY IF EXISTS "Lectura ofertas rel�mpago activas" ON public.flash_deals;
DROP POLICY IF EXISTS "Minorista lee deals activos de su ciudad" ON public.flash_deals;
DROP POLICY IF EXISTS "Mayorista y F�brica leen sus propios deals" ON public.flash_deals;
DROP POLICY IF EXISTS "Admin lee todos los deals" ON public.flash_deals;

-- Mayorista/F�brica: gestiona y ve todos sus propios deals (activos e inactivos)
CREATE POLICY "Gesti�n ofertas rel�mpago propias o admin" ON public.flash_deals
  FOR ALL TO authenticated USING ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin());

-- Minorista: solo ve deals activos cuya ciudad est� en su cityId
-- Cruza _FlashDealTargetCities (A = dealId, B = cityId) con user_profiles.cityId
CREATE POLICY "Minorista lee deals activos de su ciudad" ON public.flash_deals
  FOR SELECT TO authenticated USING (
    "isActive" = true
    AND EXISTS (
      SELECT 1 FROM public."_FlashDealTargetCities" fdtc
      WHERE fdtc."A" = id
        AND fdtc."B" IN (
          SELECT up."cityId" FROM public.user_profiles up
          WHERE up.id = (SELECT auth.uid())::text
            AND up."cityId" IS NOT NULL
        )
    )
  );

-- deal_reservations
DROP POLICY IF EXISTS "Gesti�n reservas de ofertas" ON public.deal_reservations;
CREATE POLICY "Gesti�n reservas de ofertas" ON public.deal_reservations
  FOR ALL TO authenticated USING (
    "retailerId" = (SELECT auth.uid())::text OR
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.flash_deals fd WHERE fd.id = "dealId" AND fd."wholesalerId" = (SELECT auth.uid())::text)
  );

-- orders
-- FIX 6: Separar FOR ALL en operaciones granulares por seguridad.
-- Orders se crean exclusivamente desde Server Actions (checkout.ts,
-- flash-deals.ts, recurring-orders.ts) ? todos usan Prisma server-side.
-- Un usuario autenticado puede LEER sus �rdenes propias.
-- Solo ADMIN puede modificar o eliminar �rdenes.
DROP POLICY IF EXISTS "Gesti�n �rdenes involucradas o admin" ON public.orders;
DROP POLICY IF EXISTS "Lectura �rdenes involucradas" ON public.orders;
DROP POLICY IF EXISTS "Admin gestiona todas las �rdenes" ON public.orders;

CREATE POLICY "Lectura �rdenes involucradas" ON public.orders
  FOR SELECT TO authenticated USING (
    "retailerId" = (SELECT auth.uid())::text OR
    "wholesalerId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );
CREATE POLICY "Admin gestiona todas las �rdenes" ON public.orders
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- order_items
DROP POLICY IF EXISTS "Gesti�n items orden involucrados" ON public.order_items;
DROP POLICY IF EXISTS "Lectura items orden involucrados" ON public.order_items;
CREATE POLICY "Lectura items orden involucrados" ON public.order_items
  FOR SELECT TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = "orderId" AND (o."retailerId" = (SELECT auth.uid())::text OR o."wholesalerId" = (SELECT auth.uid())::text))
  );
-- Solo admin puede crear/modificar order_items (los crea el servidor)
CREATE POLICY "Admin gestiona items de �rdenes" ON public.order_items
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- transactions
-- FIX 6: Transacciones son inmutables desde el cliente.
-- Solo el servidor (service_role) las crea y modifica.
DROP POLICY IF EXISTS "Gesti�n transacciones involucradas o admin" ON public.transactions;
DROP POLICY IF EXISTS "Lectura transacciones involucradas" ON public.transactions;
DROP POLICY IF EXISTS "Admin gestiona todas las transacciones" ON public.transactions;

CREATE POLICY "Lectura transacciones involucradas" ON public.transactions
  FOR SELECT TO authenticated USING (
    "buyerId" = (SELECT auth.uid())::text OR
    "vendorId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );
CREATE POLICY "Admin gestiona todas las transacciones" ON public.transactions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- conversations (pivot: _UserConversations)
DROP POLICY IF EXISTS "Gesti�n conversaciones para participantes o admin" ON public.conversations;
CREATE POLICY "Gesti�n conversaciones para participantes o admin" ON public.conversations
  FOR ALL TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public."_UserConversations" uc WHERE uc."B" = id AND uc."A" = (SELECT auth.uid())::text)
  );

-- messages
DROP POLICY IF EXISTS "Gesti�n mensajes en conversaci�n propia o admin" ON public.messages;
CREATE POLICY "Gesti�n mensajes en conversaci�n propia o admin" ON public.messages
  FOR ALL TO authenticated USING (
    "senderId" = (SELECT auth.uid())::text OR
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public."_UserConversations" uc WHERE uc."B" = "conversationId" AND uc."A" = (SELECT auth.uid())::text)
  );

-- disputes
DROP POLICY IF EXISTS "Gesti�n disputas involucradas o admin" ON public.disputes;
CREATE POLICY "Gesti�n disputas involucradas o admin" ON public.disputes
  FOR ALL TO authenticated USING (
    "reporterId" = (SELECT auth.uid())::text OR
    "reportedId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- invoices (ya tiene solo SELECT - correcto, no modificar)
DROP POLICY IF EXISTS "Lectura facturas involucradas o admin" ON public.invoices;
CREATE POLICY "Lectura facturas involucradas o admin" ON public.invoices
  FOR SELECT TO authenticated USING (
    "issuerId" = (SELECT auth.uid())::text OR
    "receiverId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- invoice_items (ya tiene solo SELECT - correcto, no modificar)
DROP POLICY IF EXISTS "Lectura items factura involucrados o admin" ON public.invoice_items;
CREATE POLICY "Lectura items factura involucrados o admin" ON public.invoice_items
  FOR SELECT TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = "invoiceId" AND (i."issuerId" = (SELECT auth.uid())::text OR i."receiverId" = (SELECT auth.uid())::text))
  );

-- claims
DROP POLICY IF EXISTS "Gesti�n reclamos propios o admin" ON public.claims;
CREATE POLICY "Gesti�n reclamos propios o admin" ON public.claims
  FOR ALL TO authenticated USING (
    "retailerId" = (SELECT auth.uid())::text OR
    "supplierId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- return_requests
DROP POLICY IF EXISTS "Gesti�n solicitudes devoluci�n propias o admin" ON public.return_requests;
CREATE POLICY "Gesti�n solicitudes devoluci�n propias o admin" ON public.return_requests
  FOR ALL TO authenticated USING (
    "retailerId" = (SELECT auth.uid())::text OR
    "supplierId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- order_chats
DROP POLICY IF EXISTS "Gesti�n chats de orden involucrados o admin" ON public.order_chats;
CREATE POLICY "Gesti�n chats de orden involucrados o admin" ON public.order_chats
  FOR ALL TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = "orderId" AND (o."retailerId" = (SELECT auth.uid())::text OR o."wholesalerId" = (SELECT auth.uid())::text))
  );

-- order_chat_messages
DROP POLICY IF EXISTS "Gesti�n mensajes chat orden" ON public.order_chat_messages;
CREATE POLICY "Gesti�n mensajes chat orden" ON public.order_chat_messages
  FOR ALL TO authenticated USING (
    "senderId" = (SELECT auth.uid())::text OR
    public.is_admin() OR
    EXISTS (
      SELECT 1 FROM public.order_chats oc
      JOIN public.orders o ON o.id = oc."orderId"
      WHERE oc.id = "chatId" AND (o."retailerId" = (SELECT auth.uid())::text OR o."wholesalerId" = (SELECT auth.uid())::text)
    )
  );

-- pre_sale_chats
DROP POLICY IF EXISTS "Gesti�n chats pre-venta involucrados o admin" ON public.pre_sale_chats;
CREATE POLICY "Gesti�n chats pre-venta involucrados o admin" ON public.pre_sale_chats
  FOR ALL TO authenticated USING (
    "buyerId" = (SELECT auth.uid())::text OR
    "sellerId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- pre_sale_chat_messages
DROP POLICY IF EXISTS "Gesti�n mensajes chat pre-venta" ON public.pre_sale_chat_messages;
CREATE POLICY "Gesti�n mensajes chat pre-venta" ON public.pre_sale_chat_messages
  FOR ALL TO authenticated USING (
    "senderId" = (SELECT auth.uid())::text OR
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.pre_sale_chats psc WHERE psc.id = "chatId" AND (psc."buyerId" = (SELECT auth.uid())::text OR psc."sellerId" = (SELECT auth.uid())::text))
  );

-- recurring_orders
DROP POLICY IF EXISTS "Gesti�n pedidos recurrentes involucrados o admin" ON public.recurring_orders;
CREATE POLICY "Gesti�n pedidos recurrentes involucrados o admin" ON public.recurring_orders
  FOR ALL TO authenticated USING (
    "retailerId" = (SELECT auth.uid())::text OR
    "wholesalerId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- reviews
DROP POLICY IF EXISTS "Gesti�n rese�as involucradas o admin" ON public.reviews;
CREATE POLICY "Gesti�n rese�as involucradas o admin" ON public.reviews
  FOR ALL TO authenticated USING (
    "reviewerId" = (SELECT auth.uid())::text OR
    "reviewedId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- factory_reviews
DROP POLICY IF EXISTS "Gesti�n rese�as f�brica involucradas o admin" ON public.factory_reviews;
CREATE POLICY "Gesti�n rese�as f�brica involucradas o admin" ON public.factory_reviews
  FOR ALL TO authenticated USING (
    "reviewerId" = (SELECT auth.uid())::text OR
    "reviewedId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- factory_orders
DROP POLICY IF EXISTS "Gesti�n �rdenes f�brica involucradas o admin" ON public.factory_orders;
CREATE POLICY "Gesti�n �rdenes f�brica involucradas o admin" ON public.factory_orders
  FOR ALL TO authenticated USING (
    "buyerId" = (SELECT auth.uid())::text OR
    "factoryId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- factory_order_items
DROP POLICY IF EXISTS "Gesti�n items orden f�brica" ON public.factory_order_items;
CREATE POLICY "Gesti�n items orden f�brica" ON public.factory_order_items
  FOR ALL TO authenticated USING (
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.factory_orders fo WHERE fo.id = "factoryOrderId" AND (fo."buyerId" = (SELECT auth.uid())::text OR fo."factoryId" = (SELECT auth.uid())::text))
  );

-- purchase_orders
DROP POLICY IF EXISTS "Gesti�n �rdenes de compra involucradas o admin" ON public.purchase_orders;
CREATE POLICY "Gesti�n �rdenes de compra involucradas o admin" ON public.purchase_orders
  FOR ALL TO authenticated USING (
    "buyerId" = (SELECT auth.uid())::text OR
    "supplierId" = (SELECT auth.uid())::text OR
    public.is_admin()
  );

-- coupons
DROP POLICY IF EXISTS "Gesti�n cupones propios o admin" ON public.coupons;
DROP POLICY IF EXISTS "Lectura cupones activos para autenticados" ON public.coupons;
CREATE POLICY "Gesti�n cupones propios o admin" ON public.coupons
  FOR ALL TO authenticated USING ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin())
  WITH CHECK ("wholesalerId" = (SELECT auth.uid())::text OR public.is_admin());
CREATE POLICY "Lectura cupones activos para autenticados" ON public.coupons
  FOR SELECT TO authenticated USING ("isActive" = true OR "wholesalerId" = (SELECT auth.uid())::text OR public.is_admin());

-- coupon_usages
-- FIX 6: Separar en SELECT + INSERT solamente.
-- Los usos de cupones se registran server-side pero el usuario puede leer los suyos.
-- No debe existir UPDATE ni DELETE para 'authenticated'.
DROP POLICY IF EXISTS "Gesti�n usos cup�n propios o admin" ON public.coupon_usages;
DROP POLICY IF EXISTS "Lectura usos cup�n propios" ON public.coupon_usages;

CREATE POLICY "Lectura usos cup�n propios" ON public.coupon_usages
  FOR SELECT TO authenticated USING ("userId" = (SELECT auth.uid())::text OR public.is_admin());


--------------------------------------------
-- GRUPO E: Tablas del Sistema (Solo ADMIN)
--------------------------------------------

-- system_errors
DROP POLICY IF EXISTS "Acceso exclusivo admin system_errors" ON public.system_errors;
CREATE POLICY "Acceso exclusivo admin system_errors" ON public.system_errors FOR ALL TO authenticated USING (public.is_admin());

-- activity_logs
DROP POLICY IF EXISTS "Acceso exclusivo admin activity_logs" ON public.activity_logs;
CREATE POLICY "Acceso exclusivo admin activity_logs" ON public.activity_logs FOR ALL TO authenticated USING (public.is_admin());

-- analytics_events
DROP POLICY IF EXISTS "Acceso exclusivo admin analytics_events" ON public.analytics_events;
CREATE POLICY "Acceso exclusivo admin analytics_events" ON public.analytics_events FOR ALL TO authenticated USING (public.is_admin());

-- penalties
DROP POLICY IF EXISTS "Acceso exclusivo admin penalties" ON public.penalties;
CREATE POLICY "Acceso exclusivo admin penalties" ON public.penalties FOR ALL TO authenticated USING (public.is_admin());

-- chat_infractions
DROP POLICY IF EXISTS "Acceso exclusivo admin chat_infractions" ON public.chat_infractions;
CREATE POLICY "Acceso exclusivo admin chat_infractions" ON public.chat_infractions FOR ALL TO authenticated USING (public.is_admin());

-- fraud_alerts
DROP POLICY IF EXISTS "Acceso exclusivo admin fraud_alerts" ON public.fraud_alerts;
CREATE POLICY "Acceso exclusivo admin fraud_alerts" ON public.fraud_alerts FOR ALL TO authenticated USING (public.is_admin());

-- registration_attempts
DROP POLICY IF EXISTS "Acceso exclusivo admin registration_attempts" ON public.registration_attempts;
CREATE POLICY "Acceso exclusivo admin registration_attempts" ON public.registration_attempts FOR ALL TO authenticated USING (public.is_admin());

-- audit_notes
DROP POLICY IF EXISTS "Acceso exclusivo admin audit_notes" ON public.audit_notes;
CREATE POLICY "Acceso exclusivo admin audit_notes" ON public.audit_notes FOR ALL TO authenticated USING (public.is_admin());


--------------------------------------------
-- GRUPO F: Tablas Pivot M-M (solo admin)
-- Gestionadas exclusivamente por Prisma (service_role).
--------------------------------------------

DROP POLICY IF EXISTS "Acceso admin tablas pivot FlashDealTargetCities" ON public."_FlashDealTargetCities";
DROP POLICY IF EXISTS "Acceso admin tablas pivot FlashDealTargetProvinces" ON public."_FlashDealTargetProvinces";
DROP POLICY IF EXISTS "Acceso admin tablas pivot InventoryTargetCities" ON public."_InventoryTargetCities";
DROP POLICY IF EXISTS "Acceso admin tablas pivot InventoryTargetProvinces" ON public."_InventoryTargetProvinces";
DROP POLICY IF EXISTS "Acceso admin tablas pivot UserConversations" ON public."_UserConversations";
DROP POLICY IF EXISTS "Acceso admin tablas pivot UserTargetCities" ON public."_UserTargetCities";
DROP POLICY IF EXISTS "Acceso admin tablas pivot UserTargetProvinces" ON public."_UserTargetProvinces";

CREATE POLICY "Acceso admin tablas pivot FlashDealTargetCities" ON public."_FlashDealTargetCities" FOR ALL TO authenticated USING (public.is_admin());
CREATE POLICY "Acceso admin tablas pivot FlashDealTargetProvinces" ON public."_FlashDealTargetProvinces" FOR ALL TO authenticated USING (public.is_admin());
CREATE POLICY "Acceso admin tablas pivot InventoryTargetCities" ON public."_InventoryTargetCities" FOR ALL TO authenticated USING (public.is_admin());
CREATE POLICY "Acceso admin tablas pivot InventoryTargetProvinces" ON public."_InventoryTargetProvinces" FOR ALL TO authenticated USING (public.is_admin());
CREATE POLICY "Acceso admin tablas pivot UserConversations" ON public."_UserConversations" FOR ALL TO authenticated USING (public.is_admin());
CREATE POLICY "Acceso admin tablas pivot UserTargetCities" ON public."_UserTargetCities" FOR ALL TO authenticated USING (public.is_admin());
CREATE POLICY "Acceso admin tablas pivot UserTargetProvinces" ON public."_UserTargetProvinces" FOR ALL TO authenticated USING (public.is_admin());
