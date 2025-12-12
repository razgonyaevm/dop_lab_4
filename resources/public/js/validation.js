/**
 * Валидационные функции для данных формы
 */

/**
 * Валидация поля Y
 *
 * @returns {boolean} True если валидно, false если нет
 */
function validateY() {
    const yInput = document.getElementById('y');
    const yValueStr = yInput.value.trim();
    const errorElement = document.getElementById('yError');

    if (!errorElement) {
        console.error('Error element not found - creating one');
        // Создаем элемент для ошибок, если он не найден
        const yInputElement = document.getElementById('y');
        if (yInputElement) {
            const errorDiv = document.createElement('div');
            errorDiv.id = 'yError';
            errorDiv.className = 'error';
            yInputElement.parentNode.insertBefore(errorDiv, yInputElement.nextSibling);
            return validateY(); // Рекурсивный вызов с созданным элементом
        }
        return false;
    }

    console.log('=== VALIDATE Y ===');
    console.log('Input value:', yInput.value);
    console.log('Trimmed value:', yValueStr);
    console.log('Input element:', yInput);

    // Проверка на пустое значение
    if (yInput.value.trim() === '') {
        errorElement.textContent = 'Поле Y не может быть пустым';
        console.log('❌ Y validation failed: empty');
        return false;
    }

    console.log('✅ Not empty, checking format...');

    if (!/^-?\d*[,.]?\d*$/.test(yValueStr) && !/^-?\d*,?\d*$/.test(yValueStr)) {
        errorElement.textContent = 'Y должен содержать только цифры, точку, запятую или минус';
        console.log('❌ Y validation failed: invalid format');
        return false;
    }

    console.log('✅ Format OK, normalizing...');

    const normalizedValue = yValueStr.replace(',', '.');
    const yValue = parseFloat(normalizedValue);

    console.log('Normalized:', normalizedValue, 'Parsed:', yValue);

    // Проверка на число
    if (isNaN(yValue)) {
        errorElement.textContent = 'Y должен быть числом';
        console.log('❌ Y validation failed: not a number');
        return false;
    }

    console.log('✅ Is number, checking range...');

    // Проверка диапазона
    if (yValue < -3 || yValue > 5) {
        errorElement.textContent = 'Y должен быть в диапазоне от -3 до 5';
        console.log('❌ Y validation failed: out of range', yValue, '(should be -3 to 5)');
        return false;
    }

    console.log('✅ Range OK, validation passed!');

    errorElement.textContent = '';
    console.log('Y validation passed');
    return true;
}

/**
 * Валидация всей формы перед отправкой
 *
 * @returns {boolean} True если форма валидна, false если нет
 */
function validateForm() {
    // Очищаем старые уведомления перед новой проверкой
    clearAllNotifications();

    const formData = getFormData();
    console.log('Validating form data:', formData);

    // Проверяем X
    if (!formData.x || formData.x.length === 0) {
        showToast('Выберите хотя бы одну координату X', 'error', 3000);
        console.log('Form validation failed: no X selected');
        return false;
    }

    // Проверяем Y
    const yValid = validateY();
    console.log('Y validation result:', yValid);
    if (!formData.y || !yValid) {
        showToast('Исправьте ошибки в поле Y', 'error', 3000);
        console.log('Form validation failed: Y invalid');
        return false;
    }

    // Проверяем R
    if (!formData.rValues || formData.rValues.length === 0) {
        showToast('Выберите хотя бы один радиус R', 'error', 3000);
        console.log('Form validation failed: no R selected');
        return false;
    }

    const rText = formData.rValues.length > 1 ?
        `${formData.rValues.length} радиусов` : `R=${formData.rValues[0]}`;

    showToast(`Проверка: X=${formData.x.join(', ')}, Y=${formData.y}, ${rText}`, 'info', 2000);
    console.log('Form validation passed');

    return true;
}