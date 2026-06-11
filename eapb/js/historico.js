// ==============================================
// CONFIG — variáveis de configuração do histórico
// ⚠️ MEXA AQUI para ajustar cores, comportamento
// e os fatores destacados nos cards de estatísticas
// ==============================================
const CONFIG = {
    // ------------------------------------------
    // CORES DOS FATORES
    // Usadas nos gráficos e nos controles de toggle.
    // Chave = nome do fator exatamente como aparece
    // no CSV (coluna Fator_*), com espaços.
    // ------------------------------------------
    factorColors: {
        'Tristeza':       '#6c757d',
        'Alegria':        '#ffc107',
        'Medo':           '#6f42c1',
        'Cansaço':        '#fd7e14',
        'Ansiedade':      '#dc3545',
        'Raiva':          '#dc3545',
        'Ressentimento':  '#495057',
        'Energia':        '#28a745',
        'Afeto Positivo': '#28a745',
        'Afeto Negativo': '#dc3545',
    },

    // ------------------------------------------
    // FATORES DESTACADOS NOS CARDS DE ESTATÍSTICAS
    // Lista dos fatores que recebem um card de
    // "Média" na seção de estatísticas.
    // Adicione ou remova nomes conforme necessário.
    // ------------------------------------------
    highlightedFactors: ['Afeto Positivo', 'Afeto Negativo', 'Tristeza', 'Alegria'],

    // ------------------------------------------
    // DETECÇÃO DE VERSÃO DO CSV
    // Quantos fatores (colunas Fator_*) indicam
    // cada versão do questionário.
    // ------------------------------------------
    versionDetection: {
        shortMaxFactors: 2,   // ≤ 2 fatores = versão curta
        longMinFactors:  6,   // ≥ 6 fatores = versão longa
    },

    // ------------------------------------------
    // CONFIGURAÇÕES DOS GRÁFICOS (Chart.js)
    // ------------------------------------------
    chartOptions: {
        timeUnit:          'day',
        tooltipFormat:     'dd/MM/yyyy HH:mm',
        displayFormat:     'dd/MM/yy',
        tooltipBackground: 'rgba(0,0,0,0.8)',
        tooltipTextColor:  'white',
        lineTension:       0.1,
    },

    // ------------------------------------------
    // DELAY DO MODAL (ms)
    // Aguarda o modal ficar visível antes de
    // renderizar o gráfico interno.
    // ------------------------------------------
    modalDelay: 100,

    // ------------------------------------------
    // COR PADRÃO para fatores não mapeados
    // ------------------------------------------
    defaultFactorColor: '#000000',
};

// ==============================================
// ESTADO INTERNO (não edite)
// ==============================================
let allData          = [];
let filteredData     = [];
let timelineChart    = null;
let factorsChart     = null;
let modalChart       = null;
let currentFilter    = 'all';
let currentModalType = null;

// ==============================================
// INICIALIZAÇÃO DE EVENT LISTENERS
// ==============================================
document.getElementById('file-input').addEventListener('change', handleFileSelect);

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        currentFilter = this.dataset.version;
        applyFilter();
    });
});

// Fecha modal ao clicar fora dele
window.addEventListener('click', function (event) {
    const modal = document.getElementById('chart-modal');
    if (event.target === modal) closeModal();
});

// ==============================================
// UPLOAD E PROCESSAMENTO DE ARQUIVOS
// ==============================================

function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    if (files.length > 0) processFiles(files);
}

async function processFiles(files) {
    hideError();
    const fileStatus = document.getElementById('file-status');
    fileStatus.style.display = 'block';
    fileStatus.textContent = 'Processando arquivos...';

    try {
        allData = [];

        for (const file of files) {
            if (file.name.endsWith('.csv')) {
                const text = await file.text();
                const parsed = parseCSV(text, file.name);
                allData = allData.concat(parsed);
            }
        }

        if (allData.length > 0) {
            // Ordenar cronologicamente
            allData.sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora));

            let msg = `✅ ${allData.length} sessões carregadas de ${files.length} arquivo(s)`;
            if (allData.some(item => item.randomized)) msg += ' — dados com randomização detectados ✓';
            fileStatus.textContent = msg;

            showData();
        } else {
            fileStatus.textContent = '❌ Nenhum dado válido encontrado nos arquivos';
        }
    } catch (error) {
        console.error('Erro ao processar arquivos:', error);
        fileStatus.textContent = `❌ Erro: ${error.message}`;
        displayError(`Erro ao processar arquivos: ${error.message}`);
    }
}

