// Variables globales
let supabaseClient = null;
let isConnected = false;

// Elementos del DOM
const supabaseUrlInput = document.getElementById('supabaseUrl');
const supabaseKeyInput = document.getElementById('supabaseKey');
const tableNameInput = document.getElementById('tableName');
const testConnectionBtn = document.getElementById('testConnectionBtn');
const loadServicesBtn = document.getElementById('loadServicesBtn');
const connectionStatus = document.getElementById('connectionStatus');
const servicesCount = document.getElementById('servicesCount');
const servicesTableBody = document.getElementById('servicesTableBody');
const noDataMessage = document.getElementById('noDataMessage');

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Intentar cargar credenciales guardadas
    const savedUrl = localStorage.getItem('supabaseUrl');
    const savedKey = localStorage.getItem('supabaseKey');
    const savedTable = localStorage.getItem('supabaseTable');
    
    if (savedUrl) supabaseUrlInput.value = savedUrl;
    if (savedKey) supabaseKeyInput.value = savedKey;
    if (savedTable) tableNameInput.value = savedTable;
    
    // Botón para probar conexión
    testConnectionBtn.addEventListener('click', testSupabaseConnection);
    
    // Botón para cargar servicios
    loadServicesBtn.addEventListener('click', loadServicesFromSupabase);
});

// Probar conexión con Supabase
async function testSupabaseConnection() {
    const url = supabaseUrlInput.value.trim();
    const key = supabaseKeyInput.value.trim();
    const tableName = tableNameInput.value.trim();
    
    // Validar campos
    if (!url || !key || !tableName) {
        showAlert('Por favor completa todos los campos de configuración', 'error');
        return;
    }
    
    // Mostrar estado de conexión
    updateConnectionStatus('Conectando...', 'connecting');
    
    try {
        // Crear cliente Supabase
        supabaseClient = supabase.createClient(url, key);
        
        // Probar conexión con una consulta simple
        const { data, error } = await supabaseClient
            .from(tableName)
            .select('count', { count: 'exact', head: true });
        
        if (error) {
            throw new Error(`Error de conexión: ${error.message}`);
        }
        
        // Guardar credenciales en localStorage
        localStorage.setItem('supabaseUrl', url);
        localStorage.setItem('supabaseKey', key);
        localStorage.setItem('supabaseTable', tableName);
        
        // Actualizar estado
        isConnected = true;
        updateConnectionStatus(`✅ Conectado a Supabase - Tabla: ${tableName}`, 'connected');
        loadServicesBtn.disabled = false;
        
        showAlert('Conexión exitosa con Supabase', 'success');
        
    } catch (error) {
        console.error('Error conectando a Supabase:', error);
        supabaseClient = null;
        isConnected = false;
        updateConnectionStatus(`❌ Error de conexión: ${error.message}`, 'error');
        loadServicesBtn.disabled = true;
        
        showAlert(`Error de conexión: ${error.message}`, 'error');
    }
}

// Cargar servicios desde Supabase
async function loadServicesFromSupabase() {
    if (!supabaseClient || !isConnected) {
        showAlert('Primero debes conectar con Supabase', 'error');
        return;
    }
    
    const tableName = tableNameInput.value.trim();
    
    // Mostrar cargando
    servicesTableBody.innerHTML = `
        <tr>
            <td colspan="5" style="text-align: center; padding: 40px;">
                <i class="fas fa-spinner fa-spin"></i> Cargando servicios...
            </td>
        </tr>
    `;
    noDataMessage.style.display = 'none';
    
    try {
        // Obtener datos de la tabla
        const { data, error } = await supabaseClient
            .from(tableName)
            .select('*')
            .order('id', { ascending: true });
        
        if (error) {
            throw new Error(`Error al cargar datos: ${error.message}`);
        }
        
        // Mostrar datos en la tabla
        displayServices(data);
        
        // Actualizar contador
        servicesCount.textContent = data ? data.length : 0;
        
        showAlert(`Se cargaron ${data.length} servicios correctamente`, 'success');
        
    } catch (error) {
        console.error('Error cargando servicios:', error);
        servicesTableBody.innerHTML = '';
        noDataMessage.style.display = 'flex';
        servicesCount.textContent = '0';
        
        showAlert(`Error al cargar servicios: ${error.message}`, 'error');
    }
}

