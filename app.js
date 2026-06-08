// Global variables
let freqChart = null;
let headChart = null;
let tailChart = null;
let latestResult = null;
let activeBridges = [];

// DOM elements
const datePicker = document.getElementById('date-picker');
const btnFetchLive = document.getElementById('btn-fetch-live');
const boardDate = document.getElementById('board-date');
const nextDrawDate = document.getElementById('next-draw-date');

// Time display elements
const timeHours = document.getElementById('time-hours');
const timeMins = document.getElementById('time-mins');
const timeSecs = document.getElementById('time-secs');

// Slider elements
const sliderWGan = document.getElementById('slider-w-gan');
const sliderWHot = document.getElementById('slider-w-hot');
const sliderWDay = document.getElementById('slider-w-day');
const sliderWTransition = document.getElementById('slider-w-transition');

const valWGan = document.getElementById('val-w-gan');
const valWHot = document.getElementById('val-w-hot');
const valWDay = document.getElementById('val-w-day');
const valWTransition = document.getElementById('val-w-transition');

const btnResetSliders = document.getElementById('btn-reset-sliders');
const btnPredict = document.getElementById('btn-predict');

// Prediction section
const predictLoading = document.getElementById('predict-loading');
const predictResults = document.getElementById('predict-results');
const predictForDate = document.getElementById('predict-for-date');
const lotoContainer = document.getElementById('loto-predictions-container');
const specialContainer = document.getElementById('special-predictions-container');

// Tabs
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const subtabBtns = document.querySelectorAll('.subtab-btn');
const subtabContents = document.querySelectorAll('.subtab-content');

// Dream search
const dreamInput = document.getElementById('dream-input');
const btnSearchDream = document.getElementById('btn-search-dream');
const dreamResultsGrid = document.getElementById('dream-results-grid');

// Fortune sticks
const btnShakeSticks = document.getElementById('btn-shake-sticks');
const cylinderBody = document.getElementById('cylinder-body');
const droppedStickCard = document.getElementById('dropped-stick-card');
const droppedStickNumber = document.getElementById('dropped-stick-number');
const droppedStickDesc = document.getElementById('dropped-stick-desc');

// Horoscope
const btnCalcHoro = document.getElementById('btn-calc-horo');
const horoDob = document.getElementById('horo-dob');
const horoGender = document.getElementById('horo-gender');
const horoResultBox = document.getElementById('horo-result-box');
const horoZodiac = document.getElementById('horo-zodiac');
const horoNum1 = document.getElementById('horo-num-1');
const horoNum2 = document.getElementById('horo-num-2');
const horoDescText = document.getElementById('horo-desc-text');

// Init call on page load
window.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
});

// App Initialization
async function initApp() {
    // Set default date picker value to today's date
    const today = new Date();
    datePicker.value = formatDateYYYYMMDD(today);
    
    // Load initial drawing data and statistics
    await loadLatestResult();
    await loadStats();
    
    // Automatically trigger initial prediction
    runPrediction();
}

// Setup all user interactions
function setupEventListeners() {
    // Fetch live update
    btnFetchLive.addEventListener('click', async () => {
        btnFetchLive.classList.add('fa-spin');
        await loadLatestResult();
        await loadStats();
        btnFetchLive.classList.remove('fa-spin');
    });

    // Date picker search
    datePicker.addEventListener('change', async () => {
        const selectedDate = datePicker.value;
        if (selectedDate) {
            await loadResultForDate(selectedDate);
        }
    });

    // Sliders dynamic value displays
    const sliders = [
        { el: sliderWGan, val: valWGan },
        { el: sliderWHot, val: valWHot },
        { el: sliderWDay, val: valWDay },
        { el: sliderWTransition, val: valWTransition }
    ];

    sliders.forEach(slider => {
        slider.el.addEventListener('input', () => {
            slider.val.textContent = `${slider.el.value}%`;
            balanceSliders(slider.el, sliders);
        });
    });

    // Reset sliders
    btnResetSliders.addEventListener('click', () => {
        sliders.forEach(slider => {
            slider.el.value = 25;
            slider.val.textContent = '25%';
        });
    });

    // Run prediction
    btnPredict.addEventListener('click', () => {
        runPrediction();
    });

    // Tabs navigation
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const tabId = btn.getAttribute('data-tab');
            document.getElementById(tabId).classList.add('active');
        });
    });

    // Stats subtabs navigation
    subtabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            subtabBtns.forEach(b => b.classList.remove('active'));
            subtabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const subtabId = btn.getAttribute('data-subtab');
            document.getElementById(subtabId).classList.add('active');
        });
    });

    // Dream search
    btnSearchDream.addEventListener('click', searchDream);
    dreamInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchDream();
    });

    // Shaking fortune sticks
    btnShakeSticks.addEventListener('click', shakeFortuneSticks);

    // Calculate Horoscope
    btnCalcHoro.addEventListener('click', calculateHoroscope);
}