// ==============================================
// PARSING DE CSV
// ==============================================

/** Faz parse de uma string CSV e retorna array de entradas */
function parseCSV(text, fileName) {
    try {
        const lines = text.split('\n').filter(line => line.trim());
        if (lines.length < 2) return [];

        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const data = [];

        for (let i = 1; i < lines.length; i++) {
            const values = parseCSVLine(lines[i]);
            if (values.length < 3) continue;

            const entry = {
                id:         values[headers.indexOf('ID')] || `${fileName}_${i}`,
                dataHora:   values[headers.indexOf('Data_Hora')] || new Date().toISOString(),
                versao:     detectVersion(headers),
                duracao:    parseInt(values[headers.indexOf('Duracao_Segundos')] || 0),
                randomized: values[headers.indexOf('Randomized')] === 'true',
                fatores:    {},
            };

            // Extrair colunas Fator_*
            headers.forEach((header, index) => {
                if (header.startsWith('Fator_') && values[index]) {
                    const fatorName = header
                        .replace('Fator_', '')
                        .replace(/_/g, ' ')
                        .trim();
                    const score = parseInt(values[index]);
                    if (!isNaN(score) && score > 0) {
                        entry.fatores[fatorName] = score;
                    }
                }
            });

            if (Object.keys(entry.fatores).length > 0) data.push(entry);
        }

        return data;
    } catch (error) {
        console.error('Erro no parsing CSV:', error);
        return [];
    }
}

/** Parser de linha CSV com suporte a campos entre aspas */
function parseCSVLine(line) {
    const values = [];
    let current  = '';
    let inQuotes = false;

    for (const char of line) {
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            values.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }

    values.push(current.trim());
    return values.map(v => v.replace(/^"|"$/g, ''));
}

/** Detecta a versão do questionário pelo número de colunas Fator_* */
function detectVersion(headers) {
    const factorCount = headers.filter(h => h.startsWith('Fator_')).length;
    if (factorCount <= CONFIG.versionDetection.shortMaxFactors) return 'curta';
    if (factorCount >= CONFIG.versionDetection.longMinFactors)  return 'longa';
    return 'unknown';
}

// ==============================================
// CONTROLE DE EXIBIÇÃO
// ==============================================

function showData() {
    ['version-filter', 'stats-grid', 'charts-grid', 'data-table'].forEach(id => {
        const el = document.getElementById(id);
        el.style.display = id === 'stats-grid' ? 'grid' : 'flex';
        if (id === 'charts-grid' || id === 'data-table') el.style.display = 'grid';
        if (id === 'data-table') el.style.display = 'block';
    });
    applyFilter();
}

function applyFilter() {
    filteredData = currentFilter === 'all'
        ? allData
        : allData.filter(item => item.versao === currentFilter);

    updateStats();
    updateCharts();
    updateTable();
}

// ==============================================
// ESTATÍSTICAS
// ==============================================

