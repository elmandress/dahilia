-- ============================================================
-- Dahila Crochet · Anotar lo cobrado (asistente-cobros-2026-12.sql)
-- APARTE Y OPCIONAL. Cambia la base: correr solo si Anush quiere llevar los
-- cobros en el panel. Supabase → SQL Editor → pegar TODO → Run.
-- ============================================================
-- Hoy el panel no guarda quién pagó, así que nadie puede contestar "¿quién me
-- debe?". Esto agrega tres casillas, vacías, y no toca nada de lo que hay:
--   * custom_orders.precio_uyu: el precio que Anush le pasó a la clienta.
--   * custom_orders.cobrado_uyu y orders.cobrado_uyu: lo que ya le pagó.
-- El ayudante las usa si existen y, si no, avisa que el panel no lo guarda.
-- No cobra nada: es una anotación. Las reglas de quién lee estas tablas no cambian.
-- Para sacarlo: ALTER TABLE ... DROP COLUMN con los mismos nombres.
ALTER TABLE public.custom_orders ADD COLUMN IF NOT EXISTS precio_uyu  integer CHECK (precio_uyu BETWEEN 0 AND 60000);
ALTER TABLE public.custom_orders ADD COLUMN IF NOT EXISTS cobrado_uyu integer CHECK (cobrado_uyu BETWEEN 0 AND 60000);
ALTER TABLE public.orders        ADD COLUMN IF NOT EXISTS cobrado_uyu integer CHECK (cobrado_uyu BETWEEN 0 AND 60000);

-- Verificación: tienen que salir 3 filas.
SELECT table_name, column_name FROM information_schema.columns
WHERE table_schema = 'public' AND column_name IN ('precio_uyu', 'cobrado_uyu') AND table_name IN ('orders', 'custom_orders') ORDER BY 1, 2;
