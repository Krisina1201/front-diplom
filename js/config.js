// config.js - конфигурация API
const API_BASE_URL = 'http://localhost:8000'; // URL вашего бэкенда

// Проверяем, запущен ли бэкенд
async function checkBackendHealth() {
    try {
        const response = await axios.get(`${API_BASE_URL}/health`);
        if (response.data.status === 'healthy') {
            console.log('✅ Бэкенд работает');
            return true;
        }
    } catch (error) {
        console.error('❌ Бэкенд не доступен:', error.message);
        return false;
    }
}