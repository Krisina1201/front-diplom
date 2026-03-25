const { createApp } = Vue;

// Конфигурация API
const API_BASE_URL = 'http://localhost:8000';

createApp({
    data() {
        return {
            groups: {},
            selectedGroup: '',
            schedule: [],
            totalLessons: 0,
            loading: false,
            error: '',
            backendAvailable: true
        }
    },
    
    async mounted() {
        await this.checkBackend();
        if (this.backendAvailable) {
            await this.loadGroups();
        }
    },
    
    methods: {
        async checkBackend() {
            try {
                await axios.get(`${API_BASE_URL}/health`);
                this.backendAvailable = true;
            } catch (error) {
                this.backendAvailable = false;
                this.error = '❌ Бэкенд сервер не запущен. Запустите бэкенд на http://localhost:8000';
                console.error('Бэкенд не доступен');
            }
        },
        
        async loadGroups() {
            if (!this.backendAvailable) return;
            
            try {
                this.loading = true;
                this.error = '';
                const response = await axios.get(`${API_BASE_URL}/groups`);
                this.groups = response.data.groups;
                console.log('✅ Группы загружены:', Object.keys(this.groups).length);
            } catch (error) {
                console.error('❌ Ошибка загрузки групп:', error);
                this.error = `Ошибка: ${error.message}. Проверьте что бэкенд запущен на ${API_BASE_URL}`;
            } finally {
                this.loading = false;
            }
        },
        
        async loadSchedule() {
            if (!this.selectedGroup) {
                this.error = 'Пожалуйста, выберите группу';
                return;
            }
            
            try {
                this.loading = true;
                this.error = '';
                this.schedule = [];
                
                const response = await axios.get(
                    `${API_BASE_URL}/schedule/group/${encodeURIComponent(this.selectedGroup)}`
                );
                
                this.schedule = response.data.schedule;
                this.totalLessons = response.data.total_lessons;
                console.log(`✅ Загружено ${this.totalLessons} занятий для группы ${this.selectedGroup}`);
            } catch (error) {
                console.error('❌ Ошибка загрузки расписания:', error);
                if (error.response && error.response.status === 404) {
                    this.error = `Группа "${this.selectedGroup}" не найдена`;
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