// Mostrar servicios en la tabla
function displayServices(services) {
    if (!services || services.length === 0) {
        servicesTableBody.innerHTML = '';
        noDataMessage.style.display = 'flex';
        return;
    }
    
    // Ocultar mensaje de no datos
    noDataMessage.style.display = 'none';
    
    // Limpiar tabla
    servicesTableBody.innerHTML = '';
    
    // Agregar filas con datos
    services.forEach(service => {
        const row = document.createElement('tr');
        
        // Formatear precio si existe
        const price = service.precio || service.price || service.cost || 0;
        const formattedPrice = typeof price === 'number' 
            ? `$${price.toFixed(2)}` 
            : `$${parseFloat(price || 0).toFixed(2)}`;
        
        // Crear celdas (ajustar según los nombres de tus columnas)
        row.innerHTML = `
            <td>${service.id || ''}</td>
            <td>${service.nombre || service.name || service.Nombre || ''}</td>
            <td>${service.categoria || service.category || service.categoría || ''}</td>
            <td>${formattedPrice}</td>
            <td title="${service.descripcion || service.description || ''}">
                ${(service.descripcion || service.description || '').substring(0, 50)}${(service.descripcion || service.description || '').length > 50 ? '...' : ''}
            </td>
        `;
        
        servicesTableBody.appendChild(row);
    });
}

// Actualizar estado de conexión
function updateConnectionStatus(message, status) {
    connectionStatus.textContent = message;
    connectionStatus.className = 'status';
    
    switch(status) {
        case 'connected':
            connectionStatus.classList.add('connected');
            connectionStatus.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
            break;
        case 'error':
            connectionStatus.classList.add('offline');
            connectionStatus.innerHTML = `<i class="fas fa-times-circle"></i> ${message}`;
            break;
        case 'connecting':
            connectionStatus.classList.add('offline');
            connectionStatus.innerHTML = `<i class="fas fa-sync fa-spin"></i> ${message}`;
            break;
        default:
            connectionStatus.classList.add('offline');
            connectionStatus.innerHTML = `<i class="fas fa-times-circle"></i> ${message}`;
    }
}

// Mostrar alertas
function showAlert(message, type) {
    // Crear elemento de alerta
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <span>${message}</span>
        <button class="alert-close">&times;</button>
    `;
    
    // Estilos para la alerta
    alertDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 300px;
        max-width: 400px;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideIn 0.3s ease-out;
    `;
    
    if (type === 'success') {
        alertDiv.style.backgroundColor = '#2ecc71';
    } else if (type === 'error') {
        alertDiv.style.backgroundColor = '#e74c3c';
    } else {
        alertDiv.style.backgroundColor = '#3498db';
    }
    
    // Botón para cerrar
    const closeBtn = alertDiv.querySelector('.alert-close');
    closeBtn.style.cssText = `
        background: none;
        border: none;
        color: white;
        font-size: 1.5rem;
        cursor: pointer;
        margin-left: 15px;
        line-height: 1;
    `;
    
    closeBtn.addEventListener('click', () => {
        alertDiv.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 300);
    });
    
    // Agregar al documento
    document.body.appendChild(alertDiv);
    
    // Remover automáticamente después de 5 segundos
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.parentNode.removeChild(alertDiv);
                }
            }, 300);
        }
    }, 5000);
    
    // Agregar animaciones CSS si no existen
    if (!document.querySelector('#alert-animations')) {
        const style = document.createElement('style');
        style.id = 'alert-animations';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
}