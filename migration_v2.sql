-- ═══════════════════════════════════════════════════════
--  MIGRACIÓN v2 — Gráfica Pro
--  Ejecutar sobre una base de datos existente.
--  Usa ADD COLUMN IF NOT EXISTS → SEGURO, no pierde datos.
-- ═══════════════════════════════════════════════════════

-- TABLA 1: Extender categorias_producto con slug y tipo
ALTER TABLE categorias_producto ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE categorias_producto ADD COLUMN IF NOT EXISTS tipo TEXT DEFAULT 'simple';

-- TABLA 2: Extender productos con los nuevos campos del catálogo
ALTER TABLE productos ADD COLUMN IF NOT EXISTS precio_usd NUMERIC(10,2) DEFAULT 0;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS tiempo_entrega TEXT;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS demanda INTEGER DEFAULT 0;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS especificaciones TEXT;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS activo INTEGER DEFAULT 1;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- TABLA 3: Configuración maestro (dólar blue + ganancia)
CREATE TABLE IF NOT EXISTS configuracion (
  id INTEGER PRIMARY KEY,
  valor_dolar_blue NUMERIC(10,2) DEFAULT 1050,
  porcentaje_ganancia NUMERIC(5,2) DEFAULT 0
);
INSERT INTO configuracion (id, valor_dolar_blue, porcentaje_ganancia)
  VALUES (1, 1050.00, 0.00)
  ON CONFLICT (id) DO NOTHING;

-- TABLA 4: Extender clientes con campos para WhatsApp y empresa
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS nombre_empresa TEXT;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS telefono_whatsapp TEXT;

-- TABLA 5: Órdenes de Pedido (e-commerce → sincroniza con OPs internas)
CREATE TABLE IF NOT EXISTS ordenes_pedido (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  producto_id INTEGER REFERENCES productos(id),
  cantidad INTEGER DEFAULT 1,
  variables_elegidas JSONB,
  precio_final_ars NUMERIC(10,2) DEFAULT 0,
  estado TEXT DEFAULT 'Pendiente',
  op_id INTEGER,
  notas TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Generar slugs automáticos para categorías existentes (si slug es NULL)
UPDATE categorias_producto
SET slug = LOWER(
  REGEXP_REPLACE(
    REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(nombre,'á','a'),'é','e'),'í','i'),'ó','o'),'ú','u'),'ñ','n'),
    '[^a-z0-9]+', '-', 'g'
  )
)
WHERE slug IS NULL;

SELECT 'Migración v2 completada ✅' as resultado;