// Function to keep the sum of weights equal to 100% when dragging (proportionate adjustment)
function balanceSliders(activeSlider, allSliders) {
    const activeVal = parseInt(activeSlider.value);
    const others = allSliders.filter(s => s.el !== activeSlider);
    const currentOthersSum = others.reduce((sum, s) => sum + parseInt(s.el.value), 0);
    
    const targetOthersSum = 100 - activeVal;
    
    if (currentOthersSum === 0) {
        // Distribute equally
        others.forEach(s => {
            s.el.value = Math.round(targetOthersSum / others.length);
            s.val.textContent = `${s.el.value}%`;
        });
    } else {
        // Distribute proportionally
        let distributedSum = 0;
        others.forEach((s, idx) => {
            if (idx === others.length - 1) {
                s.el.value = targetOthersSum - distributedSum;
            } else {
                const proportion = parseInt(s.el.value) / currentOthersSum;
                s.el.value = Math.round(proportion * targetOthersSum);
                distributedSum += parseInt(s.el.value);
            }
            s.val.textContent = `${s.el.value}%`;
        });
    }
}

// Fetch the latest draw result
async function loadLatestResult() {
    try {
        const response = await fetch('/api/latest');
        const data = await response.json();
        if (data.error) {
            console.error(data.error);
            return;
        }
        latestResult = data.result;
        displayResultBoard(latestResult);
        
        // Setup countdown
        const nextDrawTime = new Date(data.next_draw);
        startCountdown(nextDrawTime);
        
        // Set date picker to show this latest date
        datePicker.value = latestResult.date;
        const d = new Date(latestResult.date);
        boardDate.textContent = formatDateDDMMYYYY(d);
    } catch (e) {
        console.error("Error fetching latest results:", e);
    }
}

// Fetch result for a specific date
async function loadResultForDate(dateStr) {
    try {
        const response = await fetch(`/api/results?date=${dateStr}`);
        if (response.status === 404) {
            alert(`Không tìm thấy kết quả cho ngày ${formatDateDDMMYYYY(new Date(dateStr))}. Hãy thử ngày khác.`);
            return;
        }
        const data = await response.json();
        displayResultBoard(data);
        boardDate.textContent = formatDateDDMMYYYY(new Date(data.date));
    } catch (e) {
        console.error("Error fetching date results:", e);
    }
}

