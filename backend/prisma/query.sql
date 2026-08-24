-- ══════════════════════════════════════════════════════
-- SETUP COMPLETO DE BASE DE DATOS — CleanFlow / Lavandería
-- Ejecutar una sola vez, en orden, sobre una base recién migrada
-- con `npx prisma migrate dev`.
-- ══════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────
-- 1) ROL DE APLICACIÓN
-- El backend se conecta con este rol (NO con "postgres"/superuser),
-- porque RLS se ignora silenciosamente para superusuarios.
-- ──────────────────────────────────────────────────────
CREATE ROLE app_user WITH LOGIN PASSWORD 'lavanderia123seguro';

-- Solo para desarrollo
ALTER ROLE app_user CREATEDB;

GRANT CONNECT ON DATABASE lavanderiadb TO app_user;

GRANT USAGE, CREATE ON SCHEMA public TO app_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON TABLES TO app_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON SEQUENCES TO app_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON FUNCTIONS TO app_user;
-- ══════════════════════════════════════════════════════
-- SETUP COMPLETO DE BASE DE DATOS — CleanFlow / Lavandería
-- Ejecutar una sola vez, en orden, sobre una base recién migrada
-- con `npx prisma migrate dev`. Correr como superusuario (postgres).
-- ══════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────
-- 1) ROL DE APLICACIÓN (omite si ya lo creaste antes)
-- ──────────────────────────────────────────────────────
-- CREATE ROLE app_user WITH LOGIN PASSWORD 'tu_password_segura';
-- GRANT CONNECT ON DATABASE lavanderiadb TO app_user;
-- GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_user;

-- ──────────────────────────────────────────────────────
-- 2) EXTENSIONES
-- ──────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ──────────────────────────────────────────────────────
-- 3) FUNCIONES AUXILIARES DE SESIÓN (RLS)
-- ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION app_current_company_id() RETURNS BIGINT AS $$
  SELECT NULLIF(current_setting('app.current_company_id', true), '')::BIGINT;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_is_super_admin() RETURNS BOOLEAN AS $$
  SELECT COALESCE(current_setting('app.is_super_admin', true), 'false')::BOOLEAN;
$$ LANGUAGE sql STABLE;

-- ──────────────────────────────────────────────────────
-- 4) ROW-LEVEL SECURITY — tablas con company_id DIRECTO
-- (board_stations y services YA NO están aquí — ver sección 5)
-- ──────────────────────────────────────────────────────
ALTER TABLE companies              ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches               ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE users                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers              ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_categories   ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations          ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_feature_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON companies
  USING (id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON branches
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON subscriptions
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON subscription_discounts
  USING (company_id = app_current_company_id() OR scope = 'GLOBAL' OR app_is_super_admin());

CREATE POLICY tenant_isolation ON users
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON customers
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON orders
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON inventory_categories
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON conversations
  USING (company_id = app_current_company_id() OR app_is_super_admin());

CREATE POLICY tenant_isolation ON roles
  USING (company_id = app_current_company_id() OR company_id IS NULL OR app_is_super_admin());

CREATE POLICY tenant_isolation ON company_feature_overrides
  USING (company_id = app_current_company_id() OR app_is_super_admin());

-- ──────────────────────────────────────────────────────
-- 5) ROW-LEVEL SECURITY — tablas SIN company_id directo
-- ──────────────────────────────────────────────────────

ALTER TABLE services ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON services
  USING (
    app_is_super_admin()
    OR branch_id IN (SELECT id FROM branches WHERE company_id = app_current_company_id())
  );

ALTER TABLE branch_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON branch_schedules
  USING (
    app_is_super_admin()
    OR branch_id IN (SELECT id FROM branches WHERE company_id = app_current_company_id())
  );

ALTER TABLE board_stations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON board_stations
  USING (
    app_is_super_admin()
    OR branch_id IN (SELECT id FROM branches WHERE company_id = app_current_company_id())
  );

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON order_items
  USING (
    app_is_super_admin()
    OR order_id IN (SELECT id FROM orders WHERE company_id = app_current_company_id())
  );

