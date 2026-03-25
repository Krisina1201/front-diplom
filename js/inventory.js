const { createApp } = Vue;

const API_BASE_URL = 'http://localhost:8000';

createApp({
    data() {
        return {
            classroomId: null,
            fullInfo: null,
            loading: false,
            error: '',
            backendAvailable: true
        }
    },
    
    async mounted() {
        await this.checkBackend();
    },
    
    methods: {
        async checkBackend() {
            try {
                await axios.get(`${API_BASE_URL}/health`);
                this.backendAvailable = true;
            } catch (error) {
                this.backendAvailable = false;
                this.error = '❌ Бэкенд сервер не запущен. Запустите бэкенд на http://localhost:8000';
            }
        },
        
        async loadFullInfo() {
            if (!this.backendAvailable) {
                this.error = 'Бэкенд не доступен. Пожалуйста, запустите сервер.';
                return;
            }
            
            if (!this.classroomId) {
                this.error = 'Пожалуйста, введите ID аудитории';
                return;
            }
            
            if (this.classroomId <= 0) {
                this.error = 'ID аудитории должно быть положительным числом';
                return;
            }
            
            try {
                this.loading = true;
                this.error = '';
                this.fullInfo = null;
                
                const response = await axios.get(
                    `${API_BASE_URL}/classroom/${this.classroomId}/full`
                );
                
                this.fullInfo = response.data;
                
                const inventoryCount = this.fullInfo.inventory?.length || 0;
                const peopleCount = this.fullInfo.responsible_people?.length || 0;
                console.log(`✅ Загружено: ${inventoryCount} предметов инвентаря, ${peopleCount} ответственных лиц`);
                
                if (inventoryCount === 0 && peopleCount === 0) {
                    this.error = `⚠️ Для аудитории #${this.classroomId} нет данных`;
                }
            } catch (error) {
                console.error('❌ Ошибка загрузки информации:', error);
                if (error.response && error.response.status === 404) {
                    this.error = `Аудитория #${this.classroomId} не найдена в базе данных`;
                } else if (error.code === 'ERR_NETWORK') {
                    this.error = `❌ Не удалось подключиться к серверу ${API_BASE_URL}. Убедитесь, что бэкенд запущен.`;
                } else {
                    this.error = `Ошибка: ${error.message}`;
                }
            } finally {
                this.loading = false;
            }
        }
    }
}).mount('#app');