function updateStats() {
    const statsGrid = document.getElementById('stats-grid');

    if (filteredData.length === 0) {
        statsGrid.innerHTML = '<div class="stat-card"><div class="stat-value">0</div><div class="stat-label">Nenhum dado</div></div>';
        return;
    }

    const totalSessions = filteredData.length;
    const versions      = [...new Set(filteredData.map(d => d.versao))];
    const avgDuration   = filteredData.reduce((s, d) => s + d.duracao, 0) / totalSessions;
    const randomized    = filteredData.filter(d => d.randomized).length;
    const factorAvgs    = computeFactorAverages(filteredData);

    let html = `
        <div class="stat-card">
            <div class="stat-value">${totalSessions}</div>
            <div class="stat-label">Total de Sessões</div>
            <div class="stat-description">Dados carregados</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${versions.length}</div>
            <div class="stat-label">Versões</div>
            <div class="stat-description">${versions.join(', ')}</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${Math.round(avgDuration)}s</div>
            <div class="stat-label">Duração Média</div>
            <div class="stat-description">Tempo de resposta</div>
        </div>
    `;

    if (randomized > 0) {
        html += `
            <div class="stat-card">
                <div class="stat-value">${randomized}</div>
                <div class="stat-label">Randomizadas</div>
                <div class="stat-description">Sessões com randomização</div>
            </div>
        `;
    }

    // Cards dos fatores destacados
    CONFIG.highlightedFactors.forEach(factor => {
        if (factorAvgs[factor] !== undefined) {
            const colorClass = `color-${factor.toLowerCase().replace(/\s+/g, '-')}`;
            html += `
                <div class="stat-card">
                    <div class="stat-value ${colorClass}">${factorAvgs[factor].toFixed(1)}</div>
                    <div class="stat-label">${factor}</div>
                    <div class="stat-description">Média</div>
                </div>
            `;
        }
    });

    statsGrid.innerHTML = html;
}

// ==============================================
// GRÁFICOS
// ==============================================

function updateCharts() {
    updateTimelineChart();
    updateFactorsChart();
}

function updateTimelineChart() {
    const canvas    = document.getElementById('timeline-chart');
    const noDataDiv = document.getElementById('no-data-timeline');

    if (filteredData.length === 0) {
        canvas.style.display  = 'none';
        noDataDiv.style.display = 'block';
        return;
    }

    canvas.style.display    = 'block';
    noDataDiv.style.display = 'none';

    if (timelineChart) { timelineChart.destroy(); timelineChart = null; }

    const datasets = buildTimelineDatasets(filteredData);
    const ctx = canvas.getContext('2d');

    timelineChart = new Chart(ctx, {
        type: 'line',
        data: { datasets },
        options: buildTimelineOptions(),
    });
}

function updateFactorsChart() {
    const canvas    = document.getElementById('factors-chart');
    const noDataDiv = document.getElementById('no-data-factors');

    if (filteredData.length === 0) {
        canvas.style.display    = 'none';
        noDataDiv.style.display = 'block';
        return;
    }

    canvas.style.display    = 'block';
    noDataDiv.style.display = 'none';

    if (factorsChart) { factorsChart.destroy(); factorsChart = null; }

    const factorAvgs = computeFactorAverages(filteredData);
    const ctx = canvas.getContext('2d');

    factorsChart = new Chart(ctx, buildFactorsChartConfig(factorAvgs));
}

// ==============================================
// TABELA
// ==============================================

function updateTable() {
    const tableBody = document.getElementById('data-table-body');

    if (filteredData.length === 0) {
        tableBody.innerHTML =
            '<tr><td colspan="4" style="text-align:center;color:#666;">Nenhum dado para exibir</td></tr>';
        return;
    }

    tableBody.innerHTML = filteredData.map(item => {
        const fatoresText  = Object.entries(item.fatores)
            .map(([f, s]) => `${f}: ${s}`).join(', ');
        const dataFormatada = new Date(item.dataHora).toLocaleString('pt-BR');
        return `
            <tr>
                <td>${dataFormatada}</td>
                <td>${item.versao}</td>
                <td>${item.duracao}s</td>
                <td>${fatoresText}</td>
            </tr>
        `;
    }).join('');
}

// ==============================================
// MODAL DE GRÁFICO EXPANDIDO
// ==============================================

function expandChart(type) {
    currentModalType = type;

    const titles = {
        timeline: 'Evolução dos Fatores ao Longo do Tempo — Expandido',
        factors:  'Distribuição de Fatores — Expandido',
    };
    document.getElementById('modal-title').textContent = titles[type] ?? 'Gráfico Expandido';

    document.getElementById('chart-modal').style.display = 'block';

    setTimeout(() => {
        createModalChart(type);
        createToggleControls(type);
    }, CONFIG.modalDelay);
}

