-- Crear tablas
CREATE TABLE IF NOT EXISTS "mayorista_pages" (
    "id" SERIAL PRIMARY KEY,
    "userId" TEXT NOT NULL UNIQUE REFERENCES "user_profiles"("id") ON DELETE CASCADE,
    "slug" TEXT NOT NULL UNIQUE,
    "descripcion" TEXT,
    "logoUrl" TEXT,
    "coverUrl" TEXT,
    "pedidoMinimo" DOUBLE PRECISION,
    "costoEnvio" DOUBLE PRECISION,
    "envioGratisDesde" DOUBLE PRECISION,
    "tiempoEntrega" TEXT,
    "mediosPago" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "visitCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "page_followers" (
    "id" SERIAL PRIMARY KEY,
    "pageId" INTEGER NOT NULL REFERENCES "mayorista_pages"("id") ON DELETE CASCADE,
    "followerId" TEXT NOT NULL REFERENCES "user_profiles"("id") ON DELETE CASCADE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "page_followers_pageId_followerId_key" UNIQUE("pageId", "followerId")
);

-- Agregar campos a offers
ALTER TABLE "offers" ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "offers" ADD COLUMN IF NOT EXISTS "featuredAt" TIMESTAMP(3);
ALTER TABLE "offers" ADD COLUMN IF NOT EXISTS "mayoristaPageId" INTEGER REFERENCES "mayorista_pages"("id") ON DELETE SET NULL;

-- �ndices
CREATE INDEX IF NOT EXISTS "mayorista_pages_slug_idx" ON "mayorista_pages"("slug");
CREATE INDEX IF NOT EXISTS "mayorista_pages_isActive_idx" ON "mayorista_pages"("isActive");
CREATE INDEX IF NOT EXISTS "mayorista_pages_visitCount_idx" ON "mayorista_pages"("visitCount");
CREATE INDEX IF NOT EXISTS "page_followers_followerId_idx" ON "page_followers"("followerId");

-- RLS (Habilitar seguridad a nivel de filas)
ALTER TABLE "mayorista_pages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "page_followers" ENABLE ROW LEVEL SECURITY;

-- Pol�ticas de Seguridad RLS
-- Pol�ticas mayorista_pages
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'mayorista_page_public_read') THEN
        CREATE POLICY "mayorista_page_public_read" ON "mayorista_pages" FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'mayorista_page_owner_write') THEN
        CREATE POLICY "mayorista_page_owner_write" ON "mayorista_pages" FOR ALL USING (true);
    END IF;
END $$;

-- Pol�ticas page_followers
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'page_follower_read') THEN
        CREATE POLICY "page_follower_read" ON "page_followers" FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'page_follower_user_write') THEN
        CREATE POLICY "page_follower_user_write" ON "page_followers" FOR ALL USING (true);
    END IF;
END $$;