// Populate the result board numbers
function displayResultBoard(result) {
    const prizeKeys = [
        { key: 'special', id: 'prize-special' },
        { key: 'prize1', id: 'prize-1' },
        { key: 'prize2_1', id: 'prize-2', index: 0 },
        { key: 'prize2_2', id: 'prize-2', index: 1 },
        { key: 'prize3_1', id: 'prize-3', index: 0 },
        { key: 'prize3_2', id: 'prize-3', index: 1 },
        { key: 'prize3_3', id: 'prize-3', index: 2 },
        { key: 'prize3_4', id: 'prize-3', index: 3 },
        { key: 'prize3_5', id: 'prize-3', index: 4 },
        { key: 'prize3_6', id: 'prize-3', index: 5 },
        { key: 'prize4_1', id: 'prize-4', index: 0 },
        { key: 'prize4_2', id: 'prize-4', index: 1 },
        { key: 'prize4_3', id: 'prize-4', index: 2 },
        { key: 'prize4_4', id: 'prize-4', index: 3 },
        { key: 'prize5_1', id: 'prize-5', index: 0 },
        { key: 'prize5_2', id: 'prize-5', index: 1 },
        { key: 'prize5_3', id: 'prize-5', index: 2 },
        { key: 'prize5_4', id: 'prize-5', index: 3 },
        { key: 'prize5_5', id: 'prize-5', index: 4 },
        { key: 'prize5_6', id: 'prize-5', index: 5 },
        { key: 'prize6_1', id: 'prize-6', index: 0 },
        { key: 'prize6_2', id: 'prize-6', index: 1 },
        { key: 'prize6_3', id: 'prize-6', index: 2 },
        { key: 'prize7_1', id: 'prize-7', index: 0 },
        { key: 'prize7_2', id: 'prize-7', index: 1 },
        { key: 'prize7_3', id: 'prize-7', index: 2 },
        { key: 'prize7_4', id: 'prize-7', index: 3 }
    ];

    // Flat structure helper
    let flatIndex = 0;

    prizeKeys.forEach(p => {
        const val = result[p.key] || "";
        const digits = val.split("");
        
        let container = document.getElementById(p.id);
        if (p.index !== undefined) {
            // Find the index-th .val-group inside container
            const groups = container.querySelectorAll('.val-group');
            if (groups[p.index]) {
                const boxes = groups[p.index].querySelectorAll('.digit-box');
                boxes.forEach((box, i) => {
                    box.textContent = digits[i] || "-";
                    box.setAttribute('data-pos', flatIndex + i);
                });
                flatIndex += boxes.length;
            }
        } else {
            const boxes = container.querySelectorAll('.digit-box');
            boxes.forEach((box, i) => {
                box.textContent = digits[i] || "-";
                box.setAttribute('data-pos', flatIndex + i);
            });
            flatIndex += boxes.length;
        }
    });
}

// Countdown timer logic
let countdownInterval = null;
function startCountdown(endTime) {
    if (countdownInterval) clearInterval(countdownInterval);
    
    // Display next draw formatted date
    const options = { weekday: 'long', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    nextDrawDate.textContent = endTime.toLocaleDateString('vi-VN', options);

    function updateTimer() {
        const now = new Date();
        const diff = endTime - now;

        if (diff <= 0) {
            clearInterval(countdownInterval);
            timeHours.textContent = "00";
            timeMins.textContent = "00";
            timeSecs.textContent = "00";
            // Refresh result after draw finishes
            setTimeout(loadLatestResult, 60000); // Wait 1 min
            return;
        }

        const hrs = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);

        timeHours.textContent = String(hrs).padStart(2, '0');
        timeMins.textContent = String(mins).padStart(2, '0');
        timeSecs.textContent = String(secs).padStart(2, '0');
    }

    updateTimer();
    countdownInterval = setInterval(updateTimer, 1000);
}

// Load statistics (frequencies and gan list)
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        if (data.error) return;

        // 1. Populate Quick widget stats
        const topGanObj = data.top_gan[0];
        document.getElementById('stat-max-gan-num').textContent = topGanObj.number;
        document.getElementById('stat-max-gan-days').textContent = topGanObj.days;
        
        // Find most frequent loto in 30 days
        const sortedFreq30 = Object.entries(data.freq_30).sort((a,b) => b[1] - a[1]);
        document.getElementById('stat-hot-num').textContent = `${sortedFreq30[0][0]} (${sortedFreq30[0][1]} nháy)`;

        // 2. Populate Loto Gan Tables
        const lotoGanBody = document.getElementById('loto-gan-tbody');
        lotoGanBody.innerHTML = '';
        data.top_gan.forEach(item => {
            const warningBadge = item.days > 15 ? `<span class="badge-warning">Cực Đại</span>` : `<span class="badge-safe">Khung Gan</span>`;
            lotoGanBody.innerHTML += `
                <tr>
                    <td><strong class="text-cyan">${item.number}</strong></td>
                    <td>${item.days} ngày</td>
                    <td>${warningBadge}</td>
                </tr>
            `;
        });

        const specialGanBody = document.getElementById('special-gan-tbody');
        specialGanBody.innerHTML = '';
        data.top_special_gan.forEach(item => {
            const warningBadge = item.days > 250 ? `<span class="badge-warning">Gan Lâu</span>` : `<span class="badge-safe">An Toàn</span>`;
            specialGanBody.innerHTML += `
                <tr>
                    <td><strong class="text-gold">${item.number}</strong></td>
                    <td>${item.days} ngày</td>
                    <td>${warningBadge}</td>
                </tr>
            `;
        });

        // 3. Render Frequencies Chart
        renderFreqChart(data.freq_30, data.freq_100);

        // 4. Render Head/Tail Charts
        renderHeadTailCharts(data.latest_heads, data.latest_tails, data.hist_heads, data.hist_tails);

    } catch (e) {
        console.error("Error loading stats:", e);
    }
}

