-- ============================================================
-- Dahila Crochet · Prender el ayudante de Anush (ayudante-de-anush-2026-12.sql)
-- Es uno solo: reemplaza a asistente-panel y asistente-cobros, que no hace falta correr.
-- Supabase → SQL Editor → pegar TODO → Run. Se puede correr de nuevo sin romper nada.
-- No borra ni cambia nada de lo que hay: solo agrega.
-- ANTES: database/seguridad-2026-09.sql, costos-produccion-2026-09.sql y
-- margen-por-prenda-2026-10.sql. Si falta alguno, este frena y no cambia nada.
-- ============================================================
-- Qué agrega:
--   * asistente_cambios: qué se cambió desde el ayudante y cómo estaba antes.
--   * asistente_aplicar(): hace todos los cambios de un pedido, o ninguno.
--     Si algo cambió desde que Anush lo vio en pantalla, frena.
--   * asistente_volver(): deja todo como estaba antes de ese cambio.
--   * asistente_borrador(): crea una prenda SIEMPRE como borrador, completa o nada.
--   * asistente_notas: lo que Anush pide y el panel no tiene, para SIAR.
--   * Tres casillas vacías para anotar lo cobrado: custom_orders.precio_uyu,
--     custom_orders.cobrado_uyu y orders.cobrado_uyu. Es una anotación: no cobra nada.
-- Las tres exigen is_admin(). Tocan solo los campos de la lista de abajo: nada
-- de cupones, cuentas, contraseñas ni mails automáticos, y no borran nada
-- (salvo sacar, al volver atrás, algo que el propio ayudante había creado).
-- De un encargo o pedido: estado, etapa, motivo, notas, archivado y quién teje.
-- NO marca ventas (eso le avisa a Meta y no tiene vuelta) ni manda mails.
-- ============================================================

DO $$
BEGIN
  IF to_regprocedure('public.is_admin()') IS NULL THEN RAISE EXCEPTION 'Falta correr antes database/seguridad-2026-09.sql. No se cambió nada.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'product_costs' AND column_name = 'margin_pct') THEN
    RAISE EXCEPTION 'Faltan correr antes database/costos-produccion-2026-09.sql y margen-por-prenda-2026-10.sql. No se cambió nada.';
  END IF;
END $$;

-- Lo cobrado. El panel no lo guardaba, así que nadie podía contestar «¿quién me debe?».
ALTER TABLE public.custom_orders ADD COLUMN IF NOT EXISTS precio_uyu  integer CHECK (precio_uyu BETWEEN 0 AND 60000);
ALTER TABLE public.custom_orders ADD COLUMN IF NOT EXISTS cobrado_uyu integer CHECK (cobrado_uyu BETWEEN 0 AND 60000);
ALTER TABLE public.orders        ADD COLUMN IF NOT EXISTS cobrado_uyu integer CHECK (cobrado_uyu BETWEEN 0 AND 60000);

CREATE TABLE IF NOT EXISTS public.asistente_cambios (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titulo    text NOT NULL,
  filas     jsonb NOT NULL,
  hecho_por uuid,
  hecho_en  timestamptz NOT NULL DEFAULT now(),
  vuelto_en timestamptz
);
ALTER TABLE public.asistente_cambios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.asistente_cambios FROM anon, authenticated;
GRANT SELECT ON public.asistente_cambios TO authenticated;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'asistente_cambios' AND policyname = 'Solo admin lee asistente_cambios') THEN
    CREATE POLICY "Solo admin lee asistente_cambios" ON public.asistente_cambios FOR SELECT TO authenticated USING (public.is_admin());
  END IF;
END $$;

