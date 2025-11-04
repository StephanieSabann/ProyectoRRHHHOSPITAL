// Archivo: server.js

// Carga las variables de entorno
require('dotenv').config(); 

const express = require('express');
const path = require('path'); 
const mysql = require('mysql2/promise'); // Módulo de MySQL2 con Promesas
const cors = require('cors'); 

const app = express();
const PORT = process.env.PORT || 3000; 

// ----------------------------------------------------------------------
// 1. CONFIGURACIÓN DEL POOL DE CONEXIONES Y MIDDLEWARE
// ----------------------------------------------------------------------

const pool = mysql.createPool({
    host: 'localhost',         
    user: 'root', 
    password: '', 
    database: 'rrhhhospital',
    waitForConnections: true,
    connectionLimit: 10,       
    queueLimit: 0
});

/**
 * Función para probar la conexión del Pool al inicio.
 */
async function testConnection() {
    let connection;
    try {
        // Pide una conexión del pool para probar
        connection = await pool.getConnection(); 
        console.log('✅ Conexión exitosa a la base de datos MySQL.'); 
        // ⚠️ Si ves este mensaje en la consola, tu conexión funciona.
    } catch (err) {
        console.error('❌ Error al conectar a la base de datos:', err.message);
        console.error('El servidor continuará, pero las peticiones SQL fallarán.');
    } finally {
        if (connection) {
            connection.release(); // Devuelve la conexión al pool
        }
    }
}

// Llama a la función de prueba para que se ejecute al iniciar el servidor.
testConnection(); 

// Habilita CORS
app.use(cors()); 
app.use(express.json());


// ----------------------------------------------------------------------
// 2. RUTAS DE EXPRESS: SERVIR ARCHIVOS ESTÁTICOS
// ----------------------------------------------------------------------

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html')); 
});


// ----------------------------------------------------------------------
// 3. RUTA DE PRUEBA (Mantenida)
// ----------------------------------------------------------------------
app.get('/prueba-conexion', async (req, res) => {
    try {
        const [results] = await pool.query('SELECT CURRENT_TIMESTAMP() AS server_time');
        
        res.json({
            status: 'Conexión y Consulta OK',
            timestamp_mysql: results[0].server_time,
            message: 'La base de datos respondió correctamente.'
        });

    } catch (error) {
        console.error('Error al ejecutar la consulta de prueba:', error);
        res.status(500).json({ 
            status: 'Error SQL', 
            message: 'La consulta falló, revisa el estado de tu servicio MySQL.'
        });
    }
});


// ----------------------------------------------------------------------
// 4. RUTA API PARA EL DASHBOARD DE RECLUTAMIENTO (Consulta Ultra Básica)
// ----------------------------------------------------------------------
app.get('/api/reclutamiento', async (req, res) => {
    try {
        // Consulta ULTRA BÁSICA para DIAGNÓSTICO.
        const query = `
SELECT
    SR.idSolicitud,
    SR.fecha_solicitud,
    CP.nombre_puesto AS puesto,
    TUE.nombre_unidad AS unidad_ejecutora,
    CD.nombre_depa AS departamento,
    ES.nombre_estado AS estado_soli,
    CONCAT(CRP.numero_renglon, ' - ', CRP.nombre_renglon) AS tipo_plaza
FROM
    SolicitudReclutamiento SR
JOIN
    Vacante V ON SR.idVacante = V.idVacante
JOIN
    Catalogo_Puesto CP ON V.idPuesto = CP.idPuesto
JOIN
    Estado_Soli ES ON SR.idEstado_Soli = ES.idEstado_Soli
JOIN
    UnidadEjecutora UE ON SR.idUnidad = UE.idUnidad
JOIN
    TipoUnidadEjecutora TUE ON UE.idTipoUnidadEjecutora = TUE.idTipoUnidadEjecutora
JOIN
    TipoPlaza TP ON V.idTipoPlaza = TP.idTipoPlaza
JOIN
    Catalogo_renglon_presupuestario CRP ON TP.idCatalogo_renglon_presupuestario = CRP.idCatalogo_renglon_presupuestario
JOIN Responsable R ON R.idResponsable = (
        SELECT idResponsable FROM UnidadEjecutora WHERE idUnidad = SR.idUnidad LIMIT 1
    )
JOIN
    Catalogo_Departamento CD ON R.idCatalogo_Departamento = CD.idCatalogo_Departamento
WHERE
    SR.idSolicitud IS NOT NULL
ORDER BY
    SR.fecha_solicitud DESC
LIMIT 100;
        `;
        
        const [rows] = await pool.query(query);
        
        res.json(rows); 
        
    } catch (error) {
        console.error('❌ Error al obtener datos del dashboard de reclutamiento:', error);
        res.status(500).json({ error: 'Error interno del servidor al obtener datos de reclutamiento.', details: error.message });
    }
});


// ----------------------------------------------------------------------
// 5. INICIAR SERVIDOR
// ----------------------------------------------------------------------
app.listen(PORT, () => {
    console.log(`✅ Servidor Node.js corriendo en: http://localhost:${PORT}`);
});