// Chart.js Frequency Chart render
function renderFreqChart(freq30, freq100) {
    const ctx = document.getElementById('freqChart').getContext('2d');
    
    // Sort keys 00-99
    const labels = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, '0'));
    const data30 = labels.map(l => freq30[l] || 0);
    const data100 = labels.map(l => freq100[l] || 0);

    if (freqChart) freqChart.destroy();

    freqChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '30 kỳ quay gần nhất',
                    data: data30,
                    backgroundColor: 'rgba(0, 210, 255, 0.6)',
                    borderColor: 'rgba(0, 210, 255, 1)',
                    borderWidth: 1
                },
                {
                    label: '100 kỳ quay gần nhất',
                    data: data100,
                    backgroundColor: 'rgba(255, 215, 0, 0.2)',
                    borderColor: 'rgba(255, 215, 0, 0.6)',
                    borderWidth: 1,
                    hidden: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { size: 9 } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8' }
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#f8fafc' }
                }
            }
        }
    });
}

// Chart.js Head/Tail distribution render
function renderHeadTailCharts(latestHeads, latestTails, histHeads, histTails) {
    const labels = Array.from({ length: 10 }, (_, i) => String(i));
    
    const headCtx = document.getElementById('headChart').getContext('2d');
    const tailCtx = document.getElementById('tailChart').getContext('2d');

    if (headChart) headChart.destroy();
    if (tailChart) tailChart.destroy();

    // Heads chart
    headChart = new Chart(headCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Kỳ quay mới nhất',
                    data: labels.map(l => latestHeads[l] || 0),
                    backgroundColor: 'rgba(0, 210, 255, 0.7)',
                    borderColor: 'rgba(0, 210, 255, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Trung bình lịch sử (100 kỳ)',
                    data: labels.map(l => histHeads[l] || 0),
                    type: 'line',
                    borderColor: 'rgba(255, 215, 0, 0.8)',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
                y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
            },
            plugins: { legend: { labels: { color: '#f8fafc' } } }
        }
    });

    // Tails chart
    tailChart = new Chart(tailCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Kỳ quay mới nhất',
                    data: labels.map(l => latestTails[l] || 0),
                    backgroundColor: 'rgba(0, 210, 255, 0.7)',
                    borderColor: 'rgba(0, 210, 255, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Trung bình lịch sử (100 kỳ)',
                    data: labels.map(l => histTails[l] || 0),
                    type: 'line',
                    borderColor: 'rgba(255, 215, 0, 0.8)',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } },
                y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
            },
            plugins: { legend: { labels: { color: '#f8fafc' } } }
        }
    });
}

