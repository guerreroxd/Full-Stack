// 1. Importar herramientas
const { Firestore } = require('@google-cloud/firestore');
const fs = require('fs');
const csv = require('csv-parser');

// 2. Conectarse a la base de datos
const db = new Firestore({
  keyFilename: './llave.json',
});

// 3. APUNTAR A LA COLECCIÓN 'reseñas'
const coleccionRef = db.collection('reseñas');

async function cargarReseñasCSV() {
  console.log("Iniciando la carga desde reseñas.csv (VERSIÓN FINAL SIN Ñ)...");
  
  const bulkWriter = db.bulkWriter();
  let contador = 0;
  let contadorSaltadas = 0;

  // 4. LEER EL ARCHIVO 'reseñas.csv'
  fs.createReadStream('reseñas.csv')
    .pipe(csv({ bom: true })) // 'bom: true' por si acaso
    .on('data', (row) => {
      
      // --- VALIDACIÓN SIN Ñ ---
      // Buscamos el header 'resenaId' (sin ñ)
      if (!row.resenaId || row.resenaId.trim() === "") {
        contadorSaltadas++;
        return; // Saltar esta fila
      }
      // --- FIN DE LA VALIDACIÓN ---

      contador++;
      // console.log(`Procesando reseña ${contador}: ${row.titulo}`);

      // 5. Convertimos los datos del CSV
      const documentoParaFirestore = {
        productoId: row.productoId,
        usuarioId: row.usuarioId,
        titulo: row.titulo,
        comentario: row.comentario,
        fecha: row.fecha, 
        calificacion: parseInt(row.calificacion, 10),
        verificado: (row.verificado === 'true')
      };

      // 6. Usamos el 'resenaId' (sin ñ)
      const docRef = coleccionRef.doc(row.resenaId); 
      
      // 7. Usamos 'set' para crear o sobrescribir
      bulkWriter.set(docRef, documentoParaFirestore);
    })
    .on('end', async () => {
      console.log("------------------------------------------");
      console.log(`Se terminó de leer el archivo CSV. Se procesaron ${contador} reseñas.`);
      if (contadorSaltadas > 0) {
        console.log(`(Se saltaron ${contadorSaltadas} filas vacías o sin ID)`);
      }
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
cargarReseñasCSV();