-- ============================================================
-- Dahila Crochet — textos coherentes con el encargo nuevo (textos-2026-12.sql)
-- Run in the Supabase SQL Editor. Idempotent: safe to re-run (cada UPDATE
-- solo actúa si el texto viejo sigue ahí; si Anush ya lo editó, no toca nada).
-- ============================================================
-- Auditoría SEO 13/12/2026. Las dos fichas rankean en Google y su descripción
-- es el texto que se ve en el resultado:
--   - Chockers (pos. 3,1 para "chockers"/"choker"): arrancaba "Chockers es la
--     manera…", que se lee raro. Pasa a "Un choker tejido es la manera…".
--   - Poncho Été: "las tarde" → "las tardes".
-- Cambiar la descripción también mueve updated_at (lastmod del sitemap), que
-- es lo que le avisa a Google que la ficha cambió.
-- ============================================================

UPDATE products
SET description = replace(description, 'Chockers es la manera más fácil', 'Un choker tejido es la manera más fácil')
WHERE slug = 'chockers' AND description LIKE '%Chockers es la manera más fácil%';

UPDATE products
SET description = replace(description, 'para las tarde en', 'para las tardes en')
WHERE slug = 'poncho-ete' AND description LIKE '%para las tarde en%';

-- "…se teje a crochet, a mano, especialmente para vos. Se teje a mano cuando
-- la encargás." (dicho dos veces; lo armaba el borrador automático, ya
-- corregido en lib/description-draft.ts).
UPDATE products
SET description = replace(description, 'especialmente para vos. Se teje a mano cuando la encargás.', 'especialmente para vos. Se empieza cuando la encargás.')
WHERE slug IN ('cinturon-nudo-dia', 'conjunto-tessa')
  AND description LIKE '%especialmente para vos. Se teje a mano cuando la encargás.%';

-- ── Pasos de "cómo funciona" en la ficha y FAQ de la home ─────────────
-- Decían "Escribís / Elegimos juntas / Te muestro las lanas disponibles" y
-- "después de confirmar el modelo te muestro las lanas". Desde el 09/12 la
-- clienta elige prenda, lana y colores en el armador de /encargo, con fotos.
-- Mismos pasos que /encargo. Solo si sigue el texto viejo (si Anush ya lo
-- cambió en Configuración, no se toca).
UPDATE site_settings SET value = 'Armás tu idea', updated_at = now()
  WHERE key = 'pdp_process_step_1_label' AND value = 'Escribís';
UPDATE site_settings SET value = 'Prenda, lana, colores y talle, con tu foto si tenés.', updated_at = now()
  WHERE key = 'pdp_process_step_1_body' AND value = 'Contame qué prenda querés, tu medida y colores favoritos.';
UPDATE site_settings SET value = 'Te paso precio y plazo', updated_at = now()
  WHERE key = 'pdp_process_step_2_label' AND value = 'Elegimos juntas';
UPDATE site_settings SET value = 'Te confirmo todo por WhatsApp antes de empezar.', updated_at = now()
  WHERE key = 'pdp_process_step_2_body' AND value = 'Te muestro las lanas disponibles y confirmamos todos los detalles.';
UPDATE site_settings SET value = 'Lo tejo a mano en Montevideo y te aviso cuando está pronto para enviar.', updated_at = now()
  WHERE key = 'pdp_process_step_3_body' AND value = 'Trabajo en tu prenda y te aviso cuando está lista para enviar.';
UPDATE site_settings SET value = 'Sí. Al encargar elegís la lana y los colores, con fotos de cada uno, y antes de empezar te los confirmo.', updated_at = now()
  WHERE key = 'faq_2_a' AND value = 'Sí. Después de confirmar el modelo te muestro las lanas reales que tengo y elegimos juntas.';

-- ── Envío gratis desde $4.200 (Mati, 13/12/2026) ────────────────────
-- La barra de arriba decía "a partir de $4200" y el carrito calculaba con
-- 4.500. Mati confirmó 4.200: el umbral pasa a 4.200 (solo si sigue en 4.500).
UPDATE site_settings SET value = '4200', updated_at = now()
  WHERE key = 'free_shipping_threshold' AND value = '4500';

-- Verificación:
-- SELECT key, value FROM site_settings WHERE key LIKE 'pdp_process_step_%' OR key IN ('faq_2_a', 'free_shipping_threshold');
-- SELECT slug, left(description, 90) FROM products WHERE slug IN ('chockers', 'poncho-ete');
