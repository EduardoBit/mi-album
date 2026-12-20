-- Our Little Universe · Corrección del CHECK de emojis en memory_reactions
-- Síntoma: POST /memory_reactions → 400 (check_violation) al reaccionar,
-- mientras el SELECT (conteos) sí funcionaba. La constraint aplicada en la
-- base podía tener codepoints distintos a los que envía el cliente
-- (p. ej. producidos por escapes unicode mal formados al pegar el SQL).
-- Esta migración: 1) borra filas con emoji inválido, 2) elimina cualquier
-- CHECK previo sobre la columna emoji, 3) recrea el CHECK con los
-- codepoints correctos (acepta ❤️ con y sin variation selector).
DELETE FROM public.memory_reactions
WHERE emoji NOT IN (U&'\2764\FE0F', U&'\2764', U&'\+01F979', U&'\+01F602', U&'\2728');

DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.memory_reactions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%emoji%'
  LOOP
    EXECUTE format('ALTER TABLE public.memory_reactions DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.memory_reactions
  ADD CONSTRAINT chk_memory_reactions_emoji
  CHECK (emoji IN (U&'\2764\FE0F', U&'\2764', U&'\+01F979', U&'\+01F602', U&'\2728'));
