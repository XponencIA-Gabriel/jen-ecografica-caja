// ═══════════════════════════════════════════════════════
//  GRÁFICA PRO — Backend Node.js + Express + PostgreSQL
// ═══════════════════════════════════════════════════════
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──
app.use(express.json());
// Serve landing page assets from /public
app.use(express.static(path.join(__dirname, 'public')));
// Serve ERP at /caja
app.get('/caja', (req, res) => {
  res.sendFile(path.join(__dirname, 'caja.html'));
});
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax' }
}));

// ── Database Pool ──
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/grafica_pro',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Helper to run queries
async function query(text, params) {
  const res = await pool.query(text, params);
  return res.rows;
}
async function queryOne(text, params) {
  const res = await pool.query(text, params);
  return res.rows[0] || null;
}
async function run(text, params) {
  const res = await pool.query(text, params);
  return res;
}

// ── Database Init ──
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id SERIAL PRIMARY KEY,
      nombre TEXT, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
      rol TEXT DEFAULT 'operador', color TEXT DEFAULT '#6366f1',
      activo INTEGER DEFAULT 1, created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS clientes (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL, tel TEXT, email TEXT, cuit TEXT,
      direccion TEXT, notas TEXT, comision REAL DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS proveedores (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL, rubro TEXT, contacto TEXT, tel TEXT,
      email TEXT, cuit TEXT, direccion TEXT, notas TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS ops (
      id SERIAL PRIMARY KEY,
      numero TEXT UNIQUE, estado TEXT DEFAULT 'Presupuestado',
      descripcion TEXT, cliente_id INTEGER, comision_id INTEGER,
      sustrato TEXT, gramaje TEXT, formato TEXT, terminacion TEXT,
      impresion TEXT DEFAULT 'color', faz TEXT DEFAULT 'simple',
      estado_archivo TEXT DEFAULT 'listo', forma_entrega TEXT DEFAULT 'retira',
      urgencia TEXT DEFAULT 'normal', cantidad INTEGER DEFAULT 1,
      precio REAL DEFAULT 0, es_promo INTEGER DEFAULT 0,
      sena REAL DEFAULT 0, metodo_sena TEXT,
      fecha_entrega TEXT, notas TEXT, diseno_ok INTEGER DEFAULT 0,
      usuario TEXT, creado_por TEXT, modificado_por TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS movimientos (
      id SERIAL PRIMARY KEY,
      fecha TEXT, hora TEXT, tipo TEXT, descripcion TEXT,
      monto REAL DEFAULT 0, cliente_id INTEGER, proveedor_id INTEGER,
      op_id INTEGER, metodo_pago TEXT, nota TEXT,
      vencimiento TEXT, cobrado INTEGER DEFAULT 0,
      usuario TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS pagos_op (
      id SERIAL PRIMARY KEY,
      op_id INTEGER NOT NULL, tipo TEXT DEFAULT 'cobro',
      monto REAL DEFAULT 0, metodo_pago TEXT,
      fecha TEXT, descripcion TEXT, usuario TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS eventos (
      id SERIAL PRIMARY KEY,
      titulo TEXT NOT NULL, tipo TEXT DEFAULT 'pago',
      fecha TEXT, monto REAL DEFAULT 0, notas TEXT,
      repetir INTEGER DEFAULT 0, solo_admin INTEGER DEFAULT 0,
      usuario TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS personal (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL, rol TEXT, sueldo REAL DEFAULT 0,
      dia_pago INTEGER DEFAULT 1, tel TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS adelantos (
      id SERIAL PRIMARY KEY,
      personal_id INTEGER NOT NULL, monto REAL DEFAULT 0,
      fecha TEXT, nota TEXT, usuario TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS stock (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL, unidad TEXT,
      cantidad REAL DEFAULT 0, minimo REAL DEFAULT 0,
      maximo REAL DEFAULT 0, nota TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS opciones (
      id SERIAL PRIMARY KEY,
      clave TEXT UNIQUE NOT NULL, valor TEXT
    );
    CREATE TABLE IF NOT EXISTS negocio (
      id INTEGER PRIMARY KEY,
      nombre TEXT, cuit TEXT, direccion TEXT, tel TEXT,
      email TEXT, pie_recibo TEXT
    );
    CREATE TABLE IF NOT EXISTS cierres (
      id SERIAL PRIMARY KEY,
      fecha TEXT NOT NULL, datos TEXT,
      notas TEXT, saldo_inicial REAL DEFAULT 0,
      cerrado_por TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS actividad (
      id SERIAL PRIMARY KEY,
      tipo TEXT, descripcion TEXT, detalle TEXT,
      usuario TEXT, fecha TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS categorias_producto (
      id SERIAL PRIMARY KEY,
      nombre TEXT UNIQUE NOT NULL,
      slug TEXT,
      tipo TEXT DEFAULT 'simple'
    );
    CREATE TABLE IF NOT EXISTS productos (
      id SERIAL PRIMARY KEY,
      categoria_id INTEGER REFERENCES categorias_producto(id),
      nombre TEXT NOT NULL,
      precio_usd NUMERIC(10,2) DEFAULT 0,
      tiempo_entrega TEXT,
      demanda INTEGER DEFAULT 0,
      especificaciones TEXT,
      activo INTEGER DEFAULT 1,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS items_catalogo (
      id SERIAL PRIMARY KEY,
      producto_id INTEGER REFERENCES productos(id),
      material TEXT, formato TEXT,
      precio REAL DEFAULT 0, unidad TEXT, estrellas TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS configuracion (
      id INTEGER PRIMARY KEY,
      valor_dolar_blue NUMERIC(10,2) DEFAULT 1050,
      porcentaje_ganancia NUMERIC(5,2) DEFAULT 0
    );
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
  `);
  // ALTER TABLE seguro para bases de datos existentes
  await pool.query(`
    ALTER TABLE categorias_producto ADD COLUMN IF NOT EXISTS slug TEXT;
    ALTER TABLE categorias_producto ADD COLUMN IF NOT EXISTS tipo TEXT DEFAULT 'simple';
    ALTER TABLE productos ADD COLUMN IF NOT EXISTS precio_usd NUMERIC(10,2) DEFAULT 0;
    ALTER TABLE productos ADD COLUMN IF NOT EXISTS tiempo_entrega TEXT;
    ALTER TABLE productos ADD COLUMN IF NOT EXISTS demanda INTEGER DEFAULT 0;
    ALTER TABLE productos ADD COLUMN IF NOT EXISTS especificaciones TEXT;
    ALTER TABLE productos ADD COLUMN IF NOT EXISTS activo INTEGER DEFAULT 1;
    ALTER TABLE productos ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
    ALTER TABLE clientes ADD COLUMN IF NOT EXISTS nombre_empresa TEXT;
    ALTER TABLE clientes ADD COLUMN IF NOT EXISTS telefono_whatsapp TEXT;
  `);

  // Create default admin if no users exist
  const count = await queryOne('SELECT COUNT(*) as c FROM usuarios');
  if (parseInt(count.c) === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    await run('INSERT INTO usuarios (nombre, username, password, rol, color) VALUES ($1,$2,$3,$4,$5)',
      ['Admin', 'admin', hash, 'admin', '#c0410e']);
    console.log('✅ Usuario admin creado (admin / admin123)');
  }

  // Default options
  const optCount = await queryOne('SELECT COUNT(*) as c FROM opciones');
  if (parseInt(optCount.c) === 0) {
    const defaults = {
      sustratos: JSON.stringify(['Papel obra','Papel ilustración','Vegetal','Bond','Satinado','Lona front','Lona back','Vinilo']),
      gramajes: JSON.stringify(['75g','90g','115g','150g','200g','250g','300g','350g','400g','500g']),
      formatos: JSON.stringify(['A3','A4','A5','A6','Carta','Oficio','9x5cm','8.5x5.5cm','100x70cm','Personalizado']),
      terminaciones: JSON.stringify(['Sin terminación','Plastificado mate','Plastificado brillo','Barniz UV','Troquelado','Encuadernado espiral','Encuadernado anillado','Con ojetillos']),
    };
    for (const [k, v] of Object.entries(defaults)) {
      await run('INSERT INTO opciones (clave, valor) VALUES ($1,$2)', [k, v]);
    }
    console.log('✅ Opciones iniciales creadas');
  }

  // Default negocio
  const bizCount = await queryOne('SELECT COUNT(*) as c FROM negocio');
  if (parseInt(bizCount.c) === 0) {
    await run('INSERT INTO negocio (id, nombre, cuit, direccion, tel, email, pie_recibo) VALUES (1,$1,$2,$3,$4,$5,$6)',
      ['Gráfica Pro', '', '', '', '', 'Gracias por su compra']);
  }

  // Default configuración (Tabla 3 — panel de dólar blue)
  const configCount = await queryOne('SELECT COUNT(*) as c FROM configuracion');
  if (parseInt(configCount.c) === 0) {
    await run('INSERT INTO configuracion (id, valor_dolar_blue, porcentaje_ganancia) VALUES (1, 1050.00, 0.00)');
    console.log('✅ Configuración inicial: Dólar blue $1050, Ganancia 0%');
  }
}

// ── Helpers ──
function requireAuth(req, res) {
  if (!req.session.userId) { res.status(401).json({ error: 'No autenticado' }); return false; }
  return true;
}
async function log(tipo, desc, usuario, detalle = '') {
  await run('INSERT INTO actividad (tipo, descripcion, detalle, usuario) VALUES ($1,$2,$3,$4)', [tipo, desc, detalle, usuario]);
}
async function nextOPNumero() {
  const year = new Date().getFullYear();
  const last = await queryOne("SELECT numero FROM ops WHERE numero LIKE $1 ORDER BY id DESC LIMIT 1", [`OP-${year}-%`]);
  if (!last) return `OP-${year}-0001`;
  const n = parseInt(last.numero.split('-')[2]) + 1;
  return `OP-${year}-${String(n).padStart(4, '0')}`;
}
function today() { return new Date().toISOString().split('T')[0]; }
function nowTime() { return new Date().toTimeString().slice(0, 5); }
function slugify(text) {
  return text.toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// ── API Router ──
app.all('/api', async (req, res) => {
  const action = req.query.action;
  if (!action) return res.status(400).json({ error: 'Falta action' });

  // Public actions
  if (action === 'login') return handleLogin(req, res);

  // Auth required
  if (!requireAuth(req, res)) return;

  const user = await queryOne('SELECT * FROM usuarios WHERE id = $1', [req.session.userId]);
  if (!user) return res.status(401).json({ error: 'Usuario no encontrado' });
  req.user = user;

  const handlers = {
    me: handleMe, logout: handleLogout,
    movimientos_get: handleMovimientosGet, resumen_get: handleResumenGet,
    movimiento_add: handleMovimientoAdd, movimiento_del: handleMovimientoDel,
    movimiento_cobrar: handleMovimientoCobrar,
    ops_get: handleOPsGet, op_save: handleOPSave, op_estado: handleOPEstado,
    op_del: handleOPDel, op_pago: handleOPPago, 'op_diseño': handleOPDiseno,
    clientes_get: handleClientesGet, cliente_save: handleClienteSave, cliente_del: handleClienteDel,
    proveedores_get: handleProveedoresGet, proveedor_save: handleProveedorSave, proveedor_del: handleProveedorDel,
    eventos_get: handleEventosGet, evento_save: handleEventoSave,
    personal_get: handlePersonalGet, personal_save: handlePersonalSave,
    personal_del: handlePersonalDel, adelanto_add: handleAdelantoAdd,
    stock_get: handleStockGet, stock_save: handleStockSave, stock_ajustar: handleStockAjustar,
    opciones_get: handleOpcionesGet, opciones_save: handleOpcionesSave,
    negocio_get: handleNegocioGet, negocio_save: handleNegocioSave,
    usuarios_get: handleUsuariosGet, usuario_save: handleUsuarioSave, usuario_del: handleUsuarioDel,
    cierre_preview: handleCierrePreview, cierre_guardar: handleCierreGuardar,
    cierres_historial: handleCierresHistorial,
    stats_get: handleStatsGet, actividad_get: handleActividadGet,
    // ── v2: Catálogo + E-commerce ──
    categorias_get: handleCategoriasGet, categoria_save: handleCategoriaSave, categoria_del: handleCategoriaDel,
    productos_get: handleProductosGet, producto_save: handleProductoSave, producto_del: handleProductoDel,
    configuracion_get: handleConfiguracionGet, configuracion_save: handleConfiguracionSave,
    ordenes_get: handleOrdenesGet, orden_save: handleOrdenSave, orden_estado: handleOrdenEstado,
    catalogo_admin_get: handleProductosGet,
  };

  const handler = handlers[action];
  if (!handler) return res.status(400).json({ error: `Acción desconocida: ${action}` });
  try { await handler(req, res); } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

// ═══ AUTH ═══
async function handleLogin(req, res) {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Faltan credenciales' });
  const user = await queryOne('SELECT * FROM usuarios WHERE username = $1 AND activo = 1', [username]);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Credenciales inválidas' });
  req.session.userId = user.id;
  req.session.csrf = crypto.randomBytes(16).toString('hex');
  await log('login', `Login: ${user.username}`, user.username);
  res.json({ user: user.username, rol: user.rol, csrf: req.session.csrf });
}
function handleMe(req, res) {
  req.session.csrf = req.session.csrf || crypto.randomBytes(16).toString('hex');
  res.json({ autenticado: true, user: req.user.username, rol: req.user.rol, csrf: req.session.csrf });
}
function handleLogout(req, res) {
  req.session.destroy();
  res.json({ ok: true });
}

// ═══ CAJA ═══
async function handleMovimientosGet(req, res) {
  const fecha = req.body.fecha || today();
  const rows = await query(`
    SELECT m.*, c.nombre as cliente_nombre, p.nombre as proveedor_nombre,
           o.numero as op_numero
    FROM movimientos m
    LEFT JOIN clientes c ON m.cliente_id = c.id
    LEFT JOIN proveedores p ON m.proveedor_id = p.id
    LEFT JOIN ops o ON m.op_id = o.id
    WHERE m.fecha = $1 ORDER BY m.id DESC
  `, [fecha]);
  res.json(rows);
}

async function handleResumenGet(req, res) {
  const fecha = req.body.fecha || today();
  const rows = await query(`SELECT tipo, metodo_pago, SUM(monto) as total FROM movimientos WHERE fecha = $1 AND (cobrado = 0 OR tipo != 'pendiente') GROUP BY tipo, metodo_pago`, [fecha]);
  const opsActivas = await queryOne("SELECT COUNT(*) as c FROM ops WHERE estado NOT IN ('Entregado')");
  const cierre = await queryOne("SELECT * FROM cierres WHERE fecha = $1", [fecha]);
  res.json({ rows, ops_activas: parseInt(opsActivas.c), cierre });
}

async function handleMovimientoAdd(req, res) {
  const b = req.body;
  const r = await pool.query(`INSERT INTO movimientos (fecha, hora, tipo, descripcion, monto, cliente_id, proveedor_id, op_id, metodo_pago, nota, vencimiento, usuario)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [b.fecha, b.hora, b.tipo, b.descripcion, b.monto || 0,
    b.cliente_id || null, b.proveedor_id || null, b.op_id || null,
    b.metodo_pago || null, b.nota || null, b.vencimiento || null, req.user.username]);
  await log('movimiento', `${b.tipo}: ${b.descripcion} ($${b.monto})`, req.user.username);
  res.json({ ok: true, id: r.rows[0].id });
}

async function handleMovimientoDel(req, res) {
  await run('DELETE FROM movimientos WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

async function handleMovimientoCobrar(req, res) {
  await run("UPDATE movimientos SET cobrado = 1, tipo = 'cobro' WHERE id = $1", [req.body.id]);
  res.json({ ok: true });
}

// ═══ OPs ═══
async function handleOPsGet(req, res) {
  const estado = req.body.estado || 'todos';
  let q = `SELECT o.*, c.nombre as cliente_nombre, c.tel as cliente_tel,
    COALESCE((SELECT SUM(monto) FROM pagos_op WHERE op_id = o.id), 0) + COALESCE(o.sena, 0) as total_cobrado
    FROM ops o LEFT JOIN clientes c ON o.cliente_id = c.id`;
  const params = [];
  if (estado !== 'todos') {
    q += ' WHERE o.estado = $1';
    params.push(estado);
  }
  q += ' ORDER BY o.id DESC';
  res.json(await query(q, params));
}

async function handleOPSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run(`UPDATE ops SET estado=$1, descripcion=$2, cliente_id=$3, comision_id=$4,
      sustrato=$5, gramaje=$6, formato=$7, terminacion=$8, impresion=$9, faz=$10,
      estado_archivo=$11, forma_entrega=$12, urgencia=$13, cantidad=$14, precio=$15, es_promo=$16,
      sena=$17, metodo_sena=$18, fecha_entrega=$19, notas=$20, modificado_por=$21, updated_at=NOW()
      WHERE id=$22`,
      [b.estado, b.descripcion, b.cliente_id||null, b.comision_id||null,
      b.sustrato||null, b.gramaje||null, b.formato||null, b.terminacion||null,
      b.impresion||'color', b.faz||'simple', b.estado_archivo||'listo',
      b.forma_entrega||'retira', b.urgencia||'normal', b.cantidad||1,
      b.precio||0, b.es_promo||0, b.sena||0, b.metodo_sena||null,
      b.fecha_entrega||null, b.notas||null, req.user.username, b.id]);
    await log('op_edita', `OP editada: ${b.descripcion}`, req.user.username);
    res.json({ ok: true });
  } else {
    const numero = await nextOPNumero();
    const r = await pool.query(`INSERT INTO ops (numero, estado, descripcion, cliente_id, comision_id,
      sustrato, gramaje, formato, terminacion, impresion, faz, estado_archivo,
      forma_entrega, urgencia, cantidad, precio, es_promo, sena, metodo_sena,
      fecha_entrega, notas, usuario, creado_por)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23) RETURNING id`,
      [numero, b.estado||'Presupuestado', b.descripcion,
      b.cliente_id||null, b.comision_id||null,
      b.sustrato||null, b.gramaje||null, b.formato||null, b.terminacion||null,
      b.impresion||'color', b.faz||'simple', b.estado_archivo||'listo',
      b.forma_entrega||'retira', b.urgencia||'normal', b.cantidad||1,
      b.precio||0, b.es_promo||0, b.sena||0, b.metodo_sena||null,
      b.fecha_entrega||null, b.notas||null, req.user.username, req.user.username]);
    const opId = r.rows[0].id;
    if ((b.sena || 0) > 0) {
      await run('INSERT INTO pagos_op (op_id, tipo, monto, metodo_pago, fecha, descripcion, usuario) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [opId, 'pedido', b.sena, b.metodo_sena||null, today(), `Seña ${numero}`, req.user.username]);
      await run('INSERT INTO movimientos (fecha, hora, tipo, descripcion, monto, cliente_id, op_id, metodo_pago, usuario) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [today(), nowTime(), 'pedido', b.descripcion, b.sena, b.cliente_id||null, opId, b.metodo_sena||null, req.user.username]);
    }
    await log('op_nueva', `Nueva OP ${numero}: ${b.descripcion}`, req.user.username);
    res.json({ ok: true, id: opId, numero });
  }
}

async function handleOPEstado(req, res) {
  const { id, estado } = req.body;
  await run('UPDATE ops SET estado = $1, modificado_por = $2, updated_at = NOW() WHERE id = $3',
    [estado, req.user.username, id]);
  await log('op_estado', `OP #${id} → ${estado}`, req.user.username);
  res.json({ ok: true });
}

async function handleOPDel(req, res) {
  await run('DELETE FROM pagos_op WHERE op_id = $1', [req.body.id]);
  await run('DELETE FROM movimientos WHERE op_id = $1', [req.body.id]);
  await run('DELETE FROM ops WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

async function handleOPPago(req, res) {
  const b = req.body;
  await run('INSERT INTO pagos_op (op_id, tipo, monto, metodo_pago, fecha, descripcion, usuario) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [b.op_id, b.tipo||'cobro', b.monto, b.metodo_pago||null, b.fecha||today(), b.descripcion||'', req.user.username]);
  const op = await queryOne('SELECT * FROM ops WHERE id = $1', [b.op_id]);
  await run('INSERT INTO movimientos (fecha, hora, tipo, descripcion, monto, cliente_id, op_id, metodo_pago, usuario) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [b.fecha||today(), nowTime(), b.tipo||'cobro', b.descripcion || `${b.tipo||'Cobro'} ${op?.numero||''}`, b.monto,
    op?.cliente_id||null, b.op_id, b.metodo_pago||null, req.user.username]);
  const totalCobrado = await queryOne('SELECT COALESCE(SUM(monto),0) as total FROM pagos_op WHERE op_id = $1', [b.op_id]);
  const saldo = (op?.precio||0) - (parseFloat(totalCobrado.total)||0) - (op?.sena||0);
  await log('movimiento', `${b.tipo||'Cobro'} OP ${op?.numero}: $${b.monto}`, req.user.username);
  res.json({ ok: true, saldo_restante: Math.max(0, saldo) });
}

async function handleOPDiseno(req, res) {
  await run('UPDATE ops SET diseno_ok = $1 WHERE id = $2', [req.body.diseño_ok ?? req.body.diseno_ok, req.body.id]);
  res.json({ ok: true });
}

// ═══ CLIENTES ═══
async function handleClientesGet(req, res) {
  const rows = await query(`SELECT c.*,
    (SELECT COUNT(*) FROM ops WHERE cliente_id = c.id) as total_ops,
    (SELECT COALESCE(SUM(precio),0) FROM ops WHERE cliente_id = c.id) as total_facturado
    FROM clientes c ORDER BY c.nombre`);
  res.json(rows);
}
async function handleClienteSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run('UPDATE clientes SET nombre=$1, tel=$2, email=$3, cuit=$4, direccion=$5, notas=$6, comision=$7, nombre_empresa=$8, telefono_whatsapp=$9 WHERE id=$10',
      [b.nombre, b.tel||null, b.email||null, b.cuit||null, b.direccion||null, b.notas||null, b.comision||0, b.nombre_empresa||null, b.telefono_whatsapp||null, b.id]);
  } else {
    await run('INSERT INTO clientes (nombre, tel, email, cuit, direccion, notas, comision, nombre_empresa, telefono_whatsapp) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [b.nombre, b.tel||null, b.email||null, b.cuit||null, b.direccion||null, b.notas||null, b.comision||0, b.nombre_empresa||null, b.telefono_whatsapp||null]);
  }
  await log('cliente', `Cliente: ${b.nombre}`, req.user.username);
  res.json({ ok: true });
}
async function handleClienteDel(req, res) {
  await run('DELETE FROM clientes WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

// ═══ PROVEEDORES ═══
async function handleProveedoresGet(req, res) {
  res.json(await query('SELECT * FROM proveedores ORDER BY nombre'));
}
async function handleProveedorSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run('UPDATE proveedores SET nombre=$1, rubro=$2, contacto=$3, tel=$4, email=$5, cuit=$6, direccion=$7, notas=$8 WHERE id=$9',
      [b.nombre, b.rubro||null, b.contacto||null, b.tel||null, b.email||null, b.cuit||null, b.direccion||null, b.notas||null, b.id]);
  } else {
    await run('INSERT INTO proveedores (nombre, rubro, contacto, tel, email, cuit, direccion, notas) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [b.nombre, b.rubro||null, b.contacto||null, b.tel||null, b.email||null, b.cuit||null, b.direccion||null, b.notas||null]);
  }
  res.json({ ok: true });
}
async function handleProveedorDel(req, res) {
  await run('DELETE FROM proveedores WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

// ═══ CALENDARIO ═══
async function handleEventosGet(req, res) {
  const isAdmin = req.user.rol === 'admin';
  let q = 'SELECT * FROM eventos';
  if (!isAdmin) q += ' WHERE solo_admin = 0';
  q += ' ORDER BY fecha';
  res.json(await query(q));
}
async function handleEventoSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run('UPDATE eventos SET titulo=$1, tipo=$2, fecha=$3, monto=$4, notas=$5, repetir=$6, solo_admin=$7, usuario=$8 WHERE id=$9',
      [b.titulo, b.tipo, b.fecha, b.monto||0, b.notas||null, b.repetir||0, b.solo_admin||0, req.user.username, b.id]);
  } else {
    await run('INSERT INTO eventos (titulo, tipo, fecha, monto, notas, repetir, solo_admin, usuario) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [b.titulo, b.tipo, b.fecha, b.monto||0, b.notas||null, b.repetir||0, b.solo_admin||0, req.user.username]);
  }
  res.json({ ok: true });
}

// ═══ PERSONAL ═══
async function handlePersonalGet(req, res) {
  const rows = await query('SELECT * FROM personal ORDER BY nombre');
  const now = new Date();
  const mesActual = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  for (const p of rows) {
    const adel = await queryOne("SELECT COALESCE(SUM(monto),0) as total FROM adelantos WHERE personal_id = $1 AND fecha LIKE $2", [p.id, mesActual+'%']);
    p.adelanto_mes = parseFloat(adel.total);
  }
  res.json(rows);
}
async function handlePersonalSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run('UPDATE personal SET nombre=$1, rol=$2, sueldo=$3, dia_pago=$4, tel=$5 WHERE id=$6',
      [b.nombre, b.rol||null, b.sueldo||0, b.dia_pago||1, b.tel||null, b.id]);
  } else {
    await run('INSERT INTO personal (nombre, rol, sueldo, dia_pago, tel) VALUES ($1,$2,$3,$4,$5)',
      [b.nombre, b.rol||null, b.sueldo||0, b.dia_pago||1, b.tel||null]);
  }
  res.json({ ok: true });
}
async function handlePersonalDel(req, res) {
  await run('DELETE FROM adelantos WHERE personal_id = $1', [req.body.id]);
  await run('DELETE FROM personal WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}
async function handleAdelantoAdd(req, res) {
  const b = req.body;
  await run('INSERT INTO adelantos (personal_id, monto, fecha, nota, usuario) VALUES ($1,$2,$3,$4,$5)',
    [b.personal_id, b.monto, b.fecha||today(), b.nota||null, req.user.username]);
  const pers = await queryOne('SELECT nombre FROM personal WHERE id = $1', [b.personal_id]);
  await run('INSERT INTO movimientos (fecha, hora, tipo, descripcion, monto, usuario) VALUES ($1,$2,$3,$4,$5,$6)',
    [b.fecha||today(), nowTime(), 'gasto', `Adelanto: ${pers?.nombre||''}`, b.monto, req.user.username]);
  res.json({ ok: true });
}

// ═══ STOCK ═══
async function handleStockGet(req, res) {
  res.json(await query('SELECT * FROM stock ORDER BY nombre'));
}
async function handleStockSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run('UPDATE stock SET nombre=$1, unidad=$2, cantidad=$3, minimo=$4, maximo=$5, nota=$6 WHERE id=$7',
      [b.nombre, b.unidad||null, b.cantidad||0, b.minimo||0, b.maximo||0, b.nota||null, b.id]);
  } else {
    await run('INSERT INTO stock (nombre, unidad, cantidad, minimo, maximo, nota) VALUES ($1,$2,$3,$4,$5,$6)',
      [b.nombre, b.unidad||null, b.cantidad||0, b.minimo||0, b.maximo||0, b.nota||null]);
  }
  res.json({ ok: true });
}
async function handleStockAjustar(req, res) {
  await run('UPDATE stock SET cantidad = $1 WHERE id = $2', [req.body.cantidad, req.body.id]);
  res.json({ ok: true });
}

// ═══ CONFIG ═══
async function handleOpcionesGet(req, res) {
  const rows = await query('SELECT * FROM opciones');
  const result = {};
  rows.forEach(r => { try { result[r.clave] = JSON.parse(r.valor); } catch { result[r.clave] = r.valor; } });
  res.json(result);
}
async function handleOpcionesSave(req, res) {
  const b = req.body;
  for (const [k, v] of Object.entries(b)) {
    const val = typeof v === 'string' ? v : JSON.stringify(v);
    await run(`INSERT INTO opciones (clave, valor) VALUES ($1, $2)
      ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor`, [k, val]);
  }
  res.json({ ok: true });
}
async function handleNegocioGet(req, res) {
  const biz = await queryOne('SELECT * FROM negocio WHERE id = 1');
  res.json(biz || {});
}
async function handleNegocioSave(req, res) {
  const b = req.body;
  await run('UPDATE negocio SET nombre=$1, cuit=$2, direccion=$3, tel=$4, email=$5, pie_recibo=$6 WHERE id=1',
    [b.nombre||'', b.cuit||'', b.direccion||'', b.tel||'', b.email||'', b.pie_recibo||'']);
  res.json({ ok: true });
}
async function handleUsuariosGet(req, res) {
  res.json(await query('SELECT id, nombre, username, rol, color, activo, created_at FROM usuarios ORDER BY id'));
}
async function handleUsuarioSave(req, res) {
  const b = req.body;
  if (b.id) {
    if (b.password) {
      const hash = bcrypt.hashSync(b.password, 10);
      await run('UPDATE usuarios SET nombre=$1, username=$2, password=$3, rol=$4, color=$5, activo=$6 WHERE id=$7',
        [b.nombre||'', b.username, hash, b.rol||'operador', b.color||'#6366f1', b.activo??1, b.id]);
    } else {
      await run('UPDATE usuarios SET nombre=$1, username=$2, rol=$3, color=$4, activo=$5 WHERE id=$6',
        [b.nombre||'', b.username, b.rol||'operador', b.color||'#6366f1', b.activo??1, b.id]);
    }
  } else {
    if (!b.password) return res.status(400).json({ error: 'Contraseña obligatoria para nuevo usuario' });
    const hash = bcrypt.hashSync(b.password, 10);
    await run('INSERT INTO usuarios (nombre, username, password, rol, color, activo) VALUES ($1,$2,$3,$4,$5,$6)',
      [b.nombre||'', b.username, hash, b.rol||'operador', b.color||'#6366f1', b.activo??1]);
  }
  res.json({ ok: true });
}
async function handleUsuarioDel(req, res) {
  await run('DELETE FROM usuarios WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

// ═══ CIERRES ═══
async function handleCierrePreview(req, res) {
  const fecha = req.body.fecha || today();
  const movs = await query(`SELECT tipo, metodo_pago, SUM(monto) as total, COUNT(*) as cantidad
    FROM movimientos WHERE fecha = $1 GROUP BY tipo, metodo_pago`, [fecha]);
  const existing = await queryOne('SELECT * FROM cierres WHERE fecha = $1', [fecha]);
  res.json({ movimientos: movs, cierre_existente: existing });
}
async function handleCierreGuardar(req, res) {
  const b = req.body;
  const fecha = b.fecha || today();
  const movs = await query('SELECT * FROM movimientos WHERE fecha = $1', [fecha]);
  const datos = JSON.stringify({ movimientos: movs, timestamp: new Date().toISOString() });
  const existing = await queryOne('SELECT id FROM cierres WHERE fecha = $1', [fecha]);
  if (existing) {
    await run('UPDATE cierres SET datos=$1, notas=$2, saldo_inicial=$3, cerrado_por=$4 WHERE id=$5',
      [datos, b.notas||'', b.saldo_inicial||0, req.user.username, existing.id]);
  } else {
    await run('INSERT INTO cierres (fecha, datos, notas, saldo_inicial, cerrado_por) VALUES ($1,$2,$3,$4,$5)',
      [fecha, datos, b.notas||'', b.saldo_inicial||0, req.user.username]);
  }
  await log('cierre', `Cierre de caja: ${fecha}`, req.user.username);
  res.json({ ok: true });
}
async function handleCierresHistorial(req, res) {
  res.json(await query('SELECT id, fecha, notas, saldo_inicial, cerrado_por, created_at FROM cierres ORDER BY fecha DESC LIMIT 30'));
}

// ═══ STATS ═══
async function handleStatsGet(req, res) {
  const dias = req.body.dias || 7;
  const desde = new Date(Date.now() - dias * 86400000).toISOString().split('T')[0];

  const ingresos = await query(`SELECT fecha, SUM(monto) as total FROM movimientos
    WHERE fecha >= $1 AND tipo IN ('pedido','cobro') GROUP BY fecha ORDER BY fecha`, [desde]);
  const egresos = await query(`SELECT fecha, SUM(monto) as total FROM movimientos
    WHERE fecha >= $1 AND tipo IN ('gasto','pago') GROUP BY fecha ORDER BY fecha`, [desde]);
  const porTipo = await query(`SELECT tipo, SUM(monto) as total, COUNT(*) as cantidad FROM movimientos
    WHERE fecha >= $1 GROUP BY tipo`, [desde]);
  const porMetodo = await query(`SELECT metodo_pago, SUM(monto) as total FROM movimientos
    WHERE fecha >= $1 AND tipo IN ('pedido','cobro') AND metodo_pago IS NOT NULL GROUP BY metodo_pago`, [desde]);
  const topClientes = await query(`SELECT c.nombre, COUNT(o.id) as ops, SUM(o.precio) as total
    FROM ops o JOIN clientes c ON o.cliente_id = c.id
    WHERE o.created_at >= $1 GROUP BY c.nombre, o.cliente_id ORDER BY total DESC LIMIT 10`, [desde]);

  res.json({ ingresos, egresos, porTipo, porMetodo, topClientes });
}

// ═══ ACTIVIDAD ═══
async function handleActividadGet(req, res) {
  const { desde, hasta, usuario, tipo } = req.body;
  let q = 'SELECT * FROM actividad WHERE 1=1';
  const params = [];
  let i = 1;
  if (desde) { q += ` AND fecha >= $${i++}`; params.push(desde + ' 00:00:00'); }
  if (hasta) { q += ` AND fecha <= $${i++}`; params.push(hasta + ' 23:59:59'); }
  if (usuario) { q += ` AND usuario = $${i++}`; params.push(usuario); }
  if (tipo) { q += ` AND tipo = $${i++}`; params.push(tipo); }
  q += ' ORDER BY fecha DESC LIMIT 200';
  res.json(await query(q, params));
}

// ═══ CATEGORÍAS ═══
async function handleCategoriasGet(req, res) {
  res.json(await query('SELECT * FROM categorias_producto ORDER BY nombre'));
}
async function handleCategoriaSave(req, res) {
  const b = req.body;
  const slug = b.slug || slugify(b.nombre);
  if (b.id) {
    await run('UPDATE categorias_producto SET nombre=$1, slug=$2, tipo=$3 WHERE id=$4', [b.nombre, slug, b.tipo||'simple', b.id]);
  } else {
    await run('INSERT INTO categorias_producto (nombre, slug, tipo) VALUES ($1,$2,$3)', [b.nombre, slug, b.tipo||'simple']);
  }
  res.json({ ok: true });
}
async function handleCategoriaDel(req, res) {
  await run('DELETE FROM categorias_producto WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

// ═══ PRODUCTOS v2 ═══
async function handleProductosGet(req, res) {
  const config = await queryOne('SELECT * FROM configuracion WHERE id = 1');
  const dolarBlue = parseFloat(config?.valor_dolar_blue || 1050);
  const ganancia = parseFloat(config?.porcentaje_ganancia || 0);
  const rows = await query(`
    SELECT p.*, c.nombre as categoria_nombre, c.slug as categoria_slug, c.tipo as categoria_tipo,
      ROUND(p.precio_usd * $1 * (1 + $2 / 100.0), 2) as precio_ars
    FROM productos p
    LEFT JOIN categorias_producto c ON p.categoria_id = c.id
    ORDER BY c.nombre, p.nombre
  `, [dolarBlue, ganancia]);
  res.json(rows);
}
async function handleProductoSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run(`UPDATE productos SET categoria_id=$1, nombre=$2, precio_usd=$3, tiempo_entrega=$4,
      demanda=$5, especificaciones=$6, activo=$7, updated_at=NOW() WHERE id=$8`,
      [b.categoria_id||null, b.nombre, b.precio_usd||0, b.tiempo_entrega||null,
       b.demanda||0, b.especificaciones||null, b.activo??1, b.id]);
  } else {
    await run(`INSERT INTO productos (categoria_id, nombre, precio_usd, tiempo_entrega, demanda, especificaciones, activo)
      VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [b.categoria_id||null, b.nombre, b.precio_usd||0, b.tiempo_entrega||null,
       b.demanda||0, b.especificaciones||null, b.activo??1]);
  }
  await log('producto', `Producto: ${b.nombre}`, req.user.username);
  res.json({ ok: true });
}
async function handleProductoDel(req, res) {
  await run('DELETE FROM productos WHERE id = $1', [req.body.id]);
  res.json({ ok: true });
}

// ═══ CONFIGURACIÓN ═══
async function handleConfiguracionGet(req, res) {
  const cfg = await queryOne('SELECT * FROM configuracion WHERE id = 1');
  res.json(cfg || { id: 1, valor_dolar_blue: 1050, porcentaje_ganancia: 0 });
}
async function handleConfiguracionSave(req, res) {
  const b = req.body;
  await run(`INSERT INTO configuracion (id, valor_dolar_blue, porcentaje_ganancia) VALUES (1, $1, $2)
    ON CONFLICT (id) DO UPDATE SET valor_dolar_blue = $1, porcentaje_ganancia = $2`,
    [b.valor_dolar_blue || 1050, b.porcentaje_ganancia || 0]);
  await log('config', `Config: Dólar blue $${b.valor_dolar_blue}, Ganancia ${b.porcentaje_ganancia}%`, req.user.username);
  res.json({ ok: true });
}

// ═══ ÓRDENES DE PEDIDO ═══
async function syncOrdenToOP(orden, username) {
  const existing = await queryOne('SELECT op_id FROM ordenes_pedido WHERE id = $1 AND op_id IS NOT NULL', [orden.id]);
  if (existing?.op_id) return;
  const producto = await queryOne(`SELECT p.nombre, c.nombre as cat FROM productos p
    LEFT JOIN categorias_producto c ON p.categoria_id = c.id WHERE p.id = $1`, [orden.producto_id]);
  const numero = await nextOPNumero();
  const vars = orden.variables_elegidas
    ? (typeof orden.variables_elegidas === 'string' ? JSON.parse(orden.variables_elegidas) : orden.variables_elegidas)
    : {};
  const varsStr = Object.keys(vars).length ? ' | ' + Object.entries(vars).map(([k,v]) => `${k}: ${v}`).join(', ') : '';
  const desc = `${producto?.nombre || 'Pedido web'} x${orden.cantidad}${varsStr}`;
  const r = await pool.query(
    `INSERT INTO ops (numero, estado, descripcion, cliente_id, cantidad, precio, notas, usuario, creado_por)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [numero, 'Presupuestado', desc, orden.cliente_id||null, orden.cantidad||1,
     orden.precio_final_ars||0, `Auto-generada desde Orden Web #${orden.id}`, username, username]);
  const opId = r.rows[0].id;
  await run('UPDATE ordenes_pedido SET op_id=$1 WHERE id=$2', [opId, orden.id]);
  await log('op_nueva', `OP ${numero} generada desde Orden Web #${orden.id}`, username);
}
async function handleOrdenesGet(req, res) {
  const estado = req.body.estado;
  let q = `SELECT ord.*, c.nombre as cliente_nombre, c.telefono_whatsapp,
    p.nombre as producto_nombre, p.precio_usd,
    cat.nombre as categoria_nombre,
    o.numero as op_numero, o.estado as op_estado
    FROM ordenes_pedido ord
    LEFT JOIN clientes c ON ord.cliente_id = c.id
    LEFT JOIN productos p ON ord.producto_id = p.id
    LEFT JOIN categorias_producto cat ON p.categoria_id = cat.id
    LEFT JOIN ops o ON ord.op_id = o.id`;
  const params = [];
  if (estado) { q += ' WHERE ord.estado = $1'; params.push(estado); }
  q += ' ORDER BY ord.id DESC';
  res.json(await query(q, params));
}
async function handleOrdenSave(req, res) {
  const b = req.body;
  if (b.id) {
    await run(`UPDATE ordenes_pedido SET cliente_id=$1, producto_id=$2, cantidad=$3,
      variables_elegidas=$4, precio_final_ars=$5, estado=$6, notas=$7, updated_at=NOW() WHERE id=$8`,
      [b.cliente_id||null, b.producto_id||null, b.cantidad||1,
       b.variables_elegidas ? JSON.stringify(b.variables_elegidas) : null,
       b.precio_final_ars||0, b.estado||'Pendiente', b.notas||null, b.id]);
    if (b.estado === 'Producción') await syncOrdenToOP(b, req.user.username);
  } else {
    const r = await pool.query(`INSERT INTO ordenes_pedido (cliente_id, producto_id, cantidad,
      variables_elegidas, precio_final_ars, estado, notas) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [b.cliente_id||null, b.producto_id||null, b.cantidad||1,
       b.variables_elegidas ? JSON.stringify(b.variables_elegidas) : null,
       b.precio_final_ars||0, b.estado||'Pendiente', b.notas||null]);
    b.id = r.rows[0].id;
    if (b.estado === 'Producción') await syncOrdenToOP(b, req.user.username);
  }
  await log('orden', `Orden #${b.id}: ${b.estado}`, req.user.username);
  res.json({ ok: true, id: b.id });
}
async function handleOrdenEstado(req, res) {
  const { id, estado } = req.body;
  await run('UPDATE ordenes_pedido SET estado=$1, updated_at=NOW() WHERE id=$2', [estado, id]);
  if (estado === 'Producción') {
    const orden = await queryOne('SELECT * FROM ordenes_pedido WHERE id = $1', [id]);
    if (orden) await syncOrdenToOP(orden, req.user.username);
  }
  await log('orden_estado', `Orden #${id} → ${estado}`, req.user.username);
  res.json({ ok: true });
}

// ── API Pública: precios en ARS para el e-commerce (sin auth) ──
app.get('/api/public/productos', async (req, res) => {
  try {
    const config = await queryOne('SELECT * FROM configuracion WHERE id = 1');
    const dolarBlue = parseFloat(config?.valor_dolar_blue || 1050);
    const ganancia = parseFloat(config?.porcentaje_ganancia || 0);
    const rows = await query(`
      SELECT p.id, p.nombre, p.tiempo_entrega, p.demanda, p.especificaciones, p.precio_usd,
        ROUND(p.precio_usd * $1 * (1 + $2 / 100.0), 2) as precio_ars,
        c.nombre as categoria, c.slug as categoria_slug, c.tipo as categoria_tipo
      FROM productos p
      LEFT JOIN categorias_producto c ON p.categoria_id = c.id
      WHERE p.activo = 1
      ORDER BY c.nombre, p.nombre
    `, [dolarBlue, ganancia]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/public/categorias', async (req, res) => {
  try {
    res.json(await query('SELECT * FROM categorias_producto ORDER BY nombre'));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── Catch-all: serve ERP ──
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'caja.html'));
});

// ── Start ──
async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log(`\n🖨️  Gráfica Pro corriendo en http://localhost:${PORT}\n`);
      console.log('   Usuario: admin');
      console.log('   Contraseña: admin123\n');
      console.log('   DB: PostgreSQL (' + (process.env.DATABASE_URL ? 'remota' : 'local') + ')\n');
    });
  } catch (e) {
    console.error('❌ Error conectando a PostgreSQL:', e.message);
    console.error('\n   Asegurate de tener PostgreSQL corriendo y la DB creada:');
    console.error('   CREATE DATABASE grafica_pro;\n');
    console.error('   O configurá DATABASE_URL en las variables de entorno.\n');
    process.exit(1);
  }
}
start();
