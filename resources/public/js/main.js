/**
 * Главный файл инициализации приложения.
 * Инициализирует все компоненты после загрузки DOM
 */

function getConfig() {
    // Чтение из meta-тега
    const meta = document.querySelector('meta[name="app-config"]');
    return {
        contextPath: meta?.getAttribute('data-context-path') || '',
        minX: parseFloat(meta?.getAttribute('data-min-x')) || -3,
        maxX: parseFloat(meta?.getAttribute('data-max-x')) || 5,
        minY: parseFloat(meta?.getAttribute('data-min-y')) || -3,
        maxY: parseFloat(meta?.getAttribute('data-max-y')) || 5
    };
}


document.addEventListener('DOMContentLoaded', function () {
    console.log('=== DOMContentLoaded fired ===');

    // Небольшая задержка для полной загрузки DOM
    setTimeout(() => {
        console.log('=== Starting application initialization ===');

        try {
            // Очищаем любые старые уведомления при загрузке
            clearAllNotifications();

            // Показываем приветственное сообщение
            showToast('Приложение загружено', 'success', 2000);

            // Восстанавливаем состояние страницы ДО инициализации компонентов
            restorePageState();

            // Инициализация всех компонентов
            initializeApplication();

            // Проверка действия очистки от сервера
            if (window.location.search.includes('cleared=true')) {
                onClearSuccess();
            }

            console.log('=== Application initialized successfully ===');
        } catch (error) {
            console.error('=== ERROR during initialization ===', error);
        }
    }, 100);
});

/**
 * Инициализация всех компонентов приложения
 */
function initializeApplication() {
    console.log('=== initializeApplication called ===');

    try {
        initializeValidation();
        console.log('Validation initialized');

        initializeForm();
        console.log('Form initialized');

        initializeRCheckboxes();
        console.log('R checkboxes initialized');

        // Вызываем initializePlot сразу, без дополнительных проверок
        console.log('About to call initializePlot...');
        initializePlot();
        console.log('Plot initialization function called');

        initializeClearButton();
        console.log('Clear button initialized');

        initializeQuickActions();
        console.log('Quick actions initialized');

        initializeStatusChecker();
        console.log('Status checker initialized');

        initializeFormPreviewListeners();
        console.log('Form preview listeners initialized');

        console.log('=== All components initialized successfully ===');
    } catch (error) {
        console.error('=== ERROR in initializeApplication ===', error);
    }
}

/**
 * Инициализация валидации поля Y
 */
function initializeValidation() {
    const yInput = document.getElementById('y');
    if (yInput) {
        let isProgrammaticChange = false;

        yInput.addEventListener('input', () => {
            if (!isProgrammaticChange) {
                yInput.value = yInput.value.replace(/[^\d.,-]/g, '').replace(',', '.');
            }
            validateY();
            updateFormStatusIndicator();
        });

        // Добавляем метод для программной установки значения
        window.setYValue = (value) => {
            console.log('=== SET Y VALUE ===');
            console.log('Setting Y to:', value);
            console.log('isProgrammaticChange before:', isProgrammaticChange);

            isProgrammaticChange = true;
            yInput.value = value;

            console.log('Y input value set to:', yInput.value);

            validateY();
            updateFormStatusIndicator();

            setTimeout(() => {
                isProgrammaticChange = false;
                console.log('isProgrammaticChange reset to false');
            }, 100);
        };
        console.log('Y validation initialized');
    }
}

/**
 * Инициализация обработки формы
 */
function initializeForm() {
    const form = document.getElementById('pointForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            console.log('=== FORM SUBMIT ===');
            console.log('Preventing default submit');
            e.preventDefault(); // Всегда предотвращаем стандартную отправку

            console.log('Validating form...');
            if (!validateForm()) {
                console.log('❌ Form validation failed');
                onFormSubmitError('Исправьте ошибки в форме');
                return;
            }

            console.log('✅ Form validation passed, sending...');

            // Отправляем форму как POST запрос
            const formData = new FormData(form);
            const params = new URLSearchParams();

            for (let [key, value] of formData.entries()) {
                params.append(key, value);
            }

            const formDataObj = Object.fromEntries(formData.entries());
            console.log('Sending form data:', formDataObj);
            console.log('URL params:', params.toString());

            fetch('/control', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: params.toString()
            })
            .then(response => {
                console.log('Fetch response received:', response.status, response.statusText);
                return response;
            })
            .then(response => {
                console.log('Response status:', response.status);
                console.log('Response ok:', response.ok);
                if (response.ok) {
                    return response.text();
                } else {
                    throw new Error('Server error: ' + response.status);
                }
            })
            .then(html => {
                console.log('Received HTML response, length:', html.length);

                console.log('Processing successful response...');

                // Заменяем содержимое страницы
                document.documentElement.innerHTML = html;

                // После замены HTML, восстанавливаем данные
                setTimeout(() => {
                    // Проверяем, загрузились ли данные из HTML
                    if (typeof window.pointResults !== 'undefined' && Array.isArray(window.pointResults)) {
                        console.log('Point results loaded from server HTML:', window.pointResults.length, 'points');
                    } else {
                        console.warn('No point results in HTML, initializing empty array');
                        window.pointResults = [];
                    }

                    // Всегда сохраняем в sessionStorage для надежности
                    sessionStorage.setItem('pointResults', JSON.stringify(window.pointResults));

                    // Обновляем интерфейс
                    updateResultsTable(window.pointResults);
                    refreshPlot();

                    console.log('Page updated successfully with', window.pointResults.length, 'points');
                }, 100);

                // Переинициализируем скрипты
                initializeApplication();
                showToast('Форма успешно отправлена', 'success', 2000);
            })
            .catch(error => {
                console.error('❌ Form submission error:', error);
                showToast('Ошибка отправки формы: ' + error.message, 'error', 5000);
            });
        });
        console.log('Form handler initialized');
    }
}