// AI Prediction Execution
async function runPrediction() {
    predictResults.classList.add('hidden');
    predictLoading.classList.remove('hidden');
    btnPredict.classList.add('loading');
    
    // Status text updates sequentially to look like real AI scanning
    const statusTexts = [
        "Đang lọc dữ liệu lô gan & chu kỳ lặp lại...",
        "Đang tính toán phân bố tần suất theo tuần...",
        "Đang ánh xạ nhịp chuyển tiếp chuỗi Markov...",
        "Đang tối ưu tổ hợp tuyến tính trọng số..."
    ];
    
    let textIdx = 0;
    const statusEl = predictLoading.querySelector('.loading-status');
    statusEl.textContent = statusTexts[0];
    
    const interval = setInterval(() => {
        textIdx = (textIdx + 1) % statusTexts.length;
        statusEl.textContent = statusTexts[textIdx];
    }, 450);

    // Fetch params
    const wGan = (sliderWGan.value / 100).toFixed(2);
    const wHot = (sliderWHot.value / 100).toFixed(2);
    const wDay = (sliderWDay.value / 100).toFixed(2);
    const wTrans = (sliderWTransition.value / 100).toFixed(2);

    try {
        const response = await fetch(`/api/predict?w_gan=${wGan}&w_hot=${wHot}&w_day=${wDay}&w_transition=${wTrans}`);
        const data = await response.json();
        
        clearInterval(interval);
        
        if (data.error) {
            statusEl.textContent = "Lỗi hệ thống dữ liệu. Vui lòng thử lại.";
            btnPredict.classList.remove('loading');
            return;
        }

        // Render predictions
        displayPredictions(data.predictions);
        
        // Populate bridge tab
        activeBridges = data.bridges;
        displayBridges(data.bridges);

        // Update predictions subtitle badge
        predictForDate.textContent = `Dự đoán cho ngày: ${formatDateDDMMYYYY(new Date(data.next_date))} (${data.next_day_name})`;

        // Visual animation transition
        setTimeout(() => {
            predictLoading.classList.add('hidden');
            predictResults.classList.remove('hidden');
            btnPredict.classList.remove('loading');
        }, 300);

    } catch (e) {
        console.error("Error generating prediction:", e);
        clearInterval(interval);
        btnPredict.classList.remove('loading');
    }
}

// Display prediction outputs in HTML
function displayPredictions(predictions) {
    // 1. Render Lotos
    lotoContainer.innerHTML = '';
    predictions.loto.forEach(item => {
        lotoContainer.innerHTML += `
            <div class="predict-number-card">
                <div class="card-num-badge">${item.number}</div>
                <div class="card-details">
                    <h4>Xác suất nổ cao (Lô Bạch Thủ)</h4>
                    <p>${item.explanation}</p>
                </div>
                <div class="card-confidence">
                    <span class="confidence-text">Tin cậy: ${item.confidence}%</span>
                    <div class="confidence-bar-outer">
                        <div class="confidence-bar-inner" style="width: ${item.confidence}%"></div>
                    </div>
                </div>
            </div>
        `;
    });

    // 2. Render Special (Đề)
    specialContainer.innerHTML = '';
    predictions.special.forEach((item, index) => {
        const prizeName = index === 0 ? "Bạch Thủ Đề" : "Độc Đắc Kèm";
        specialContainer.innerHTML += `
            <div class="predict-number-card gold-card">
                <div class="card-num-badge">${item.number}</div>
                <div class="card-details">
                    <h4>${prizeName}</h4>
                    <p>${item.explanation}</p>
                </div>
                <div class="card-confidence">
                    <span class="confidence-text">Tin cậy: ${item.confidence}%</span>
                    <div class="confidence-bar-outer">
                        <div class="confidence-bar-inner" style="width: ${item.confidence}%"></div>
                    </div>
                </div>
            </div>
        `;
    });
}