-- Escribe las filas. Interna: no la puede llamar nadie desde afuera.
-- Cada fila: { tabla, id, campo, antes, despues }, con los valores como texto.
-- campo '*' crea una fila (despues = sus datos en JSON). Al volver atrás se saca.
CREATE OR REPLACE FUNCTION public._asistente_escribir(p_filas jsonb, p_volver boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  f record; tipo text; hoy text; n int; clave text; cols text[]; nombre text;
  campos constant jsonb := '{ "products.name": "text", "products.description": "text", "products.material": "text", "products.badge": "text", "products.category_id": "uuid",
      "products.collection_id": "uuid", "products.status": "text", "products.base_price_uyu": "integer", "products.discount_percent": "integer", "products.discount_active": "boolean",
      "products.is_custom_only": "boolean", "products.lead_time_weeks_min": "integer", "products.lead_time_weeks_max": "integer", "products.sort_order": "integer", "products.care_instructions": "text",
      "products.knit_hours": "numeric", "products.yarn_units": "numeric", "products.yarn_base_id": "uuid", "product_sizes.price_uyu": "integer", "product_sizes.available": "boolean",
      "product_sizes.size": "text", "product_media.is_primary": "boolean", "product_costs.labor_hours": "numeric", "product_costs.materials_cost_uyu": "integer", "product_costs.margin_pct": "numeric",
      "categories.name": "text", "categories.description": "text", "categories.sort_order": "integer", "collections.name": "text", "collections.description": "text",
      "collections.cover_url": "text", "collections.published": "boolean", "collections.coming_soon": "boolean", "collections.unlisted": "boolean", "colors.name": "text",
      "colors.hex": "text", "colors.image_url": "text", "yarns.name": "text", "yarns.brand": "text", "yarns.store_name": "text",
      "yarns.unit_label": "text", "yarns.price_uyu": "numeric", "yarns.about": "text", "yarns.active": "boolean", "yarns.image_url": "text",
      "discounts.label": "text", "discounts.percent": "integer", "discounts.active": "boolean", "testimonials.text": "text", "testimonials.author": "text",
      "testimonials.location": "text", "testimonials.product_id": "uuid", "testimonials.photo_url": "text", "weaver_applications.status": "text", "weaver_applications.admin_notes": "text",
      "weaver_applications.sample_hours": "numeric", "weaver_applications.sample_quality": "smallint", "custom_orders.status": "text", "custom_orders.admin_notes": "text", "custom_orders.archived_at": "timestamptz",
      "custom_orders.precio_uyu": "integer", "custom_orders.cobrado_uyu": "integer", "orders.status": "text", "orders.no_concreto_motivo": "text", "orders.stage": "text",
      "orders.stage_updated_at": "timestamptz", "orders.weaver_id": "uuid", "orders.cobrado_uyu": "integer" }';
  crear constant jsonb := '{"product_media": ["product_id", "url", "type", "alt", "position", "is_primary"], "product_sizes": ["product_id", "size", "price_uyu", "available", "sort_order"], "testimonials": ["text", "author", "location", "product_id"], "collections": ["name", "slug", "description", "published"], "colors": ["name", "hex", "sort_order"], "discounts": ["label", "percent", "scope", "category_id", "active"]}';
  ajustes constant text[] := ARRAY['promo_bar_text','promo_bar_enabled','promo_bar_bg','promo_bar_fg','hero_subtitle',
    'hero_title','hero_cta','process_1_title','process_1_body','process_2_title',
    'process_2_body','process_3_title','process_3_body','about_title','about_body',
    'atelier_note_text','atelier_note_enabled','queue_note_text','queue_note_enabled','free_shipping_threshold',
    'reels','hero_cta_href','hero_image_url','promo_bar_link','home_banner_enabled',
    'home_banner_eyebrow','home_banner_title','home_banner_body','home_banner_cta_label','home_banner_cta_link',
    'home_banner_image_url','drop_enabled','drop_name','drop_date','drop_teaser',
    'drop_image_url','drop_collection_slug','navidad_enabled','navidad_encargo_hasta','navidad_stock_hasta',
    'regalo_enabled','about_eyebrow','about_title_em','about_body_2','about_quote',
    'about_image_url','about_cta','about_value_1_title','about_value_1_body','about_value_2_title',
    'about_value_2_body','about_value_3_title','about_value_3_body','maker_name','maker_bio',
    'maker_photo_url','atelier_photo_1','atelier_photo_2','atelier_photo_3','atelier_note_cta_label',
    'atelier_note_cta_link','pdp_process_enabled','pdp_process_step_1_label','pdp_process_step_1_body','pdp_process_step_2_label',
    'pdp_process_step_2_body','pdp_process_step_3_label','pdp_process_step_3_body','faq_1_q','faq_1_a',
    'faq_2_q','faq_2_a','faq_3_q','faq_3_a','faq_4_q',
    'faq_4_a','faq_5_q','faq_5_a','contact_whatsapp','contact_whatsapp_url',
    'contact_instagram','contact_instagram_url','contact_location','google_business_url','google_review_url',
    'youtube_url','tiktok_url','facebook_url','pinterest_url','brand_short_intro',
    'whatsapp_float_enabled','encargos_cupos_enabled','encargos_cupos_total','encargos_cupos_taken','encargos_cupos_label',
    'size_guide_note','envio_montevideo','envio_interior','envio_retiro','shipping_estimate',
    'pdp_trust_1','pdp_trust_2','pdp_trust_3','info_shipping','info_care',
    'info_custom','info_payment','qr_thanks_eyebrow','qr_thanks_title','qr_thanks_body',
    'ig_destacado_slug','lista_drop_asunto','lista_drop_titulo','lista_drop_texto','lana_destacada'];
