# 🖨️ Gráfica Pro — Sistema de Gestión Centralizado (v2.5)

Sistema ERP integral para **Ecográfica**, una imprenta gráfica. Construido sobre Node.js + Express + PostgreSQL, centraliza el flujo de caja, pedidos, catálogo inteligente y la integración total con el e-commerce React.

---

## 🚀 Novedades v2.5 (Integración Financiera)

En esta versión, el sistema de gestión ha evolucionado para capturar la realidad financiera del e-commerce de forma automática:

1.  **Trazabilidad de Comisiones**: Cada ingreso por Mercado Pago ahora calcula automáticamente la comisión (5.5%). La caja muestra el **Neto** real disponible.
2.  **Webhooks de Pago**: El sistema recibe notificaciones de Mercado Pago en tiempo real, creando automáticamente el **Cliente** y la **OP** en el ERP.
3.  **Gestión de Transferencias**: Soporte para pedidos por transferencia con CBU/Alias dinámico. Crea OPs en estado "Presupuestado" vinculadas al pedido web.
4.  **Cierres de Caja Inteligentes**: El resumen de cierre ahora desglosa comisiones totales y ventas por método de pago (MP, Transferencia, Efectivo).

---

## 🛠️ Stack Tecnológico

| Componente | Tecnología | Razón |
|---|---|---|
| **Frontend ERP** | Vanilla JS / CSS3 | Código limpio, carga instantánea, sin dependencias |
| **Backend** | Node.js + Express | Alta performance, escalabilidad fácil |
| **Base de datos** | PostgreSQL (Render) | Relacional, robusta, persistente |
| **E-commerce** | React/Vite | Interfaz premium que consume esta API |

---

## 🌐 Rutas del Sistema

| Módulo | URL | Descripción |
|---|---|---|
| **Landing Page** | `/` | Sitio web público de Ecográfica |
| **ERP / Caja** | `/caja` | Panel de gestión Gráfica Pro |
| **API Webhooks** | `/api/mp/webhook` | Recepción de pagos de Mercado Pago |
| **Simulador** | `/api/admin/simulate_webhook/:id` | Debug para forzar registro de órdenes |

---

## 🗄️ Esquema de Base de Datos (v2.5)

### Tablas clave para E-commerce

#### `ordenes_web`
Registra cada intento de compra en la web.
- `items`: JSON con el detalle de productos y specs.
- `metodo_pago`: `mercadopago` o `transferencia`.
- `mp_status`: Estado reportado por la pasarela.
- `op_id`: Referencia cruzada a la OP interna una vez aprobada.

#### `movimientos` (Caja)
- `comision_mp`: Nuevo campo que guarda el costo de transacción.
- `monto`: Monto bruto recibido del cliente.
- `metodo_pago`: Categorización automática (mp, efectivo, transferencia).

#### `ops` (Órdenes de Pedido)
- `comision_mp`: Copia de la comisión para reportes de rentabilidad por trabajo.
- `creado_por`: Identifica si la OP fue cargada manualmente o por `ecommerce-web`.

---

## ⚙️ Funcionalidades del ERP (`/caja`)

### 💰 Caja Diaria (Vista Neta)
La lista de movimientos ahora muestra el monto neto debajo del bruto en transacciones digitales, permitiendo una conciliación bancaria exacta sin calculadoras externas.

### 📊 Resumen Lateral & Cierres
- **Resumen**: Calcula el total neto restando comisiones de MP automáticamente.
- **Cierre de Caja**: Desglose por método de pago con suma de comisiones para validar contra el panel de Mercado Pago.

### 📋 Catálogo Dinámico
- **Dólar Blue**: Sincronización con `dolarapi.com` que actualiza precios en Web y ERP instantáneamente con un margen de ganancia configurable.

---

## 🔄 Flujo de Integración v2.5

1.  **Compra en la Web**: Se crea un registro en `ordenes_web`.
2.  **Pago Aprobado (MP)**: El Webhook dispara `processApprovedOrder`.
    - Busca/Crea al **Cliente** en el CRM.
    - Genera la **OP** en estado `Recibido`.
    - Registra el **Movimiento de Caja** con su respectiva comisión.
3.  **Pedido por Transferencia**:
    - Crea la **OP** en estado `Presupuestado`.
    - Notifica al administrador para validar el depósito y marcar como "Cobrado".

---

## 🚀 Despliegue & Variables de Entorno

Configurar en Render para habilitar todas las funciones:
- `MP_ACCESS_TOKEN`: Token secreto de Mercado Pago.
- `BANK_NAME`, `BANK_HOLDER`, `BANK_CBU`, `BANK_ALIAS`: Datos para la pantalla de transferencia.

---

*Desarrollado para Ecográfica — 2026*
