// Variable global para almacenar todos los datos cargados
let allData = [];
// Objeto para mantener instancias de Google Charts
let charts = {}; 

// Carga los paquetes de Google Charts
google.charts.load('current', {'packages': ['corechart']});

// ----------------------------------------------------------------
// 1. FUNCIÓN PARA LA CREACIÓN INICIAL DE LOS GRÁFICOS (Solo se ejecuta 1 vez)
// ----------------------------------------------------------------
// Esta función se llama solo DESPUÉS de que Google Charts ha cargado completamente.
function initializeCharts() {
    // 1. Gráfico de Solicitudes por Departamento (Gráfico de Columnas/Barras)
    // No necesitamos dibujar en este momento, solo crear el objeto.
    charts['chart-departamentos'] = new google.visualization.ColumnChart(document.getElementById('chart-departamentos'));

    // 2. Gráfico de Distribución por Tipo de Plaza (Gráfico de Tarta/Dona)
    charts['chart-plazas'] = new google.visualization.PieChart(document.getElementById('chart-plazas'));
    
    // Una vez inicializados los objetos de chart, cargamos los datos
    loadData();
}

// REEMPLAZA ESTA FUNCIÓN en reclutamiento_dashboard.js

// ----------------------------------------------------------------
// 2. FUNCIÓN DE CARGA DE DATOS (AHORA LECTURA DE API REAL)
// ----------------------------------------------------------------
async function loadData() {
    try {
        // ⚠️ CAMBIA la URL a donde está corriendo tu API de Node.js
        const response = await fetch('http://localhost:3000/api/reclutamiento');
        
        if (!response.ok) {
            throw new Error('Error al conectar con el servidor API');
        }

        // Ya no lee el archivo JSON local, lee la respuesta del servidor
        allData = await response.json(); 
        
        // Si no hay datos (la consulta fue vacía)
        if (allData.length === 0) {
            alert("La base de datos no devolvió registros para el dashboard.");
        }
        
        populateFilters();
        applyFilters(); 
        
    } catch (error) {
        console.error('Error al cargar los datos:', error);
        // Mensaje de error visible para el usuario si falla la conexión al API
        document.querySelector('main section').innerHTML = '<h2 style="color: red;">Error: No se pudo conectar al servidor de datos (API). Verifica que server.js esté corriendo.</h2>';
    }
}

// ----------------------------------------------------------------
// 3. FUNCIONES DE ACTUALIZACIÓN DEL DASHBOARD
// ----------------------------------------------------------------
function updateKPIs(data) {
    const totalSolicitudes = data.length;
    
    // Suma de todas las vacantes abiertas en las solicitudes filtradas
    const vacantesAbiertas = data.reduce((sum, item) => sum + item.vacantes_abiertas, 0);
    
    // Cálculo de la tasa de aprobación
    const solicitudesAprobadas = data.filter(item => item.estado_soli === 'Aprobada').length;
    let tasaAprobacion = 0;
    if (totalSolicitudes > 0) {
        tasaAprobacion = ((solicitudesAprobadas / totalSolicitudes) * 100).toFixed(1);
    }
    
    // Simulación de candidatos en proceso
    const candidatosEnProceso = Math.floor(Math.random() * 10) + vacantesAbiertas * 3; 

    document.getElementById('kpi-total-solicitudes').textContent = totalSolicitudes;
    document.getElementById('kpi-vacantes-abiertas').textContent = vacantesAbiertas;
    document.getElementById('kpi-tasa-aprobacion').textContent = `${tasaAprobacion}%`;
    document.getElementById('kpi-candidatos-proceso').textContent = candidatosEnProceso;
}