BEGIN
  IF jsonb_typeof(p_filas) IS DISTINCT FROM 'array' OR jsonb_array_length(p_filas) = 0 OR jsonb_array_length(p_filas) > 600 THEN
    RAISE EXCEPTION 'No hay cambios para guardar.';
  END IF;
  -- Siempre en el mismo orden, para que dos guardados a la vez no se traben.
  FOR f IN SELECT x->>'tabla' AS tabla, x->>'id' AS id, x->>'campo' AS campo, x->>'antes' AS antes, x->>'despues' AS despues
           FROM jsonb_array_elements(p_filas) x ORDER BY 1, 2, 3
  LOOP
    IF f.tabla = 'site_settings' AND f.campo = 'value' THEN
      IF f.id IS NULL OR f.id <> ALL (ajustes) THEN RAISE EXCEPTION 'Eso no se puede cambiar desde el ayudante.'; END IF;
      SELECT value INTO hoy FROM site_settings WHERE key = f.id FOR UPDATE;
      IF hoy IS DISTINCT FROM f.antes THEN RAISE EXCEPTION 'CAMBIO_ANTES:%', f.id; END IF;
      IF f.despues IS NULL THEN DELETE FROM site_settings WHERE key = f.id;
      ELSE INSERT INTO site_settings (key, value, updated_at) VALUES (f.id, f.despues, now())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now(); END IF;
      CONTINUE;
    END IF;

    IF f.campo = '*' THEN
      IF NOT crear ? f.tabla THEN RAISE EXCEPTION 'Eso no se puede crear desde el ayudante.'; END IF;
      IF p_volver AND f.despues IS NULL THEN
        EXECUTE format('DELETE FROM %I WHERE id = $1', f.tabla) USING f.id::uuid; CONTINUE;
      END IF;
      IF f.antes IS NOT NULL OR f.despues IS NULL THEN RAISE EXCEPTION 'Eso no se puede hacer desde el ayudante.'; END IF;
      SELECT array_agg(k ORDER BY k) INTO cols FROM jsonb_object_keys(f.despues::jsonb) k;
      IF NOT (crear->f.tabla) ?& cols THEN RAISE EXCEPTION 'Eso no se puede crear desde el ayudante.'; END IF;
      EXECUTE format('INSERT INTO %1$I (id, %2$s) SELECT $1, %2$s FROM jsonb_populate_record(NULL::%1$I, $2)', f.tabla, (SELECT string_agg(format('%I', k), ', ') FROM unnest(cols) k)) USING f.id::uuid, f.despues::jsonb;
      CONTINUE;
    END IF;

    tipo := campos->>(f.tabla || '.' || f.campo);
    IF tipo IS NULL THEN RAISE EXCEPTION 'Eso no se puede cambiar desde el ayudante.'; END IF;
    IF f.campo IN ('base_price_uyu', 'price_uyu', 'precio_uyu') AND f.tabla <> 'yarns' AND f.despues IS NOT NULL AND f.despues::integer NOT BETWEEN 50 AND 60000 THEN
      RAISE EXCEPTION 'Ese precio no parece un precio.';
    END IF;
    -- Vendido se marca en Pedidos, con el monto. Volver atrás a como estaba, sí.
    IF f.tabla = 'orders' AND f.campo = 'status' AND f.despues = 'vendido' AND NOT p_volver THEN RAISE EXCEPTION 'Marcar un pedido como vendido se hace en Pedidos.'; END IF;

    clave := CASE f.tabla WHEN 'product_costs' THEN 'product_id' ELSE 'id' END;
    EXECUTE format('SELECT %I::text FROM %I WHERE %I = $1 FOR UPDATE', f.campo, f.tabla, clave) INTO hoy USING f.id::uuid;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 AND f.tabla = 'product_costs' AND f.antes IS NULL AND EXISTS (SELECT 1 FROM products WHERE id = f.id::uuid) THEN
      INSERT INTO product_costs (product_id) VALUES (f.id::uuid); hoy := NULL; n := 1;
    END IF;
    IF n = 1 AND hoy IS DISTINCT FROM f.antes AND tipo IN ('numeric', 'timestamptz') AND hoy IS NOT NULL AND f.antes IS NOT NULL THEN
      -- "5.0" y "5", o la misma hora escrita distinto, son lo mismo.
      IF tipo = 'numeric' THEN IF hoy::numeric = f.antes::numeric THEN hoy := f.antes; END IF;
      ELSIF date_trunc('second', hoy::timestamptz) = date_trunc('second', f.antes::timestamptz) THEN hoy := f.antes; END IF;
    END IF;
    IF n = 0 OR hoy IS DISTINCT FROM f.antes THEN
      SELECT p.name INTO nombre FROM products p WHERE (f.tabla IN ('products', 'product_costs') AND p.id = f.id::uuid) OR (f.tabla = 'product_sizes' AND p.id = (SELECT s.product_id FROM product_sizes s WHERE s.id = f.id::uuid)) LIMIT 1;
      RAISE EXCEPTION 'CAMBIO_ANTES:%', COALESCE(nombre, 'eso');
    END IF;
    EXECUTE format('UPDATE %I SET %I = $1::%s WHERE %I = $2', f.tabla, f.campo, tipo, clave) USING f.despues, f.id::uuid;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public._asistente_escribir(jsonb, boolean) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.asistente_aplicar(p_titulo text, p_filas jsonb)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE nuevo bigint;
