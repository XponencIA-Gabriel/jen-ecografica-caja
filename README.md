# 🖨️ Gráfica Pro — Sistema de Gestión Centralizado

Sistema ERP integral para **Ecográfica**, una imprenta gráfica. Construido sobre Node.js + Express + PostgreSQL, reemplaza el caótico flujo de Excel + PHP por una sola plataforma web con caja, pedidos, catálogo inteligente y conexión al e-commerce.

---

## 🛠️ Stack Tecnológico

| Componente | Tecnología | Razón |
|---|---|---|
| **Frontend ERP** | Vanilla JS / CSS3 | Código limpio, carga instantánea, sin dependencias de build |
| **Backend** | Node.js + Express | Alta performance, despliegue fácil en Render |
| **Base de datos** | PostgreSQL | Relacional, robusta, persistente — nunca se borra al hacer deploy |
| **Infraestructura** | Render (Blueprint) | Despliegue automático de servidor + DB en un solo paso |
| **E-commerce** | React/Vite (repo separado) | Web pública que consume `/api/public/productos` de este backend |

---

## 🌐 Rutas del Sistema

| Módulo | URL | Descripción |
|---|---|---|
| **Landing Page** | `/` | Sitio web público de Ecográfica |
| **ERP / Caja** | `/caja` | Sistema interno Gráfica Pro |
| **API interna** | `/api?action=...` | Endpoints autenticados (requieren sesión) |
| **API pública** | `/api/public/productos` | Catálogo con precios ARS en tiempo real (sin auth) |
| **API pública** | `/api/public/categorias` | Categorías del catálogo (sin auth) |

---

## 🗄️ Esquema de Base de Datos (v2)

El sistema usa **5 tablas core del catálogo** más las **tablas operativas** del ERP.

### Tablas del Catálogo (nuevas en v2)

#### `categorias_producto`
| Campo | Tipo | Descripción |
|---|---|---|
| `id` | SERIAL PK | — |
| `nombre` | TEXT UNIQUE | Ej: `Impresión Digital` |
| `slug` | TEXT | Ej: `impresion-digital` (para WooCommerce) |
| `tipo` | TEXT | `simple` o `configurable` |

#### `productos`
| Campo | Tipo | Descripción |
|---|---|---|
| `id` | SERIAL PK | — |
| `categoria_id` | FK → categorias_producto | — |
| `nombre` | TEXT | Ej: `Flyers A5 x500` |
| `precio_usd` | NUMERIC(10,2) | Precio base en dólares |
| `tiempo_entrega` | TEXT | Ej: `3 días hábiles` |
| `demanda` | INTEGER | Popularidad 1–5 (estrellitas) |
| `especificaciones` | TEXT | Ej: `150 gr interior / 300 gr tapa` |
| `activo` | INTEGER | `1` = visible en web |

#### `configuracion` *(una sola fila, id = 1)*
| Campo | Tipo | Descripción |
|---|---|---|
| `valor_dolar_blue` | NUMERIC | Ej: `1050.00` |
| `porcentaje_ganancia` | NUMERIC | Ej: `15.00` (%) |

> **Fórmula de precio:** `precio_ars = precio_usd × dolar_blue × (1 + ganancia%)`  
> Aplica en tiempo real a todos los endpoints públicos.

#### `clientes` *(extendida)*
Mantiene todos los campos originales más:
- `nombre_empresa` — Razón social del cliente
- `telefono_whatsapp` — Para el agente de notificaciones automáticas

#### `ordenes_pedido`
| Campo | Tipo | Descripción |
|---|---|---|
| `id` | SERIAL PK | Número de orden web |
| `cliente_id` | FK → clientes | — |
| `producto_id` | FK → productos | — |
| `cantidad` | INTEGER | — |
| `variables_elegidas` | JSONB | Ej: `{"terminacion":"Mate","faz":"doble"}` |
| `precio_final_ars` | NUMERIC | Precio snapshoteado al momento del pedido |
| `estado` | TEXT | `Pendiente` / `Producción` / `Listo` / `Entregado` |
| `op_id` | INTEGER FK | Link a la OP interna (auto-creada al pasar a Producción) |

### Tablas Operativas (ERP clásico)

`usuarios` · `ops` · `movimientos` · `pagos_op` · `clientes` · `proveedores` · `personal` · `adelantos` · `stock` · `eventos` · `cierres` · `actividad` · `negocio` · `opciones`

