-- ============================================================
-- Dahila Crochet — fotos de referencia en los encargos (encargos-fotos-2026-12.sql)
-- Run in the Supabase SQL Editor. Idempotent: safe to re-run.
-- ============================================================
-- Pedido 08/12/2026: en /encargo no se podían adjuntar fotos de referencia,
-- y es lo primero que manda la gente por Instagram y WhatsApp ("quiero algo
-- así"). Ahora el encargo desde la web acepta hasta 4 fotos.
--
-- Las fotos son de clientas: van a un bucket PRIVADO ("encargos"), no al
-- público "media". Las sube el servidor (service role, que saltea RLS) y solo
-- un admin puede verlas, con un link firmado desde /admin/encargos.
--
-- Hasta correr esto el encargo se guarda igual, sin las fotos: la clienta ve
-- un aviso de que las mande por WhatsApp.
-- ============================================================

ALTER TABLE custom_orders ADD COLUMN IF NOT EXISTS reference_photos text[];

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('encargos', 'encargos', false, 4194304, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "encargos_admin_read" ON storage.objects;
CREATE POLICY "encargos_admin_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'encargos' AND public.is_admin());

DROP POLICY IF EXISTS "encargos_admin_delete" ON storage.objects;
CREATE POLICY "encargos_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'encargos' AND public.is_admin());

-- Verificación:
-- SELECT id, public FROM storage.buckets WHERE id = 'encargos';
-- SELECT tracking_code, reference_photos FROM custom_orders WHERE reference_photos IS NOT NULL ORDER BY created_at DESC LIMIT 5;
