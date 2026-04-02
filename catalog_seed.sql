-- ═══════════════════════════════════════════════════════
--  CATÁLOGO SEED v2 — Gráfica Pro
--  Usa el nuevo esquema: categorias_producto (con slug/tipo)
--  y productos (con precio_usd, demanda, especificaciones).
--  EJECUTAR SOLO EN BASE VACÍA o con TRUNCATE previo.
-- ═══════════════════════════════════════════════════════

TRUNCATE productos, categorias_producto RESTART IDENTITY CASCADE;

-- ── CATEGORÍAS ──────────────────────────────────────────
INSERT INTO categorias_producto (nombre, slug, tipo) VALUES
  ('Impresión Digital',      'impresion-digital',      'configurable'),
  ('Gran Formato',           'gran-formato',            'configurable'),
  ('Máquinas e Insumos',     'maquinas-e-insumos',     'simple'),
  ('Indumentaria',           'indumentaria',            'configurable'),
  ('Señalética y Carteles',  'senaletica-y-carteles',  'configurable'),
  ('Sublimación y Regalos',  'sublimacion-y-regalos',  'configurable'),
  ('Packaging y Branding',   'packaging-y-branding',   'configurable'),
  ('Diseño Gráfico',         'diseno-grafico',          'simple')
ON CONFLICT (nombre) DO UPDATE
  SET slug = EXCLUDED.slug, tipo = EXCLUDED.tipo;

-- ── IMPRESIÓN DIGITAL ───────────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Flyers A5 x500',   15.00, '3 días hábiles', 5, '150 gr interior / couché brillante'),
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Flyers A4 x500',   18.00, '3 días hábiles', 5, '150 gr couché brillante'),
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Tarjetas x500',    12.00, '3 días hábiles', 5, '300 gr couché / plastificado mate o brillo'),
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Tarjetas x1000',   20.00, '3 días hábiles', 4, '300 gr couché / plastificado mate o brillo'),
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Folletos A4 doblez x250', 22.00, '4 días hábiles', 3, '115 gr couché / doble faz'),
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Brochures A4 x100',  18.00, '4 días hábiles', 3, '150 gr interior / 300 gr tapa'),
  ((SELECT id FROM categorias_producto WHERE slug='impresion-digital'), 'Catálogos A4 x50',   25.00, '5 días hábiles', 2, 'Encuadernado espiral / 115 gr interior');

-- ── GRAN FORMATO ────────────────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Banner para colgar (m²)',     8.00, '2 días hábiles', 4, 'Lona frontlight 510 gr / ojales incluidos'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Lona frontlight (m²)',        7.50, '2 días hábiles', 4, '510 gr UV resistente'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Lona backlight (m²)',         9.00, '3 días hábiles', 3, 'Retroiluminada / 510 gr'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Vinilo impreso (m²)',         7.00, '2 días hábiles', 3, 'Vinilo autoadhesivo brillante'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Vinilo microperforado (m²)', 10.00, '3 días hábiles', 2, 'Para vidrieras / visión exterior'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Roll Up 80x200 cm',          35.00, '3 días hábiles', 4, 'Incluye estructura aluminio portátil'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Backdrop / Fondo (m²)',      12.00, '3 días hábiles', 3, 'Lona sublimada o impresa'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Mural vinílico (m²)',        15.00, '4 días hábiles', 2, 'Vinilo texturado para pared'),
  ((SELECT id FROM categorias_producto WHERE slug='gran-formato'), 'Stickers por m²',             9.00, '3 días hábiles', 3, 'Vinilo autoadhesivo brillante o mate');

-- ── SEÑALÉTICA Y CARTELES ───────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='senaletica-y-carteles'), 'Cartel corrugado plástico',  6.00, '2 días hábiles', 4, '4mm / 60x90 cm estándar'),
  ((SELECT id FROM categorias_producto WHERE slug='senaletica-y-carteles'), 'Cartel PVC espumado',        12.00, '3 días hábiles', 3, '3mm Forex / alta durabilidad'),
  ((SELECT id FROM categorias_producto WHERE slug='senaletica-y-carteles'), 'Señalética interior',         8.00, '3 días hábiles', 3, 'PVC 3mm con adhesivo'),
  ((SELECT id FROM categorias_producto WHERE slug='senaletica-y-carteles'), 'Señalética de seguridad',     7.00, '2 días hábiles', 2, 'Según normas IRAM'),
  ((SELECT id FROM categorias_producto WHERE slug='senaletica-y-carteles'), 'Frente de local (Forex m²)', 20.00, '5 días hábiles', 2, 'PVC forex 5mm + impresión'),
  ((SELECT id FROM categorias_producto WHERE slug='senaletica-y-carteles'), 'Letras corpóreas (unidad)',  18.00, '5 días hábiles', 2, 'PVC o acrílico / cotizar por tamaño');

