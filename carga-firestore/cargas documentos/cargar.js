// 1. Importar herramientas
const { Firestore } = require('@google-cloud/firestore');
const fs = require('fs');
const csv = require('csv-parser');

// 2. Conectarse a la base de datos
const db = new Firestore({
  keyFilename: './llave.json',
});

// 3. APUNTAR A LA COLECCIÓN 'ordenes'
const coleccionRef = db.collection('ordenes');

async function cargarOrdenesCSV() {
  console.log("Iniciando la carga desde ordenes.csv (Versión Corregida)...");
  
  const bulkWriter = db.bulkWriter();
  let contador = 0;

  // 4. LEER EL ARCHIVO 'ordenes.csv'
  fs.createReadStream('ordenes.csv')
    .pipe(csv())
    .on('data', (row) => {
      // 'row' es una fila del CSV
      contador++;
      console.log(`Procesando orden ${contador}: ${row.ordenId}`);

      // 5. ¡VERSIÓN CORREGIDA!
      // Armamos el documento EXACTAMENTE como en tu captura de pantalla.
      const documentoParaFirestore = {
        
        // Construimos el mapa 'envio'
        envio: {
          direccion: row.envio_direccion,
          transportadora: row.envio_transportadora || "Interrapidisimo",
          estado: row.envio_estado,
          entregado: (row.envio_entregado === 'true'),
          fechaEntrega: row.envio_fechaEntrega || null,
          fecha: row.fecha // <-- CAMBIO: 'fecha' AHORA ESTÁ DENTRO DE 'envio'
        },

        // Construimos el mapa 'pago'
        pago: {
          referencia: row.pago_referencia,
          usuarioId: row.usuarioId // <-- CAMBIO: 'usuarioId' AHORA ESTÁ DENTRO DE 'pago'
        }
      };

      // 6. Usamos el 'ordenId' del CSV como ID del documento
      const docRef = coleccionRef.doc(row.ordenId); 
      
      // 7. Usamos 'set' para crear o sobrescribir
      bulkWriter.set(docRef, documentoParaFirestore);
    })
    .on('end', async () => {
      console.log("------------------------------------------");
      console.log(`Se terminó de leer el archivo CSV. Se procesaron ${contador} ordenes.`);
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
cargarOrdenesCSV();