BEGIN
  IF NOT COALESCE(public.is_admin(), false) THEN RAISE EXCEPTION 'No autorizado.'; END IF;
  PERFORM public._asistente_escribir(p_filas);
  INSERT INTO asistente_cambios (titulo, filas, hecho_por) VALUES (left(COALESCE(NULLIF(trim(p_titulo), ''), 'Cambio'), 300), p_filas, auth.uid()) RETURNING id INTO nuevo;
  RETURN nuevo;
END $$;

CREATE OR REPLACE FUNCTION public.asistente_volver(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE c asistente_cambios%ROWTYPE;
BEGIN
  IF NOT COALESCE(public.is_admin(), false) THEN RAISE EXCEPTION 'No autorizado.'; END IF;
  SELECT * INTO c FROM asistente_cambios WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No encuentro ese cambio.'; END IF;
  IF c.vuelto_en IS NOT NULL THEN RAISE EXCEPTION 'Ese cambio ya se deshizo.'; END IF;
  PERFORM public._asistente_escribir((SELECT jsonb_agg(x || jsonb_build_object('antes', x->'despues', 'despues', x->'antes')) FROM jsonb_array_elements(c.filas) x), true);
  UPDATE asistente_cambios SET vuelto_en = now() WHERE id = p_id;
END $$;

-- Lo que Anush pide y no está en el panel: queda anotado para SIAR.
CREATE TABLE IF NOT EXISTS public.asistente_notas (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titulo    text NOT NULL CHECK (length(titulo) BETWEEN 1 AND 120),
  detalle   text NOT NULL CHECK (length(detalle) BETWEEN 1 AND 1500),
  pantalla  text,
  hecho_en  timestamptz NOT NULL DEFAULT now(),
  resuelto_en timestamptz
);
ALTER TABLE public.asistente_notas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.asistente_notas FROM anon, authenticated;
GRANT SELECT, INSERT ON public.asistente_notas TO authenticated;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'asistente_notas' AND policyname = 'Solo admin lee asistente_notas') THEN
    CREATE POLICY "Solo admin lee asistente_notas" ON public.asistente_notas FOR SELECT TO authenticated USING (public.is_admin());
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'asistente_notas' AND policyname = 'Solo admin anota asistente_notas') THEN
    CREATE POLICY "Solo admin anota asistente_notas" ON public.asistente_notas FOR INSERT TO authenticated WITH CHECK (public.is_admin());
  END IF;
