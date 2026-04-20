// js/admin.js
const { createApp } = Vue;

const API_BASE_URL = 'http://localhost:8000';
const ADMIN_PASSWORD = '123';

createApp({
    data() {
        return {
            isAuthenticated: false,
            password: '',
            loading: false,
            error: '',
            // Данные для инвентаря (изменено под новый роут)
            classroomName: '',
            inventoryItems: [],
            backendAvailable: true
        }
    },
    
    async mounted() {
        console.log('✅ Vue приложение загружено');
        // Проверяем, был ли уже введен пароль в этой сессии
        const authStatus = sessionStorage.getItem('adminAuthenticated');
        if (authStatus === 'true') {
            this.isAuthenticated = true;
            await this.checkBackend();
        }
    },
    
    methods: {
        async checkBackend() {
            try {
                await axios.get(`${API_BASE_URL}/health`);
                this.backendAvailable = true;
                console.log('✅ Бэкенд доступен');
            } catch (error) {
                this.backendAvailable = false;
                this.error = '❌ Бэкенд сервер не запущен. Запустите бэкенд на http://localhost:8000';
                console.error('❌ Бэкенд не доступен');
            }
        },
        
        checkPassword() {
            console.log('checkPassword вызван');
            
            if (!this.password) {
                this.error = 'Введите пароль';
                return;
            }
            
            this.loading = true;
            this.error = '';
            
            // Имитируем проверку пароля (как в рабочей версии)
            setTimeout(() => {
                if (this.password === ADMIN_PASSWORD) {
                    console.log('✅ Пароль верный');
                    this.isAuthenticated = true;
                    sessionStorage.setItem('adminAuthenticated', 'true');
                    this.password = '';
                    this.error = '';
                    this.checkBackend();
                } else {
                    console.log('❌ Пароль неверный');
                    this.error = '❌ Неверный пароль. Доступ запрещен.';
                }
                this.loading = false;
            }, 500);
        },
        
        logout() {
            console.log('Выход из системы');
            this.isAuthenticated = false;
            sessionStorage.removeItem('adminAuthenticated');
            this.password = '';
            this.error = '';
            this.inventoryItems = [];
            this.classroomName = '';
        },
        
        async loadInventory() {
            console.log('loadInventory вызван');
            console.log('Номер аудитории:', this.classroomName);
            
            if (!this.backendAvailable) {
                this.error = '❌ Бэкенд не доступен. Пожалуйста, запустите сервер.';
                return;
            }
            
            if (!this.classroomName || this.classroomName.trim() === '') {
                this.error = '⚠️ Пожалуйста, введите номер аудитории';
                return;
            }
            
            try {
                this.loading = true;
                this.error = '';
                this.inventoryItems = [];
                
                const encodedName = encodeURIComponent(this.classroomName.trim());
                const response = await axios.get(
                    `${API_BASE_URL}/inventory/${encodedName}`
                );
                
                console.log('Ответ от сервера:', response.data);
                this.inventoryItems = response.data;
                
                console.log(`✅ Загружено ${this.inventoryItems.length} предметов инвентаря`);
                
                if (this.inventoryItems.length === 0) {
                    this.error = `⚠️ Для аудитории "${this.classroomName}" нет инвентаря`;
                }
            } catch (error) {
                console.error('❌ Ошибка загрузки инвентаря:', error);
                
                if (error.response && error.response.status === 404) {
                    this.error = `❌ Аудитория "${this.classroomName}" не найдена в базе данных`;
                } else if (error.code === 'ERR_NETWORK') {
                    this.error = `❌ Не удалось подключиться к серверу ${API_BASE_URL}. Убедитесь, что бэкенд запущен.`;
                } else {
                    this.error = `❌ Ошибка: ${error.message}`;
                }
            } finally {
                this.loading = false;
            }
        },
        
        formatDate(dateString) {
            if (!dateString) return 'не указана';
            try {
                const date = new Date(dateString);
                if (isNaN(date.getTime())) return dateString;
                return date.toLocaleDateString('ru-RU', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
            } catch (e) {
                return dateString;
            }
        },
        
        getWarrantyStatus(warrantyUntil) {
            if (!warrantyUntil) return null;
            try {
                const today = new Date();
                const warrantyDate = new Date(warrantyUntil);
                if (isNaN(warrantyDate.getTime())) return null;
                
                if (warrantyDate < today) {
                    return { class: 'warranty-expired', text: '⚠️ Просрочена' };
                }
                return { class: 'warranty-active', text: '✅ Активна' };
            } catch (e) {
                return null;
            }
        }
    }
}).mount('#app');