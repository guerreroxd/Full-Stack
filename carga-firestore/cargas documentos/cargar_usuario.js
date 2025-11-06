// 1. Importar herramientas
const { Firestore } = require('@google-cloud/firestore');
const fs = require('fs');
const csv = require('csv-parser');

// 2. Conectarse a la base de datos
const db = new Firestore({
  keyFilename: './llave.json',
});

// 3. APUNTAR A LA COLECCIÓN 'usuarios'
const coleccionRef = db.collection('usuarios');

async function cargarUsuariosCSV() {
  console.log("Iniciando la carga desde usuarios.csv...");
  
  const bulkWriter = db.bulkWriter();
  let contador = 0;
  let contadorSaltadas = 0;

  // 4. LEER EL ARCHIVO 'usuarios.csv'
  fs.createReadStream('usuarios.csv')
    .pipe(csv({ bom: true })) // Usamos bom: true por si acaso
    .on('data', (row) => {
      
      // Validamos que la fila no esté vacía
      if (!row.uid || row.uid.trim() === "") {
        contadorSaltadas++;
        return; // Saltar esta fila
      }

      contador++;
      console.log(`Procesando usuario ${contador}: ${row.email}`);

      // 5. Convertimos los datos del CSV a la estructura de Firestore
      // Respetamos las mayúsculas de tu captura de pantalla
      const documentoParaFirestore = {
        Email: row.email,
        Nombre: row.nombre,
        Telefono: row.telefono,
        // Convertimos la fecha a un Timestamp de Firestore
        fecharegistro: new Date(row.fecharegistro), 
        // Convertimos el texto 'true' a un booleano
        marketingOptIn: (row.marketingOptIn === 'true'), 
        
        // Construimos el mapa 'Direccion'
        Direccion: {
          ciudad: row.ciudad,
          departamento: row.departamento,
          pais: row.pais
        }
      };

      // 6. Usamos el 'uid' del CSV como ID del documento
      const docRef = coleccionRef.doc(row.uid); 
      
      // 7. Usamos 'set' para crear o sobrescribir
      bulkWriter.set(docRef, documentoParaFirestore);
    })
    .on('end', async () => {
      console.log("------------------------------------------");
      console.log(`Se terminó de leer el archivo CSV. Se procesaron ${contador} usuarios.`);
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
cargarUsuariosCSV();