END $$;

-- La prenda nueva entra como borrador, con talles, foto y costos. O entra todo, o nada.
CREATE OR REPLACE FUNCTION public.asistente_borrador(p jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  nueva uuid; base text := NULLIF(trim(both '-' from regexp_replace(p->>'slug', '[^a-z0-9]+', '-', 'g')), ''); s text; i int := 1;
  precio int := (p->>'precio')::int;
BEGIN
  IF NOT COALESCE(public.is_admin(), false) THEN RAISE EXCEPTION 'No autorizado.'; END IF;
  IF COALESCE(trim(p->>'nombre'), '') = '' OR base IS NULL THEN RAISE EXCEPTION 'Falta el nombre de la prenda.'; END IF;
  IF precio IS NULL OR precio NOT BETWEEN 50 AND 60000 THEN RAISE EXCEPTION 'Falta el precio de la prenda.'; END IF;
  s := base; WHILE EXISTS (SELECT 1 FROM products WHERE slug = s) LOOP i := i + 1; s := base || '-' || i; END LOOP;
  INSERT INTO products (name, slug, description, category_id, status, base_price_uyu, lead_time_weeks_min, lead_time_weeks_max, material, care_instructions, is_custom_only, sort_order)
  VALUES (left(trim(p->>'nombre'), 80), s, NULLIF(trim(p->>'descripcion'), ''), (SELECT id FROM categories WHERE slug = p->>'categoria'), 'draft', precio,
    GREATEST(0, (p->>'plazo_min')::int), GREATEST(0, (p->>'plazo_max')::int), NULLIF(trim(p->>'material'), ''), NULLIF(p->>'cuidado', ''), false, 0)
  RETURNING id INTO nueva;
  INSERT INTO product_sizes (product_id, size, price_uyu, available, sort_order)
    SELECT nueva, t.v, NULL, true, t.n - 1 FROM (SELECT DISTINCT ON (lower(trim(value))) left(trim(value), 20) AS v, ordinality AS n FROM jsonb_array_elements_text(COALESCE(p->'talles', '[]')) WITH ORDINALITY WHERE trim(value) <> '' ORDER BY lower(trim(value)), ordinality) t;
  IF COALESCE(p->>'foto', '') <> '' THEN
    INSERT INTO product_media (product_id, url, type, alt, position, is_primary) VALUES (nueva, p->>'foto', 'image', NULLIF(left(p->>'foto_alt', 200), ''), 0, true);
  END IF;
  INSERT INTO product_costs (product_id, labor_hours, materials_cost_uyu, margin_pct) VALUES (nueva, (p->>'horas')::numeric, (p->>'gasto')::int, (p->>'margen')::numeric);
  RETURN nueva;
END $$;

REVOKE ALL ON FUNCTION public.asistente_aplicar(text, jsonb), public.asistente_volver(bigint), public.asistente_borrador(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.asistente_aplicar(text, jsonb), public.asistente_volver(bigint), public.asistente_borrador(jsonb) TO authenticated;

-- Verificación: tienen que salir 3 filas, todas con anon = false.
SELECT p.proname AS funcion, has_function_privilege('anon', p.oid, 'EXECUTE') AS anon, has_function_privilege('authenticated', p.oid, 'EXECUTE') AS con_cuenta
FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.proname IN ('asistente_aplicar', 'asistente_volver', 'asistente_borrador');
