const XLSX = require('xlsx');
const { Pool } = require('pg');
const fs = require('fs');

const EXCEL_PATH = 'C:\\Users\\Gabriel\\Documents\\jen-ecografica\\catalogo ecografica.xlsx';
const SEED_FILE = 'catalog_seed.sql';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/grafica_pro',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

async function importCatalog() {
  console.log('🚀 Iniciando importación de catálogo...');
  
  let sqlStatements = [];
  sqlStatements.push('TRUNCATE items_catalogo, productos, categorias_producto RESTART IDENTITY CASCADE;');

  try {
    const workbook = XLSX.readFile(EXCEL_PATH);
    const sheet = workbook.Sheets['Lista de Precios'];
    if (!sheet) throw new Error('No se encontró la hoja "Lista de Precios"');
    
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    
    // Probar conexión a la DB
    let isDbConnected = false;
    try {
        await pool.query('SELECT 1');
        isDbConnected = true;
        await pool.query('TRUNCATE items_catalogo, productos, categorias_producto RESTART IDENTITY CASCADE');
    } catch (e) {
        console.warn('⚠️ No se pudo conectar a la DB local. Generando archivo SQL seed en su lugar.');
    }
    
    let currentCategoryId = null;
    let counts = { cats: 0, prods: 0, items: 0 };

    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        if (!row || row.length === 0) continue;

        // Detectar categoría (Fila con 📌 en la primera columna o que parezca un header)
        if (row[0] && typeof row[0] === 'string' && row[0].includes('📌')) {
            const catName = row[0].replace('📌', '').trim();
            sqlStatements.push(`INSERT INTO categorias_producto (nombre) VALUES ('${catName.replace(/'/g, "''")}') ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre;`);
            
            if (isDbConnected) {
                const res = await pool.query('INSERT INTO categorias_producto (nombre) VALUES ($1) ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre RETURNING id', [catName]);
                currentCategoryId = res.rows[0].id;
            } else {
                currentCategoryId = counts.cats + 1; // Fake ID for SQL generation logic
            }
            counts.cats++;
            console.log(`📂 Categoría: ${catName}`);
            continue;
        }

        // Si no hay categoría aún, saltar
        if (!currentCategoryId) continue;

        // Fila de producto: [null, Producto, Material, Formato/Unidad, Precio, Estrellas...]
        // Basado en el análisis previo de la hoja "Lista de Precios"
        const productName = row[1];
        const material = row[2];
        const formato = row[3];
        const precioStr = row[4];
        const estrellas = row[5];

        if (!productName || typeof productName !== 'string' || productName.trim() === '') continue;

        // Verificar si el producto ya existe en esta categoría (para no duplicar el nombre base)
        let productId;
        if (isDbConnected) {
            let resProd = await pool.query('SELECT id FROM productos WHERE nombre = $1 AND categoria_id = $2', [productName, currentCategoryId]);
            if (resProd.rows.length === 0) {
                const insProd = await pool.query('INSERT INTO productos (categoria_id, nombre) VALUES ($1, $2) RETURNING id', [currentCategoryId, productName]);
                productId = insProd.rows[0].id;
                counts.prods++;
            } else {
                productId = resProd.rows[0].id;
            }
        } else {
            productId = counts.prods + 1; // Fake ID
            sqlStatements.push(`INSERT INTO productos (categoria_id, nombre) VALUES ((SELECT id FROM categorias_producto WHERE nombre = '${data.find(r => r[0] && r[0].includes('📌') && data.indexOf(r) < i && data.lastIndexOf(r) < i)[0].replace('📌','').trim().replace(/'/g, "''")}'), '${productName.replace(/'/g, "''")}');`);
            counts.prods++;
        }

        // Limpiar precio: "$ 8.500" -> 8500
        let precio = 0;
        if (precioStr) {
            precio = parseFloat(String(precioStr).replace(/[^0-9.]/g, '').replace(',', '.'));
            if (isNaN(precio)) precio = 0;
            // Manejo de puntos de miles si es necesario (ej: 8.500 -> 8500)
            if (String(precioStr).includes('.') && !String(precioStr).includes(',')) {
               // En Argentina el punto suele ser miles. Si hay un solo punto, lo removemos antes de parsear si sospechamos que es miles.
               // Pero parseFloat con puntos suele fallar si no es decimal.
               precio = parseFloat(String(precioStr).replace('$', '').replace(/\./g, '').trim());
            }
        }

        // Insertar item del catálogo
        if (isDbConnected) {
            await pool.query(`INSERT INTO items_catalogo 
                (producto_id, material, formato, precio, estrellas) 
                VALUES ($1, $2, $3, $4, $5)`,
                [productId, material, formato, precio, estrellas]);
        } else {
            sqlStatements.push(`INSERT INTO items_catalogo (producto_id, material, formato, precio, estrellas) VALUES ((SELECT id FROM productos WHERE nombre = '${productName.replace(/'/g, "''")}' LIMIT 1), '${(material||"").toString().replace(/'/g, "''")}', '${(formato||"").toString().replace(/'/g, "''")}', ${precio}, '${(estrellas||"").toString().replace(/'/g, "''")}');`);
        }
        counts.items++;
    }

    // Escribir archivo SQL
    fs.writeFileSync(SEED_FILE, sqlStatements.join('\n'));
    console.log(`\n📄 Archivo SQL generado: ${SEED_FILE}`);

    console.log(`\n✅ Importación finalizada:`);
    console.log(`   - Categorías: ${counts.cats}`);
    console.log(`   - Productos: ${counts.prods}`);
    console.log(`   - Variantes: ${counts.items}`);

  } catch (err) {
    console.error('❌ Error en la importación:', err.message);
  } finally {
    await pool.end();
  }
}

importCatalog();
