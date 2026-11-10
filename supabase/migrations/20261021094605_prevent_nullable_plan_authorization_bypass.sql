-- NULL must not bypass protection of a nullable plan column.
DO $$
DECLARE definition text;
BEGIN
 definition := pg_get_functiondef('public.protect_plan_changes()'::regprocedure);
 definition := replace(definition, 'NEW.plan != OLD.plan', 'NEW.plan IS DISTINCT FROM OLD.plan');
 definition := replace(definition, 'NEW.is_admin != OLD.is_admin', 'NEW.is_admin IS DISTINCT FROM OLD.is_admin');
 EXECUTE definition;
END;
$$;
