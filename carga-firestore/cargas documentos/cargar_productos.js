// 1. Importar herramientas
const { Firestore } = require('@google-cloud/firestore');
const fs = require('fs');
const csv = require('csv-parser');

// 2. Conectarse a la base de datos
const db = new Firestore({
  keyFilename: './llave.json',
});

// 3. APUNTAR A LA COLECCIÓN 'productos'
const coleccionRef = db.collection('productos');

async function cargarProductosCSV() {
  console.log("Iniciando la carga desde productos.csv...");
  
  const bulkWriter = db.bulkWriter();
  let contador = 0;

  // 4. LEER EL ARCHIVO 'productos.csv'
  fs.createReadStream('productos.csv')
    .pipe(csv())
    .on('data', (row) => {
      contador++;
      console.log(`Procesando producto ${contador}: ${row.nombre}`);

      // 5. Convertimos los datos del CSV a la estructura de Firestore
      // Esta vez es "plana", sin anidación
      const documentoParaFirestore = {
        nombre: row.nombre,
        descripcion: row.descripcion,
        marca: row.marca,
        categoria: row.categoria,
        // Convertimos a números, ya que el CSV los lee como texto
        precio: parseFloat(row.precio),
        stock: parseInt(row.stock, 10)
      };

      // 6. Usamos el 'productoId' del CSV como ID del documento
      // Esto hace que el producto sea actualizable
      const docRef = coleccionRef.doc(row.productoId); 
      
      // 7. Usamos 'set' para crear o sobrescribir
      bulkWriter.set(docRef, documentoParaFirestore);
    })
    .on('end', async () => {
      console.log("------------------------------------------");
      console.log(`Se terminó de leer el archivo CSV. Se procesaron ${contador} productos.`);
      console.log("Enviando escrituras a Firestore...");
      
      await bulkWriter.close();
      
      console.log(`✅ ¡Carga masiva completada! Se escribieron/actualizaron ${contador} documentos.`);
      console.log("------------------------------------------");
    })
    .on('error', (error) => {
      console.error("Error leyendo el archivo CSV:", error);
    });
}

// 8. Ejecutar la función
cargarProductosCSV();