-- ── SUBLIMACIÓN Y REGALOS ───────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='sublimacion-y-regalos'), 'Taza sublimada',             5.00, '2 días hábiles', 4, '11oz / blanca estándar'),
  ((SELECT id FROM categorias_producto WHERE slug='sublimacion-y-regalos'), 'Mousepad sublimado',         4.00, '2 días hábiles', 3, '20x24 cm / base antideslizante'),
  ((SELECT id FROM categorias_producto WHERE slug='sublimacion-y-regalos'), 'Pin/Botón personalizado',    2.00, '2 días hábiles', 3, '38mm / imperdible posterior'),
  ((SELECT id FROM categorias_producto WHERE slug='sublimacion-y-regalos'), 'Bolsa de tela personalizada',6.00, '3 días hábiles', 3, '38x42 cm / serigrafia o sublimación');

-- ── INDUMENTARIA ────────────────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='indumentaria'), 'Remera estampada DTF',       12.00, '3 días hábiles', 5, 'Full color / sin mínimo'),
  ((SELECT id FROM categorias_producto WHERE slug='indumentaria'), 'Remera serigrafía (x12+)',    9.00, '5 días hábiles', 3, 'Por color / mínimo 12 unidades'),
  ((SELECT id FROM categorias_producto WHERE slug='indumentaria'), 'Buzo/Campera DTF',           18.00, '4 días hábiles', 3, 'Estampado full color'),
  ((SELECT id FROM categorias_producto WHERE slug='indumentaria'), 'Gorra personalizada',        10.00, '4 días hábiles', 3, 'Bordado o sublimado');

-- ── PACKAGING Y BRANDING ────────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='packaging-y-branding'), 'Etiquetas autoadhesivas x500',  10.00, '3 días hábiles', 4, 'Couché brillante / troqueladas'),
  ((SELECT id FROM categorias_producto WHERE slug='packaging-y-branding'), 'Sobres personalizados x500',    15.00, '4 días hábiles', 2, 'Offset / tamaño carta'),
  ((SELECT id FROM categorias_producto WHERE slug='packaging-y-branding'), 'Bolsas para comercios x100',    12.00, '4 días hábiles', 3, 'Papel kraft o couché'),
  ((SELECT id FROM categorias_producto WHERE slug='packaging-y-branding'), 'Tags para productos x500',       8.00, '3 días hábiles', 3, '300 gr / troquelado con orificio'),
  ((SELECT id FROM categorias_producto WHERE slug='packaging-y-branding'), 'Kit de bienvenida',             30.00, '5 días hábiles', 2, 'Incluye tarjeta, sobre y bolsa');

-- ── DISEÑO GRÁFICO ──────────────────────────────────────
INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones) VALUES
  ((SELECT id FROM categorias_producto WHERE slug='diseno-grafico'), 'Identidad visual completa',  120.00, '7 días hábiles', 3, 'Logo + paleta + tipografía + guía de marca'),
  ((SELECT id FROM categorias_producto WHERE slug='diseno-grafico'), 'Rediseño de logo',            60.00, '5 días hábiles', 3, 'Incluye 3 propuestas + revisiones'),
  ((SELECT id FROM categorias_producto WHERE slug='diseno-grafico'), 'Diseño de pieza suelta',      20.00, '2 días hábiles', 5, 'Flyer / posteo / banner'),
  ((SELECT id FROM categorias_producto WHERE slug='diseno-grafico'), 'Pack redes sociales (mes)',   80.00, '7 días hábiles', 3, '12 posteos + historias'),
  ((SELECT id FROM categorias_producto WHERE slug='diseno-grafico'), 'Diseño de packaging',         45.00, '5 días hábiles', 2, 'Dieline + arte final'),
  ((SELECT id FROM categorias_producto WHERE slug='diseno-grafico'), 'Retoque / corrección',        10.00, '1 día hábil',   4, 'Sobre archivo existente');

SELECT 'Seed v2 completado ✅ — ' || COUNT(*) || ' productos cargados' as resultado FROM productos;