ALTER TABLE order_station_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON order_station_history
  USING (
    app_is_super_admin()
    OR order_id IN (SELECT id FROM orders WHERE company_id = app_current_company_id())
  );

ALTER TABLE inventory_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON inventory_products
  USING (
    app_is_super_admin()
    OR branch_id IN (SELECT id FROM branches WHERE company_id = app_current_company_id())
  );

ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON inventory_movements
  USING (
    app_is_super_admin()
    OR product_id IN (
      SELECT ip.id FROM inventory_products ip
      JOIN branches b ON b.id = ip.branch_id
      WHERE b.company_id = app_current_company_id()
    )
  );

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON messages
  USING (
    app_is_super_admin()
    OR conversation_id IN (SELECT id FROM conversations WHERE company_id = app_current_company_id())
  );

-- ──────────────────────────────────────────────────────
-- 6) Tablas SIN RLS (intencional): plans, modules, permissions,
-- role_permissions (catálogo global) y refresh_tokens.
-- ──────────────────────────────────────────────────────

-- ──────────────────────────────────────────────────────
-- 7) CONSTRAINT: un solo descuento COMPANY vigente por empresa
-- ──────────────────────────────────────────────────────
ALTER TABLE subscription_discounts
  ADD CONSTRAINT no_overlapping_company_discounts
  EXCLUDE USING gist (
    company_id WITH =,
    daterange(starts_at, COALESCE(ends_at, 'infinity'::date), '[]') WITH &&
  )
  WHERE (scope = 'COMPANY');

-- ──────────────────────────────────────────────────────
-- 8) FORCE ROW LEVEL SECURITY
-- ──────────────────────────────────────────────────────
ALTER TABLE companies                 FORCE ROW LEVEL SECURITY;
ALTER TABLE branches                  FORCE ROW LEVEL SECURITY;
ALTER TABLE subscriptions             FORCE ROW LEVEL SECURITY;
ALTER TABLE subscription_discounts    FORCE ROW LEVEL SECURITY;
ALTER TABLE users                     FORCE ROW LEVEL SECURITY;
ALTER TABLE customers                 FORCE ROW LEVEL SECURITY;
ALTER TABLE board_stations            FORCE ROW LEVEL SECURITY;
ALTER TABLE orders                    FORCE ROW LEVEL SECURITY;
ALTER TABLE inventory_categories      FORCE ROW LEVEL SECURITY;
ALTER TABLE conversations             FORCE ROW LEVEL SECURITY;
ALTER TABLE roles                     FORCE ROW LEVEL SECURITY;
ALTER TABLE services                  FORCE ROW LEVEL SECURITY;
ALTER TABLE branch_schedules          FORCE ROW LEVEL SECURITY;
ALTER TABLE order_items               FORCE ROW LEVEL SECURITY;
ALTER TABLE order_station_history     FORCE ROW LEVEL SECURITY;
ALTER TABLE inventory_products        FORCE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements       FORCE ROW LEVEL SECURITY;
ALTER TABLE messages                  FORCE ROW LEVEL SECURITY;
ALTER TABLE company_feature_overrides FORCE ROW LEVEL SECURITY;

--  USUARIO ADMINISTRADOR DE TODO EL SISTEMA
INSERT INTO users (
  uuid, company_id, branch_id, role_id, name, email, password_hash, is_active, created_at, updated_at
)
VALUES (
  gen_random_uuid(),
  NULL,  -- SUPER_ADMIN no pertenece a ninguna empresa
  NULL,
  (SELECT id FROM roles WHERE name = 'SUPER_ADMIN' AND is_system = true AND company_id IS NULL),
  'Jonatan Alberto Castro Castillo',
  'jonatan@gmail.com',
  crypt('Jonatan123#', gen_salt('bf', 12)),  -- genera un hash bcrypt válido
  true,
  now(),
  now()
);
