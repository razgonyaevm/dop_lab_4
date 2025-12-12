/**
 * Инициализация графика и обработчиков событий
 */
function initializePlot() {
    console.log('Initializing plot...');

    const canvas = document.getElementById('plotCanvas');
    console.log('Canvas element found:', !!canvas);

    if (canvas) {
        console.log('Adding event listeners to canvas...');

        // Canvas уже существует в HTML, просто добавляем обработчики
        canvas.addEventListener('click', handlePlotClick);
        console.log('Click listener added');

        canvas.addEventListener('mousemove', handlePlotMouseMove);
        console.log('Mousemove listener added');

        canvas.addEventListener('mouseleave', handlePlotMouseLeave);
        console.log('Mouseleave listener added');

        // Проверяем, что обработчики добавлены
        console.log('Canvas event listeners:', canvas.onclick, canvas.onmousemove, canvas.onmouseleave);

        // Сразу рисуем базовый график
        console.log('Calling redrawBaseGraph...');
        redrawBaseGraph();
        console.log('Base graph redraw completed');
    } else {
        console.error('Canvas not found during initialization!');
    }

    console.log('Canvas plot initialized successfully');
}

/**
 * Обработка клика по графику
 *
 * @param {MouseEvent} e - Событие клика мышки
 */
function handlePlotClick(e) {
    console.log('=== PLOT CLICK STARTED ===');
    console.log('Click event:', e);
    console.log('Event target:', e.target);

    const config = getConfig();
    console.log('Config loaded:', config);

    const canvas = document.getElementById('plotCanvas');
    console.log('Canvas found:', !!canvas);

    const plotInfo = document.getElementById('plotInfo');
    console.log('Plot info element found:', !!plotInfo);

    const rect = canvas.getBoundingClientRect();
    console.log('Canvas rect:', rect);

    // Преобразование координат мыши в математические координаты
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const plotX = (x / 400 * 12 - 6);
    const plotY = (6 - y / 400 * 12);

    // Округляем X для соответствия checkbox
    const roundedX = Math.round(plotX);
    const preciseY = Math.round(plotY * 100) / 100;

    // Проверяем, выбран ли хотя бы один радиус
    const selectedRValues = getAllSelectedR();
    if (selectedRValues.length === 0) {
        showToast('Сначала выберите хотя бы один радиус R', 'warning', 3000);
        return;
    }

    // Проверяем, что клик был в допустимой области графика
    if (plotX < config.minX || plotX > config.maxX || plotY < config.minY || plotY > config.maxY) {
        showToast(`Координаты должны быть в диапазоне: X[${config.minX}..${config.maxX}], Y[${config.minY}..${config.maxY}]`, 'warning', 3000);
        return;
    }

    // Устанавливаем значение X в чекбоксы (выбираем только одно значение для клика)
    const xCheckbox = document.querySelector(`input[name="x"][value="${roundedX}"]`);
    if (xCheckbox) {
        // Снимаем выбор со всех чекбоксов X и выбираем только текущий
        document.querySelectorAll('input[name="x"]').forEach(cb => cb.checked = false);
        xCheckbox.checked = true;
    } else {
        showToast(`X=${roundedX} не доступен для выбора`, 'warning', 3000);
        return;
    }

    // Устанавливаем значение Y
    const clampedY = Math.max(-3, Math.min(5, preciseY));
    const yString = clampedY.toFixed(2);
    console.log('Setting Y value:', yString, 'clamped:', clampedY, 'original:', preciseY);

    const yInput = document.getElementById('y');
    if (yInput) {
        yInput.value = yString;
        // Небольшая задержка перед валидацией
        setTimeout(() => {
            validateY();
            updateFormStatusIndicator();
        }, 50);
    }

    // Показываем информацию о точке в тосте
    const rText = selectedRValues.length > 1 ?
        `${selectedRValues.length} радиусов` : `R=${selectedRValues[0]}`;
    showToast(`Установлено: X=${roundedX}, Y=${preciseY} (${rText})`, 'success', 2000);

    if (plotInfo) {
        plotInfo.textContent = `Установлено: X=${roundedX}, Y=${preciseY}`;
    }

    // Автоматическая отправка формы при клике по графику
    console.log('=== AUTO-SUBMIT START ===');
    console.log('About to auto-submit form after plot click...');

    const form = document.getElementById('pointForm');
    console.log('Form element found:', !!form);

    if (form) {
        console.log('Form details:', form.id, form.action, form.method);

        // Проверяем, что форма готова к отправке
        const formData = new FormData(form);
        console.log('Form data before auto-submit:');
        for (let [key, value] of formData.entries()) {
            console.log(`  ${key}: ${value}`);
        }

        // Небольшая задержка для установки значений
        setTimeout(() => {
            console.log('=== EXECUTING AUTO-SUBMIT ===');
            try {
                console.log('Calling form.requestSubmit()...');
                form.requestSubmit();
                console.log('form.requestSubmit() called successfully');
                showToast('Отправка формы (по клику)', 'info', 2000);
            } catch (error) {
                console.error('=== AUTO-SUBMIT ERROR ===', error);
                showToast('Ошибка автоматической отправки: ' + error.message, 'error', 5000);

                // Попробуем альтернативный метод отправки
                console.log('Trying alternative submit method...');
                try {
                    form.submit();
                    console.log('form.submit() called as fallback');
                } catch (fallbackError) {
                    console.error('Fallback submit also failed:', fallbackError);
                }
            }
        }, 100); // Увеличили задержку до 100мс
    } else {
        console.error('=== FORM NOT FOUND FOR AUTO-SUBMIT ===');
        console.error('Available forms on page:');
        document.querySelectorAll('form').forEach((f, i) => {
            console.error(`  Form ${i}: id=${f.id}, action=${f.action}`);
        });
    }
}

