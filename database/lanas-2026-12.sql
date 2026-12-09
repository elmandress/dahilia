-- ============================================================
-- Dahila Crochet — catálogo de lanas para encargos (lanas-2026-12.sql)
-- Run in the Supabase SQL Editor. Idempotent: safe to re-run.
-- ============================================================
-- Pedido 08/12/2026. Anush le manda a cada clienta fotos y opciones de lana
-- por mensaje, una por una. Esto las deja en el sitio (/lanas y el armador de
-- /encargo): cada lana con su foto, sus colores, para qué sirve explicado
-- simple y, si la prenda tiene cargado cuánta lana lleva, cuánto suma.
--
-- Se cargan desde /admin/lanas pegando el link de la tienda donde se compra:
-- el admin lee nombre, precio, foto y colores de esa página y copia las fotos
-- al storage propio (la CSP del sitio no deja mostrar fotos de otros
-- dominios, y así no se rompen si la tienda cambia su página).
--
-- Cuánto suma una lana a una prenda (nunca un número inventado):
--   (precio del ovillo elegido − precio del ovillo base) × ovillos que lleva
-- Los dos datos de la prenda los carga Anush en /admin/lanas. Sin ellos, el
-- sitio no muestra ningún monto: dice que se confirma por WhatsApp.
--
-- Hasta correr esto el sitio sigue andando igual: /lanas no existe (404) y el
-- armador de /encargo funciona sin el paso de la lana.
-- ============================================================

CREATE TABLE IF NOT EXISTS yarns (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text NOT NULL,
  brand            text,
  store_name       text,
  source_url       text,
  -- 'algodon' | 'lana' | 'mezcla' | 'acrilico' | 'trapillo' | 'otra'
  fiber            text NOT NULL DEFAULT 'otra',
  -- Lo que vende la tienda como unidad: "ovillo de 100 g", "cono de 250 g"…
  unit_label       text,
  -- Precio de la tienda por unidad, en pesos. NULL = sin precio conocido.
  price_uyu        numeric(10,2),
  price_checked_at timestamptz,
  image_url        text,
  -- [{ "name": "Rosa viejo", "image_url": "https://…", "hex": "#c98b8b" }]
  colors           jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Explicación para quien no sabe de lanas (la escribe/edita Anush).
  about            text,
  active           boolean NOT NULL DEFAULT true,
  sort_order       integer NOT NULL DEFAULT 100,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_yarns_active_sort ON yarns(active, sort_order);

ALTER TABLE yarns ENABLE ROW LEVEL SECURITY;

-- Lectura pública solo de las activas; todo lo demás, solo admins.
DROP POLICY IF EXISTS "yarns_public_read" ON yarns;
CREATE POLICY "yarns_public_read" ON yarns
  FOR SELECT USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "yarns_admin_write" ON yarns;
CREATE POLICY "yarns_admin_write" ON yarns
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Cuánta lana lleva cada prenda (en el talle más chico) y con cuál se cotiza
-- el precio de lista. Con los dos cargados, el sitio calcula cuánto suma
-- otra lana; si falta alguno, no muestra monto.
ALTER TABLE products ADD COLUMN IF NOT EXISTS yarn_units numeric(5,1);
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS yarn_base_id uuid REFERENCES yarns(id) ON DELETE SET NULL;

-- Import de las tiendas pilares (scripts/lanas-pilares.mjs → lanas-pilares-2026-12.sql):
-- source_key ("balitex:1234", "simpson:3624") deja re-correr el import sin
-- duplicar; specs es la ficha técnica corta ("100% acrílico · 100 g · 280 m").
ALTER TABLE yarns ADD COLUMN IF NOT EXISTS source_key text;
ALTER TABLE yarns ADD COLUMN IF NOT EXISTS specs text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_yarns_source_key ON yarns(source_key);

-- Qué lanas se ofrecen en cada prenda y cuánto suman (desde /admin/lanas).
-- extra_uyu NULL = se calcula con la fórmula si hay datos, si no "a confirmar".
-- Una prenda sin filas acá ofrece todas las lanas activas.
CREATE TABLE IF NOT EXISTS product_yarns (
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  yarn_id    uuid NOT NULL REFERENCES yarns(id) ON DELETE CASCADE,
  extra_uyu  numeric(10,2),
  PRIMARY KEY (product_id, yarn_id)
);

ALTER TABLE product_yarns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_yarns_public_read" ON product_yarns;
CREATE POLICY "product_yarns_public_read" ON product_yarns FOR SELECT USING (true);

DROP POLICY IF EXISTS "product_yarns_admin_write" ON product_yarns;
CREATE POLICY "product_yarns_admin_write" ON product_yarns
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Verificación:
-- SELECT name, fiber, price_uyu, jsonb_array_length(colors) AS colores, active FROM yarns ORDER BY sort_order;
-- SELECT p.name, y.name, py.extra_uyu FROM product_yarns py JOIN products p ON p.id = py.product_id JOIN yarns y ON y.id = py.yarn_id;
-- SELECT name, yarn_units, yarn_base_id FROM products WHERE yarn_units IS NOT NULL;
