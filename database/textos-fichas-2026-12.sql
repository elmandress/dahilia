-- ============================================================
-- Dahila Crochet — dos arreglos de texto en fichas (textos-fichas-2026-12.sql)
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

-- Verificación:
-- SELECT slug, left(description, 90) FROM products WHERE slug IN ('chockers', 'poncho-ete');