function createModalChart(type) {
    if (modalChart) { modalChart.destroy(); modalChart = null; }
    if (filteredData.length === 0) return;

    const ctx = document.getElementById('modal-chart-canvas').getContext('2d');

    if (type === 'timeline') {
        const datasets = buildTimelineDatasets(filteredData, true);
        modalChart = new Chart(ctx, { type: 'line', data: { datasets }, options: buildTimelineOptions() });
    } else if (type === 'factors') {
        const factorAvgs = computeFactorAverages(filteredData);
        modalChart = new Chart(ctx, buildFactorsChartConfig(factorAvgs));
    }
}

function createToggleControls(type) {
    const toggleControls = document.getElementById('toggle-controls');

    if (type === 'timeline') {
        const factors = collectAllFactors(filteredData);
        const html = '<div class="toggle-group"><h4>Fatores</h4>' +
            Object.keys(factors).map((factor, index) => {
                const color = CONFIG.factorColors[factor] ?? CONFIG.defaultFactorColor;
                return `
                    <div class="toggle-item">
                        <input type="checkbox" class="toggle-checkbox" id="toggle-${index}" checked
                               onchange="toggleDataset(${index})">
                        <label for="toggle-${index}" class="toggle-label">${factor}</label>
                        <div class="toggle-color" style="background-color:${color}"></div>
                    </div>
                `;
            }).join('') + '</div>';
        toggleControls.innerHTML = html;

    } else if (type === 'factors') {
        toggleControls.innerHTML = `
            <div class="toggle-group">
                <h4>Ordenação</h4>
                <div class="toggle-item">
                    <button class="btn" onclick="sortFactors('asc')" style="width:100%;margin-bottom:10px;">📈 Crescente</button>
                </div>
                <div class="toggle-item">
                    <button class="btn" onclick="sortFactors('desc')" style="width:100%;margin-bottom:10px;">📉 Decrescente</button>
                </div>
                <div class="toggle-item">
                    <button class="btn" onclick="sortFactors('alpha')" style="width:100%;">🔤 Alfabética</button>
                </div>
            </div>
        `;
    }
}

function toggleDataset(index) {
    if (!modalChart?.data.datasets[index]) return;
    const meta = modalChart.getDatasetMeta(index);
    meta.hidden = !meta.hidden;
    modalChart.update();
}

function sortFactors(order) {
    if (!modalChart || currentModalType !== 'factors') return;

    const { labels, datasets } = modalChart.data;
    const combined = labels.map((label, i) => ({
        label,
        value: datasets[0].data[i],
        color: datasets[0].backgroundColor[i],
    }));

    const sortFns = {
        asc:   (a, b) => a.value - b.value,
        desc:  (a, b) => b.value - a.value,
        alpha: (a, b) => a.label.localeCompare(b.label),
    };
    combined.sort(sortFns[order]);

    modalChart.data.labels                      = combined.map(i => i.label);
    modalChart.data.datasets[0].data            = combined.map(i => i.value);
    modalChart.data.datasets[0].backgroundColor = combined.map(i => i.color);
    modalChart.data.datasets[0].borderColor     = combined.map(i => i.color);
    modalChart.update();
}

function closeModal() {
    document.getElementById('chart-modal').style.display = 'none';
    if (modalChart) { modalChart.destroy(); modalChart = null; }
    currentModalType = null;
}

// ==============================================
// LIMPAR DADOS
// ==============================================

function clearData() {
    allData      = [];
    filteredData = [];

    [timelineChart, factorsChart].forEach(chart => { if (chart) chart.destroy(); });
    timelineChart = factorsChart = null;

    document.getElementById('file-input').value = '';

    ['version-filter', 'stats-grid', 'charts-grid', 'data-table'].forEach(id => {
        document.getElementById(id).style.display = 'none';
    });

    const fileStatus = document.getElementById('file-status');
    fileStatus.style.display = 'none';
    fileStatus.textContent   = '';

    currentFilter = 'all';
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.version === 'all');
    });

    hideError();
}