// Render Bridge Finder list and bind hover effects
function displayBridges(bridges) {
    const tbody = document.getElementById('bridge-tbody');
    tbody.innerHTML = '';

    if (!bridges || bridges.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">Không tìm thấy cầu chạy thích hợp trong khung quay hiện tại.</td></tr>`;
        return;
    }

    bridges.forEach((bridge, idx) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong class="text-cyan">Cầu #${idx + 1}</strong></td>
            <td><span class="badge-safe">${bridge.days_run} ngày</span></td>
            <td><strong class="text-gold">${bridge.prediction}</strong></td>
            <td>Vị trí ${bridge.pos1}</td>
            <td>Vị trí ${bridge.pos2}</td>
        `;
        
        // Highlight bridge positions on board when hover or click
        const triggerHighlight = () => {
            // Remove previous highlights
            document.querySelectorAll('.digit-box').forEach(box => {
                box.classList.remove('highlight-active');
            });
            // Highlight positions
            const box1 = document.querySelector(`.digit-box[data-pos="${bridge.pos1}"]`);
            const box2 = document.querySelector(`.digit-box[data-pos="${bridge.pos2}"]`);
            if (box1) box1.classList.add('highlight-active');
            if (box2) box2.classList.add('highlight-active');
            
            // Add visual active highlight class on the row
            tbody.querySelectorAll('tr').forEach(r => r.classList.remove('active'));
            row.classList.add('active');
        };

        row.addEventListener('mouseenter', triggerHighlight);
        row.addEventListener('click', triggerHighlight);
        tbody.appendChild(row);
    });
    
    // Clear highlight when leaving the table
    tbody.addEventListener('mouseleave', () => {
        document.querySelectorAll('.digit-box').forEach(box => {
            box.classList.remove('highlight-active');
        });
        tbody.querySelectorAll('tr').forEach(r => r.classList.remove('active'));
    });
}

// Search Dream Dictionary
async function searchDream() {
    const q = dreamInput.value.trim();
    if (!q) return;

    dreamResultsGrid.innerHTML = '<div class="no-dream-placeholder"><i class="fa-solid fa-spinner fa-spin"></i><p>Đang giải mã giấc mơ của bạn...</p></div>';

    try {
        const response = await fetch(`/api/dream?q=${encodeURIComponent(q)}`);
        const data = await response.json();

        dreamResultsGrid.innerHTML = '';
        if (data.length === 0) {
            dreamResultsGrid.innerHTML = `
                <div class="no-dream-placeholder">
                    <i class="fa-solid fa-face-question"></i>
                    <p>Không tìm thấy giải mã giấc mơ trùng khớp cho "${q}". Bạn có muốn thử gieo quẻ may mắn?</p>
                </div>
            `;
            return;
        }

        data.forEach(item => {
            const numbersBadges = item.numbers.map(n => `<span class="dream-numbers-badge">${String(n).padStart(2, '0')}</span>`).join(' ');
            dreamResultsGrid.innerHTML += `
                <div class="dream-card">
                    <div class="dream-title-row">
                        <h4>Mơ thấy: ${item.keywords[0]}</h4>
                        <div class="dream-numbers">${numbersBadges}</div>
                    </div>
                    <p>${item.interpretation}</p>
                </div>
            `;
        });
    } catch (e) {
        console.error("Error searching dream:", e);
        dreamResultsGrid.innerHTML = '<div class="no-dream-placeholder"><p>Lỗi kết nối. Vui lòng thử lại.</p></div>';
    }
}

// Shake Fortune Sticks cylinder
function shakeFortuneSticks() {
    // Hide previous stick
    droppedStickCard.classList.add('hidden');
    cylinderBody.classList.remove('shake-animation');
    
    // Trigger shaking animation
    void cylinderBody.offsetWidth; // Reflow to restart keyframe animation
    cylinderBody.classList.add('shake-animation');

    // Simulate stick dropping out after 700ms
    setTimeout(() => {
        const luckyNum = Math.floor(Math.random() * 100);
        const luckyNumStr = String(luckyNum).padStart(2, '0');
        
        // Custom descriptions based on number range
        let desc = "Bình Hòa Lộc";
        if (luckyNum === 79 || luckyNum === 39 || luckyNum === 68 || luckyNum === 86) {
            desc = "Đại Cát Đại Lợi";
        } else if (luckyNum % 9 === 0) {
            desc = "Cát Tường Quẻ";
        } else if (luckyNum % 7 === 0) {
            desc = "Tiền Tài Đương Tấn";
        } else if (luckyNum % 5 === 0) {
            desc = "Hỷ Sự Trùng Phùng";
        } else if (luckyNum % 2 === 0) {
            desc = "Khá Cát Lộc";
        }
        
        droppedStickNumber.textContent = luckyNumStr;
        droppedStickDesc.textContent = desc;
        
        droppedStickCard.classList.remove('hidden');
    }, 700);
}

// Calculate Horoscope matching zodiac and lucky numbers
function calculateHoroscope() {
    const dobValue = horoDob.value;
    if (!dobValue) return;

    const dob = new Date(dobValue);
    const month = dob.getMonth() + 1;
    const day = dob.getDate();
    
    const zodiacs = [
        { name: "Ma Kết (Capricorn)", start: "12-22", end: "01-19", desc: "Thuộc chòm sao Thổ tượng trưng cho sự kiên trì, kỷ luật. Quẻ bản mệnh đắc thái bình âm, số cát khí đầu 0 hoặc đuôi 9." },
        { name: "Bảo Bình (Aquarius)", start: "01-20", end: "02-18", desc: "Thuộc chòm sao Thiên Vương độc lập, sáng tạo. Quẻ dịch bản thiên phong thủy sinh tài lộc đầu 1 hoặc đuôi 4." },
        { name: "Song Ngư (Pisces)", start: "02-19", end: "03-20", desc: "Thuộc chòm sao Hải Vương nhạy bén, sâu lắng. Quẻ bản mệnh lục hợp thủy tinh đại cát đầu 2 hoặc đuôi 8." },
        { name: "Bạch Dương (Aries)", start: "03-21", end: "04-19", desc: "Thuộc chòm sao Hỏa mạnh mẽ, nhiệt huyết. Quẻ chấn thổ tương hòa phát lộc sinh cát đầu 3 hoặc đuôi 7." },
        { name: "Kim Ngưu (Taurus)", start: "04-20", end: "05-20", desc: "Thuộc chòm sao Kim thực tế, kiên định. Quẻ khôn thổ trùng lai bảo hộ bình an đầu 4 hoặc đuôi 2." },
        { name: "Song Tử (Gemini)", start: "05-21", end: "06-21", desc: "Thuộc chòm sao Thủy linh hoạt, thông minh. Quẻ bản mệnh phi phong đại cát đầu 5 hoặc đuôi 5." },
        { name: "Cự Giải (Cancer)", start: "06-22", end: "07-22", desc: "Thuộc chòm sao Mặt Trăng ấm áp, trực giác nhạy. Quẻ tốn mộc âm nhu tụ tài khí thịnh đầu 6 hoặc đuôi 1." },
        { name: "Sư Tử (Leo)", start: "07-23", end: "08-22", desc: "Thuộc chòm sao Mặt Trời kiêu hãnh, quyền thế. Quẻ thái dương chiếu mệnh sinh đại tài đầu 7 hoặc đuôi 9." },
        { name: "Xử Nữ (Virgo)", start: "08-23", end: "09-22", desc: "Thuộc chòm sao Thủy chu toàn, hoàn mỹ. Quẻ bản mệnh trạch thiên tương sinh thu tài lộc đầu 8 hoặc đuôi 3." },
        { name: "Thiên Bình (Libra)", start: "09-23", end: "10-23", desc: "Thuộc chòm sao Kim công bằng, tao nhã. Quẻ càn kim hóa lộc bảo hộ gia đạo an khang đầu 9 hoặc đuôi 6." },
        { name: "Bọ Cạp (Scorpio)", start: "10-24", end: "11-22", desc: "Thuộc chòm sao Diêm Vương huyền bí, mãnh liệt. Quẻ ly hỏa luyện kim cát tường đại vượng đầu 0 hoặc đuôi 8." },
        { name: "Nhân Mã (Sagittarius)", start: "11-23", end: "12-21", desc: "Thuộc chòm sao Mộc tự do, lạc quan. Quẻ lôi phong giao dịch mở rộng tiền đồ đầu 9 hoặc đuôi 5." }
    ];

    let myZodiac = zodiacs[0];
    for (const z of zodiacs) {
        const [sM, sD] = z.start.split('-').map(Number);
        const [eM, eD] = z.end.split('-').map(Number);

        if ((month === sM && day >= sD) || (month === eM && day <= eD)) {
            myZodiac = z;
            break;
        }
    }

    // Deterministic lucky numbers generation based on birthday digits
    const sumDigits = String(dob.getFullYear() + dob.getMonth() + dob.getDate() + (horoGender.value === 'nam' ? 1 : 2))
        .split('')
        .reduce((sum, d) => sum + parseInt(d), 0);
        
    const lucky1 = (sumDigits * 3) % 100;
    const lucky2 = (sumDigits * 7 + 13) % 100;
    
    horoZodiac.textContent = myZodiac.name;
    horoNum1.textContent = String(lucky1).padStart(2, '0');
    horoNum2.textContent = String(lucky2).padStart(2, '0');
    horoDescText.textContent = myZodiac.desc;

    horoResultBox.classList.remove('hidden');
}

// Helpers
function formatDateYYYYMMDD(date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [year, month, day].join('-');
}

function formatDateDDMMYYYY(date) {
    const d = new Date(date);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [day, month, year].join('/');
}