/**
 * Инициализация обработчиков чекбоксов R
 */
function initializeRCheckboxes() {
    const rCheckboxes = document.querySelectorAll('input[name="r"]');
    rCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            handleRCheckboxChange();
            updateFormStatusIndicator();
            handlePlotMouseLeave();
        });
    });
    console.log('R checkboxes initialized');
}

/**
 * Инициализация кнопки очистки
 */
function initializeClearButton() {
    const clearButton = document.getElementById('clearButton');
    if (clearButton) {
        clearButton.addEventListener('click', async (e) => {
            // Подтверждение очистки
            if (confirm('Вы уверены, что хотите очистить все результаты?')) {
                showToast('Очистка результатов...', 'info', 2000);

                window.location.href = '/control?action=clear'
            } else {
                showToast('Очистка отменена', 'warning', 1500);
            }
        });
        console.log('Clear button initialized');
    }
}

/**
 * Обработка успешной очистки результатов
 */
function onClearSuccess() {
    // Очищаем клиентские данные
    window.pointResults = [];
    sessionStorage.removeItem('pointResults');
    clearPoints();
    updateResultsTable([]);
    clearValidationErrors();
    refreshPlot();
    updateFormStatusIndicator();
    showToast('Все результаты успешно очищены', 'success', 3000);
    console.log('Results cleared on client-side');
}

/**
 * Инициализация быстрых действий
 */
function initializeQuickActions() {
    document.addEventListener('keydown', (e) => {
        const form = document.getElementById('pointForm');

        // Ctrl + Enter для быстрой отправки формы
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            if (form && isFormReadyForSubmit()) {
                showFormStatus();
                showToast('Быстрая отправка формы (Ctrl+Enter)', 'info', 2000);
                form.requestSubmit();
            } else {
                showToast('Форма не готова для отправки', 'warning', 2000);
            }
        }

        // Escape для очистки уведомлений
        if (e.key === 'Escape') {
            clearAllNotifications();
            showToast('Уведомления очищены', 'info', 1000);
        }

        // F2 для проверки статуса формы
        if (e.key === 'F2') {
            e.preventDefault();
            showFormStatus();
        }
    });

    console.log('Quick actions initialized');
}

/**
 * Инициализация проверки статуса формы
 */
function initializeStatusChecker() {
    createStatusIndicator();
    setInterval(updateFormStatusIndicator, 2000);
    console.log('Form status checker initialized');
}

/**
 * Создание индикатора статуса формы
 */
function createStatusIndicator() {
    if (document.getElementById('formStatusIndicator')) {
        return;
    }

    const statusIndicator = document.createElement('div');
    statusIndicator.id = 'formStatusIndicator';
    statusIndicator.className = 'not-ready';
    document.body.appendChild(statusIndicator);
    updateFormStatusIndicator();

    console.log('Form status indicator created');
}

/**
 * Обновление индикатора статуса формы
 */
function updateFormStatusIndicator() {
    const statusIndicator = document.getElementById('formStatusIndicator');
    if (!statusIndicator) return;

    const isReady = isFormReadyForSubmit();
    const formData = getFormData();

    if (isReady) {
        const rText = formData.rValues.length > 1 ?
            `${formData.rValues.length} радиусов` : `R=${formData.rValues[0]}`;
        statusIndicator.textContent = `✓ Готово: X=[${formData.x.join(', ')}], Y=${formData.y}, ${rText}`;
        statusIndicator.className = 'ready';
    } else {
        statusIndicator.textContent = '✗ Форма не заполнена';
        statusIndicator.className = 'not-ready';
    }
}

/**
 * Восстановление состояния при загрузке страницы
 */
function restorePageState() {
    console.log('Restoring page state...');

    // Загружаем результаты через loadSavedResults
    loadSavedResults();

    window.previewPoint = null;

    refreshPlot();
    updateFormStatusIndicator();

    console.log('Preview point reset on page load');
}

/**
 * Функция для listener-ов preview
 */
function initializeFormPreviewListeners() {
    const xCheckboxes = document.querySelectorAll('input[name="x"]');
    const yInput = document.getElementById('y');
    const rCheckboxes = document.querySelectorAll('input[name="r"]');

    // Listener на X
    xCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updatePreviewPoint);
    });

    // Listener на Y
    if (yInput) {
        yInput.addEventListener('input', updatePreviewPoint);
    }

    // Listener на R
    rCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updatePreviewPoint);
    });

    console.log('Form preview listeners initialized');
}

/**
 * Функция для обновления preview
 */
function updatePreviewPoint() {
    const formData = getFormData();
    console.log('updatePreviewPoint - formData.x:', formData.x, 'length: ', formData.x.length);

    if (formData.x.length > 0 && formData.y && formData.rValues.length > 0) {
        window.previewPoint = {
            x: formData.x,
            y: parseFloat(formData.y),
            r: formData.rValues[0],
            timestamp: Date.now()
        };
        console.log('Preview point updated from form:', window.previewPoint);
        refreshPlot();
    } else {
        console.log('previewPoint cleared - missing data')
        window.previewPoint = null;
        refreshPlot();
    }
}