---

## ⚙️ Funcionalidades del ERP (`/caja`)

### 📦 Caja Diaria
Registra todos los movimientos del día (pedidos, cobros, gastos, pagos, pendientes). Cierre de caja con arqueo y snapshot histórico.

### 🗂️ Órdenes de Pedido (OPs)
Cada trabajo tiene estado, cliente, especificaciones técnicas, precio, seña y auditoría de quién lo modificó. Los cobros y pagos de OPs generan movimientos automáticos en caja.

### 📋 Catálogo Dashboard *(nuevo en v2)*
Vista estilo Excel del catálogo completo, agrupado por categoría con:
- **KPIs**: total productos, categorías, precio promedio USD/ARS, producto más demandado
- **Tabla interactiva** con filtro por categoría y buscador
- **Panel de dólar blue**: actualiza `valor_dolar_blue` y `porcentaje_ganancia` — los precios de toda la tabla (y de la web pública) cambian en tiempo real

### 👥 Clientes & Proveedores
Historial de compras, facturas acumuladas y datos de contacto (WhatsApp, CUIT).

### 👔 Personal
Sueldos, adelantos mensuales y cálculo de neto automático.

### 📅 Calendario
Eventos de pagos, entregas y vencimientos con vista mensual + panel de próximos eventos.

### 📊 Stats
Gráficos de ingresos vs egresos (Chart.js), desglose por método de pago y ranking de clientes.

### ⚙️ Config
Gestión de usuarios, datos del negocio y desplegables de pedidos (sustratos, gramajes, formatos, terminaciones).

---

## 🔄 Sincronización E-commerce ↔ ERP

Cuando una `orden_pedido` cambia a estado **"Producción"**:
1. Se crea automáticamente una **OP interna** en el sistema de caja
2. La orden queda vinculada a la OP vía `op_id`
3. El equipo de producción la ve en el board de pedidos como cualquier otra OP

---

## 🚀 Despliegue en Render (Blueprint)

```bash
# 1. Subí este repositorio a GitHub

# 2. En Render Dashboard:
#    New → Blueprint → Seleccioná el repo

# Render crea automáticamente:
# ✅ PostgreSQL gratuito
# ✅ Web Service Node.js conectado a la DB
# ✅ HTTPS automático
```

Las tablas y el usuario `admin` se crean solos en el primer arranque (`initDB()`).

> [!TIP]
> **Credenciales por defecto:** `admin` / `admin123`  
> Cambialas desde ⚙️ Config → Gestionar usuarios después del primer login.

---

## 🗃️ Estructura del Proyecto

```
jen-ecografica-caja/
├── server.js           # Backend: API + initDB + toda la lógica
├── caja.html           # Frontend ERP (SPA en Vanilla JS)
├── catalog_seed.sql    # Datos iniciales del catálogo (v2, con precio_usd)
├── migration_v2.sql    # Migración segura para DBs existentes (ALTER TABLE)
├── render.yaml         # Blueprint de despliegue automático en Render
├── package.json        # Dependencias: express, pg, bcryptjs, xlsx
└── public/             # Assets de la landing page pública
```

---

## 🔌 Variables de Entorno

| Variable | Descripción | Ejemplo |
|---|---|---|
| `DATABASE_URL` | URL de conexión PostgreSQL | `postgresql://user:pass@host/db` |
| `SESSION_SECRET` | Secreto para sesiones Express | Cadena aleatoria segura |
| `PORT` | Puerto del servidor (Render lo setea solo) | `3000` |

> [!NOTE]
> El sistema es **100% compatible con Supabase**. Solo cambiá `DATABASE_URL` por la URL de Supabase y funciona igual, ya que Supabase es PostgreSQL estándar.

---

## 📦 Endpoints de API Públicos (sin autenticación)

```
GET /api/public/productos
```
Devuelve todos los productos activos con `precio_ars` calculado en tiempo real:
```json
{
  "id": 1,
  "nombre": "Flyers A5 x500",
  "precio_usd": 15.00,
  "precio_ars": 18375.00,
  "tiempo_entrega": "3 días hábiles",
  "demanda": 5,
  "especificaciones": "150 gr couché brillante",
  "categoria": "Impresión Digital",
  "categoria_slug": "impresion-digital"
}
```

```
GET /api/public/categorias
```
Devuelve todas las categorías con slug y tipo.