/**
 * Обработка движения мыши по графику (показ координат)
 *
 * @param {MouseEvent} e - Событие движения мыши
 */
function handlePlotMouseMove(e) {
    const canvas = document.getElementById('plotCanvas');
    const plotInfo = document.getElementById('plotInfo');
    const rect = canvas.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const plotX = (x / 400 * 12 - 6).toFixed(2);
    const plotY = (6 - y / 400 * 12).toFixed(2);

    if (plotInfo) {
        const selectedRValues = getAllSelectedR();
        const rInfo = selectedRValues.length > 0 ?
            ` | Выбрано R: ${selectedRValues.length}` : ' | Выберите R';
        plotInfo.textContent = `Координаты: X=${plotX}, Y=${plotY}${rInfo}`;
    }
}

/**
 * Обработка ухода мыши с графика
 */
function handlePlotMouseLeave() {
    const plotInfo = document.getElementById('plotInfo');
    if (plotInfo) {
        const selectedRValues = getAllSelectedR();
        if (selectedRValues.length === 0) {
            plotInfo.textContent = 'Выберите R для отображения области';
        } else {
            const rText = selectedRValues.length > 1 ?
                `${selectedRValues.length} радиусов` : `R=${selectedRValues[0]}`;
            plotInfo.textContent = `Отображается область для ${rText}. Кликните для выбора точки`;
        }
    }
}

/**
 * Отрисовка области на графике для конкретного радиуса
 *
 * @param {number} r - Радиус
 */