function updateCharts(data) {
    // Definimos el color primario de tu CSS para usarlo en los gráficos
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--color-primario').trim() || '#000000';
    
    // --- Gráfico de Solicitudes por Departamento (Columnas) ---
    const deptCounts = data.reduce((acc, item) => {
        acc[item.departamento] = (acc[item.departamento] || 0) + 1;
        return acc;
    }, {});
    
    let deptDataArray = [['Departamento', 'Solicitudes']];
    for (const [key, value] of Object.entries(deptCounts)) {
        deptDataArray.push([key, value]);
    }

    const dataDept = google.visualization.arrayToDataTable(deptDataArray);

    const optionsDept = {
        title: 'Total de Solicitudes por Departamento',
        legend: { position: 'none' },
        hAxis: { title: 'Departamento' },
        vAxis: { title: 'Total' },
        animation: { duration: 500, easing: 'out' },
        colors: [primaryColor],
    };

    // Dibuja el gráfico usando el objeto ya inicializado
    charts['chart-departamentos'].draw(dataDept, optionsDept);


    // --- Gráfico de Distribución por Tipo de Plaza (Tarta/Dona) ---
    const plazaCounts = data.reduce((acc, item) => {
        acc[item.tipo_plaza] = (acc[item.tipo_plaza] || 0) + 1;
        return acc;
    }, {});

    let plazaDataArray = [['Tipo de Plaza', 'Cantidad']];
    for (const [key, value] of Object.entries(plazaCounts)) {
        plazaDataArray.push([key, value]);
    }
    
    const dataPlaza = google.visualization.arrayToDataTable(plazaDataArray);
    
    const optionsPlaza = {
        title: 'Distribución de Solicitudes por Renglón Presupuestario',
        is3D: true, // Estilo 3D para hacerlo más atractivo (opcional)
        pieHole: 0.4, // Convierte en gráfico de dona (opcional)
        animation: { duration: 500, easing: 'out' },
        // Puedes definir una paleta de colores aquí si lo deseas
    };

    // Dibuja el gráfico usando el objeto ya inicializado
    charts['chart-plazas'].draw(dataPlaza, optionsPlaza);
}


// ----------------------------------------------------------------
// 4. LÓGICA DE FILTROS Y SETUP
// ----------------------------------------------------------------
function populateFilters() {
    // Obtener valores únicos para cada filtro
    const uniqueUnidades = [...new Set(allData.map(item => item.unidad_ejecutora))].sort();
    const uniqueDepartamentos = [...new Set(allData.map(item => item.departamento))].sort();
    const uniqueEstados = [...new Set(allData.map(item => item.estado_soli))].sort();
    const uniqueRenglones = [...new Set(allData.map(item => item.tipo_plaza))].sort();
    
    // Función genérica para añadir opciones
    const addOptions = (selectId, uniqueValues) => {
        const select = document.getElementById(selectId);
        select.innerHTML = '<option value="all">Todos</option>'; 
        
        uniqueValues.forEach(value => {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = value;
            select.appendChild(option);
        });
    };

    addOptions('filtro-unidad', uniqueUnidades);
    addOptions('filtro-departamento', uniqueDepartamentos);
    addOptions('filtro-estado', uniqueEstados);
    addOptions('filtro-renglon', uniqueRenglones);
}

function applyFilters() {
    const unidad = document.getElementById('filtro-unidad').value;
    const departamento = document.getElementById('filtro-departamento').value;
    const estado = document.getElementById('filtro-estado').value;
    const renglon = document.getElementById('filtro-renglon').value;

    // Aplicar los filtros a los datos
    const filteredData = allData.filter(item => {
        const matchUnidad = (unidad === 'all' || item.unidad_ejecutora === unidad);
        const matchDepartamento = (departamento === 'all' || item.departamento === departamento);
        const matchEstado = (estado === 'all' || item.estado_soli === estado);
        const matchRenglon = (renglon === 'all' || item.tipo_plaza === renglon);
        
        return matchUnidad && matchDepartamento && matchEstado && matchRenglon;
    });

    // Actualizar el dashboard con los datos filtrados
    updateKPIs(filteredData);
    updateCharts(filteredData);
}

// Globalizar applyFilters y enlazar la inicialización
window.applyFilters = applyFilters;
google.charts.setOnLoadCallback(initializeCharts); // ⬅️ Google Charts llama a esta función al estar listo