// ==============================================
// UTILITÁRIOS
// ==============================================

/** Coleta todos os fatores únicos presentes nos dados */
function collectAllFactors(data) {
    const factors = {};
    data.forEach(item => Object.keys(item.fatores).forEach(f => { factors[f] = true; }));
    return factors;
}

/** Calcula a média de cada fator em todos os registros */
function computeFactorAverages(data) {
    const buckets = {};
    data.forEach(item => {
        Object.entries(item.fatores).forEach(([factor, score]) => {
            if (!buckets[factor]) buckets[factor] = [];
            buckets[factor].push(score);
        });
    });
    const avgs = {};
    Object.entries(buckets).forEach(([factor, scores]) => {
        avgs[factor] = scores.reduce((s, v) => s + v, 0) / scores.length;
    });
    return avgs;
}

/** Monta os datasets para o gráfico de linha temporal */
function buildTimelineDatasets(data, includeHidden = false) {
    const allFactors = {};
    data.forEach(item => {
        Object.entries(item.fatores).forEach(([factor, score]) => {
            if (!allFactors[factor]) allFactors[factor] = [];
            allFactors[factor].push({ x: item.dataHora, y: score });
        });
    });
    return Object.entries(allFactors).map(([factor, points]) => ({
        label:           factor,
        data:            points,
        borderColor:     CONFIG.factorColors[factor] ?? CONFIG.defaultFactorColor,
        backgroundColor: CONFIG.factorColors[factor] ?? CONFIG.defaultFactorColor,
        fill:            false,
        tension:         CONFIG.chartOptions.lineTension,
        hidden:          includeHidden ? false : undefined,
    }));
}

/** Retorna o objeto options compartilhado para gráficos de linha */
function buildTimelineOptions() {
    return {
        responsive:          true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        scales: {
            x: {
                type: 'time',
                time: {
                    unit:           CONFIG.chartOptions.timeUnit,
                    tooltipFormat:  CONFIG.chartOptions.tooltipFormat,
                    displayFormats: { day: CONFIG.chartOptions.displayFormat },
                },
                title: { display: true, text: 'Data' },
            },
            y: { beginAtZero: true, title: { display: true, text: 'Pontuação' } },
        },
        plugins: {
            legend:  { position: 'top', labels: { usePointStyle: true, padding: 20 } },
            tooltip: {
                backgroundColor: CONFIG.chartOptions.tooltipBackground,
                titleColor:      CONFIG.chartOptions.tooltipTextColor,
                bodyColor:       CONFIG.chartOptions.tooltipTextColor,
            },
        },
    };
}

/** Monta a config completa do gráfico de barras por fator */
function buildFactorsChartConfig(factorAvgs) {
    const labels = Object.keys(factorAvgs);
    const data   = Object.values(factorAvgs);
    const colors = labels.map(f => CONFIG.factorColors[f] ?? CONFIG.defaultFactorColor);
    return {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label:           'Média dos Fatores',
                data,
                backgroundColor: colors,
                borderColor:     colors,
                borderWidth:     1,
            }],
        },
        options: {
            responsive:          true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, title: { display: true, text: 'Pontuação Média' } },
                x: { title: { display: true, text: 'Fatores' } },
            },
            plugins: {
                legend:  { display: false },
                tooltip: {
                    backgroundColor: CONFIG.chartOptions.tooltipBackground,
                    titleColor:      CONFIG.chartOptions.tooltipTextColor,
                    bodyColor:       CONFIG.chartOptions.tooltipTextColor,
                },
            },
        },
    };
}

/** Exibe a mensagem de erro */
function displayError(message) {
    const el = document.getElementById('error-message');
    el.textContent  = message;
    el.style.display = 'block';
}

/** Oculta a mensagem de erro */
function hideError() {
    document.getElementById('error-message').style.display = 'none';
}