function drawArea(r) {
    const canvas = document.getElementById('plotCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    redrawBaseGraph();

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const scale = 30;

    // Очищаем только область, сохраняя точки
    redrawBaseGraph();

    // Рисуем область
    ctx.fillStyle = 'rgba(0, 123, 255, 0.3)';
    ctx.strokeStyle = '#007bff';
    ctx.lineWidth = 1;

    // 1. Квадрат (четвертая четверть)
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + r * scale, centerY);
    ctx.lineTo(centerX + r * scale, centerY + r * scale);
    ctx.lineTo(centerX, centerY + r * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Треугольник (первая четверть)
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX, centerY - r * scale);
    ctx.lineTo(centerX + r * scale, centerY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Четверть круга (третья четверть)
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, (r / 2) * scale, 0.5 * Math.PI, Math.PI);
    ctx.lineTo(centerX, centerY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    console.log(`Area drawn for R=${r}`);
}

/**
 * Отрисовка базовой системы координат
 */
function redrawBaseGraph() {
    console.log('=== Redrawing base graph ===');
    const canvas = document.getElementById('plotCanvas');
    console.log('Canvas element:', canvas);
    console.log('Canvas exists:', !!canvas);

    if (!canvas) {
        console.error('Canvas not found for redraw!');
        return;
    }

    console.log('Canvas width:', canvas.width, 'height:', canvas.height);
    console.log('Canvas style:', canvas.style.cssText);

    const ctx = canvas.getContext('2d');
    console.log('Canvas context:', ctx);

    if (!ctx) {
        console.error('Could not get canvas context!');
        return;
    }

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const scale = 30;

    // Очищаем canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Рисуем оси
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;

    // Ось X
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(canvas.width, centerY);
    ctx.stroke();

    // Ось Y
    ctx.beginPath();
    ctx.moveTo(centerX, canvas.height);
    ctx.lineTo(centerX, 0);
    ctx.stroke();

    // Стрелки
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(canvas.width - 10, centerY - 5);
    ctx.lineTo(canvas.width, centerY);
    ctx.lineTo(canvas.width - 10, centerY + 5);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(centerX - 5, 10);
    ctx.lineTo(centerX, 0);
    ctx.lineTo(centerX + 5, 10);
    ctx.fill();

    // Подписи осей
    ctx.font = '12px Arial';
    ctx.fillStyle = '#000';
    ctx.fillText('X', canvas.width - 15, centerY - 10);
    ctx.fillText('Y', centerX + 10, 15);

    // Засечки и подписи
    const values = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
    values.forEach(val => {
        const xPos = centerX + val * scale;
        const yPos = centerY - val * scale;

        // Засечки на оси X
        ctx.beginPath();
        ctx.moveTo(xPos, centerY - 5);
        ctx.lineTo(xPos, centerY + 5);
        ctx.stroke();
        ctx.fillText(val.toString(), xPos - 5, centerY + 20);

        // Засечки на оси Y
        ctx.beginPath();
        ctx.moveTo(centerX - 5, yPos);
        ctx.lineTo(centerX + 5, yPos);
        ctx.stroke();
        ctx.fillText(val.toString(), centerX - 20, yPos + 5);
    });

    console.log('=== Base graph drawing completed ===');
}

/**
 * Отрисовка всех точек из истории результатов для конкретного R
 */
function drawPoints() {
    const canvas = document.getElementById('plotCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const scale = 30;

    // Получаем текущий отображаемый радиус
    const currentR = getFirstSelectedR();
    console.log('Drawing points for R:', currentR);
    console.log('Available point results:', window.pointResults);

    // Фильтруем точки по текущему радиусу
    const pointsForCurrentR = window.pointResults ? window.pointResults.filter(result => {
        const diff = Math.abs(result.r - currentR);
        const matches = diff < 0.001;
        console.log(`Point r=${result.r}, currentR=${currentR}, diff=${diff}, matches=${matches}`);
        return matches;
    }) : [];

    console.log('Filtered points for current R:', pointsForCurrentR.length, pointsForCurrentR);

    // Отрисовываем точки для текущего радиуса
    pointsForCurrentR.forEach((result) => {
        const canvasX = centerX + result.x * scale;
        const canvasY = centerY - result.y * scale;

        ctx.beginPath();
        ctx.arc(canvasX, canvasY, 3, 0, 2 * Math.PI);
        ctx.fillStyle = result.hit ? 'green' : 'red';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
    });

    let previewPoint = window.previewPoint;

    // Рисуем точку предпросмотра
    if (previewPoint) {
        // Рисуем точки предпросмотра для всех выбранных координат X
        const xValues = Array.isArray(previewPoint.x) ? previewPoint.x : [previewPoint.x];
        console.log("PREVIEW POINT: " + xValues.join(", "));

        xValues.forEach((xValue, index) => {
            const canvasX = centerX + xValue * scale;
            const canvasY = centerY - previewPoint.y * scale;

            ctx.beginPath();
            ctx.arc(canvasX, canvasY, 4, 0, 2 * Math.PI);
            ctx.fillStyle = 'orange';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();

            // Подпись для точки предпросмотра
            ctx.font = '10px Arial';
            ctx.fillStyle = '#000';
            const labelY = canvasY - 5 - (index * 12);
            ctx.fillText(`(${xValue.toFixed(2)}, ${previewPoint.y.toFixed(2)})`, canvasX + 5, labelY);

            console.log('Drawing preview point:', previewPoint);
        });
    }

    console.log(`Drawn ${pointsForCurrentR.length} points for R=${currentR}`);
}

/**
 * Очистка всех точек с графика
 */
function clearPoints() {
    window.previewPoint = null;
    localStorage.removeItem('previewPoint');
    refreshPlot();
    console.log('All points cleared from plot');
}

/**
 * Обработка изменения чекбоксов R
 */
function handleRCheckboxChange() {
    const selectedRValues = getAllSelectedR();

    if (selectedRValues.length === 0) {
        showToast('Радиус не выбран', 'warning', 2000);
    } else if (selectedRValues.length === 1) {
        showToast(`Установлен радиус R = ${selectedRValues[0]}`, 'info', 2000);
    } else {
        showToast(`Выбрано радиусов: ${selectedRValues.length}`, 'info', 2000);
    }

    refreshPlot();
}

// End of plot.js file