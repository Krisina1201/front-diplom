const { createApp } = Vue;

// Конфигурация API
const API_BASE_URL = 'http://localhost:8000';

createApp({
    data() {
        return {
            roomNumber: '',
            schedule: [],
            totalLessons: 0,
            currentDate: '',
            loading: false,
            error: '',
            backendAvailable: true,
            debug: false  // Включите для отладки
        }
    },
    
    async mounted() {
        await this.checkBackend();
        this.checkUrlForRoom();
    },
    
    methods: {
        checkUrlForRoom() {
            const urlParams = new URLSearchParams(window.location.search);
            const roomFromUrl = urlParams.get('room');
            if (roomFromUrl) {
                this.roomNumber = roomFromUrl;
                this.loadSchedule();
            }
        },
        
        async checkBackend() {
            try {
                const startTime = Date.now();
                await axios.get(`${API_BASE_URL}/health`);
                const endTime = Date.now();
                console.log(`✅ Бэкенд работает (ответ за ${endTime - startTime}мс)`);
                this.backendAvailable = true;
            } catch (error) {
                this.backendAvailable = false;
                this.error = '❌ Бэкенд сервер не запущен. Запустите бэкенд на http://localhost:8000';
                console.error('Бэкенд не доступен');
            }
        },
        
        async loadSchedule() {
            if (!this.backendAvailable) {
                this.error = 'Бэкенд не доступен. Пожалуйста, запустите сервер.';
                return;
            }
            
            if (!this.roomNumber || this.roomNumber.trim() === '') {
                this.error = 'Пожалуйста, введите номер аудитории';
                return;
            }
            
            try {
                this.loading = true;
                this.error = '';
                this.schedule = [];
                this.totalLessons = 0;
                this.currentDate = '';
                
                const encodedRoom = encodeURIComponent(this.roomNumber.trim());
                const requestUrl = `${API_BASE_URL}/schedule/classroom/${encodedRoom}`;
                
                console.log(`🔄 Отправка запроса: ${requestUrl}`);
                console.log(`⏱️ Начало запроса: ${new Date().toLocaleTimeString()}`);
                
                const startTime = Date.now();
                const response = await axios.get(requestUrl, {
                    timeout: 60000, // Увеличиваем таймаут до 60 секунд
                    params: {
                        // Если бэкенд поддерживает force_refresh_groups
                        force_refresh_groups: false
                    }
                });
                const endTime = Date.now();
                
                console.log(`✅ Запрос выполнен за ${(endTime - startTime) / 1000} секунд`);
                console.log('📦 Данные ответа:', response.data);
                
                this.schedule = response.data.schedule || [];
                this.totalLessons = response.data.total_lessons || 0;
                this.currentDate = response.data.date || '';
                
                if (this.schedule.length === 0) {
                    this.error = `⚠️ На сегодня (${this.currentDate}) нет занятий в аудитории ${this.roomNumber}`;
                } else {
                    console.log(`✅ Найдено ${this.totalLessons} занятий`);
                }
                
                // Обновляем URL
                const newUrl = `${window.location.pathname}?room=${encodeURIComponent(this.roomNumber)}`;
                window.history.pushState({}, '', newUrl);
                
            } catch (error) {
                console.error('❌ Ошибка загрузки расписания:', error);
                
                if (error.code === 'ECONNABORTED') {
                    this.error = '⏰ Запрос слишком долгий. Возможно, бэкенд обрабатывает большой объем данных. Попробуйте обновить страницу позже.';
                } else if (error.response) {
                    // Сервер ответил с ошибкой
                    console.error('Статус ошибки:', error.response.status);
                    console.error('Данные ошибки:', error.response.data);
                    
                    if (error.response.status === 404) {
                        const detail = error.response.data.detail;
                        if (typeof detail === 'object' && detail.message) {
                            this.error = detail.message;
                            if (detail.possible_reasons) {
                                this.error += '\n\n💡 Возможные причины:\n• ' + detail.possible_reasons.join('\n• ');
                            }
                        } else {
                            this.error = `❌ Аудитория "${this.roomNumber}" не найдена или нет занятий на сегодня`;
                        }
                    } else if (error.response.status === 500) {
                        this.error = `❌ Ошибка на сервере: ${error.response.data.detail || 'Внутренняя ошибка сервера'}`;
                    } else {
                        this.error = `❌ Ошибка ${error.response.status}: ${error.response.data.detail || 'Неизвестная ошибка'}`;
                    }
                } else if (error.code === 'ERR_NETWORK') {
                    this.error = `❌ Не удалось подключиться к серверу ${API_BASE_URL}. Убедитесь, что бэкенд запущен.`;
                } else {
                    this.error = `❌ Ошибка: ${error.message}`;
                }
            } finally {
                this.loading = false;
            }
        }
    }
}).mount('#app');