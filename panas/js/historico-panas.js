// ==============================================
// CONFIG — Variáveis de configuração do histórico PANAS
// ⚠️ MEXA AQUI para ajustar cores, seletores, comportamentos e dados
// ==============================================
const CONFIG = {

    // ------------------------------------------
    // Seletores DOM críticos
    // Atualize aqui se os IDs do HTML forem alterados
    // ------------------------------------------
    selectors: {
        fileInput:     'file-input',
        fileStatus:    'file-status',
        statsGrid:     'stats-grid',
        avgPositive:   'avg-positive',
        avgNegative:   'avg-negative',
        totalResponses:'total-responses',
        dateRange:     'date-range',
        timelineChart: 'timeline-chart',
        noDataMessage: 'no-data-message',
        dataTable:     'data-table',
        dataTableBody: 'data-table-body'
    },

    // ------------------------------------------
    // Cores das linhas do gráfico e eixos
    // ------------------------------------------
    colors: {
        positiveLine: '#28a745',
        positiveBg:   'rgba(40, 167, 69, 0.1)',
        negativeLine: '#dc3545',
        negativeBg:   'rgba(220, 53, 69, 0.1)',
        gridLines:    'rgba(0, 0, 0, 0.1)',
        axisText:     '#666'
    },

    // ------------------------------------------
    // Configurações visuais do Chart.js
    // ------------------------------------------
    chartOptions: {
        tension:          0.4,
        pointRadius:      6,
        pointHoverRadius: 8,
        pointBorderWidth: 2
    },

    // ------------------------------------------
    // ⚠️ ALERTA DE UI: showDetails() usa alert() nativo para exibir
    // o JSON cru do registro. Pode ser substituído futuramente por um
    // Modal customizado mantendo a mesma estrutura de dados passada.
    // ------------------------------------------

    // ------------------------------------------
    // Dados de exemplo (Mock Data)
    // Usados pela função "Carregar Dados de Exemplo"
    // ------------------------------------------
    sampleData: [
        {
            id: 'sample_1', dataHora: '2024-01-15 09:30:00',
            afetoPositivo: 35, afetoNegativo: 18, duracao: 300,
            rawData: { ID: 'sample_1', Data_Hora: '2024-01-15 09:30:00', Afeto_Positivo: '35', Afeto_Negativo: '18', Duracao_Segundos: '300' }
        },
        {
            id: 'sample_2', dataHora: '2024-01-20 14:15:00',
            afetoPositivo: 28, afetoNegativo: 25, duracao: 280,
            rawData: { ID: 'sample_2', Data_Hora: '2024-01-20 14:15:00', Afeto_Positivo: '28', Afeto_Negativo: '25', Duracao_Segundos: '280' }
        },
        {
            id: 'sample_3', dataHora: '2024-01-25 11:45:00',
            afetoPositivo: 42, afetoNegativo: 15, duracao: 320,
            rawData: { ID: 'sample_3', Data_Hora: '2024-01-25 11:45:00', Afeto_Positivo: '42', Afeto_Negativo: '15', Duracao_Segundos: '320' }
        },
        {
            id: 'sample_4', dataHora: '2024-02-01 16:20:00',
            afetoPositivo: 31, afetoNegativo: 22, duracao: 295,
            rawData: { ID: 'sample_4', Data_Hora: '2024-02-01 16:20:00', Afeto_Positivo: '31', Afeto_Negativo: '22', Duracao_Segundos: '295' }
        },
        {
            id: 'sample_5', dataHora: '2024-02-05 10:10:00',
            afetoPositivo: 38, afetoNegativo: 20, duracao: 310,
            rawData: { ID: 'sample_5', Data_Hora: '2024-02-05 10:10:00', Afeto_Positivo: '38', Afeto_Negativo: '20', Duracao_Segundos: '310' }
        }
    ]
};

// ==============================================
// HELPERS DE ACESSO AO DOM
// Centraliza getElementById via CONFIG.selectors
// ==============================================
const $ = id => document.getElementById(id);
const sel = key => $(CONFIG.selectors[key]);

// ==============================================
// ESTADO INTERNO
// ==============================================
let allData = [];
let timelineChart = null;

// ==============================================
// INICIALIZAÇÃO DE EVENT LISTENERS
// ==============================================
sel('fileInput').addEventListener('change', handleFileSelect);

// ==============================================
// PROCESSAMENTO DE ARQUIVOS (FileReader)
// ==============================================
function handleFileSelect(event) {
    const files = event.target.files;
    if (files.length === 0) return;

    sel('fileStatus').textContent = `Processando ${files.length} arquivo(s)...`;

    Promise.all(Array.from(files).map(file => processFile(file)))
        .then(results => {
            allData = results.flat().filter(row => row);
            allData.sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora));

            sel('fileStatus').textContent = `✅ ${allData.length} registro(s) carregado(s) com sucesso`;
            updateVisualization();
        })
        .catch(error => {
            console.error('Erro ao processar arquivos:', error);
            sel('fileStatus').textContent = `❌ Erro ao processar arquivos: ${error.message}`;
        });
}

function processFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                resolve(parseCSV(e.target.result));
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
        reader.readAsText(file);
    });
}

// ==============================================
// PARSING DE CSV
// ==============================================
function parseCSV(csv) {
    const lines = csv.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length >= headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index] ? values[index].trim() : '';
            });

            if (row.Data_Hora && row.Afeto_Positivo && row.Afeto_Negativo) {
                data.push({
                    id: row.ID || `row_${i}`,
                    dataHora: row.Data_Hora,
                    afetoPositivo: parseInt(row.Afeto_Positivo) || 0,
                    afetoNegativo: parseInt(row.Afeto_Negativo) || 0,
                    duracao: parseInt(row.Duracao_Segundos) || 0,
                    rawData: row
                });
            }
        }
    }
    return data;
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current);
    return result;
}

// ==============================================
// CONTROLE DE EXIBIÇÃO E ESTATÍSTICAS
// ==============================================
function updateVisualization() {
    if (allData.length === 0) {
        showNoDataMessage();
        return;
    }
    hideNoDataMessage();
    updateStatistics();
    updateChart();
    updateTable();
}

function updateStatistics() {
    const avgPositive = allData.reduce((sum, row) => sum + row.afetoPositivo, 0) / allData.length;
    const avgNegative = allData.reduce((sum, row) => sum + row.afetoNegativo, 0) / allData.length;

    const dates = allData.map(row => new Date(row.dataHora));
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));

    sel('avgPositive').textContent   = avgPositive.toFixed(1);
    sel('avgNegative').textContent   = avgNegative.toFixed(1);
    sel('totalResponses').textContent = allData.length;
    sel('dateRange').textContent = allData.length === 1
        ? minDate.toLocaleDateString('pt-BR')
        : `${minDate.toLocaleDateString('pt-BR')} – ${maxDate.toLocaleDateString('pt-BR')}`;

    sel('statsGrid').style.display = 'grid';
}

// ==============================================
// GRÁFICO
// ==============================================
function updateChart() {
    const ctx = sel('timelineChart').getContext('2d');
    if (timelineChart) { timelineChart.destroy(); }

    const labels       = allData.map(row => {
        const d = new Date(row.dataHora);
        return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    });
    const positiveData = allData.map(row => row.afetoPositivo);
    const negativeData = allData.map(row => row.afetoNegativo);

    const datasetBase = {
        fill: false,
        tension:          CONFIG.chartOptions.tension,
        pointRadius:      CONFIG.chartOptions.pointRadius,
        pointHoverRadius: CONFIG.chartOptions.pointHoverRadius,
        pointBorderColor: '#fff',
        pointBorderWidth: CONFIG.chartOptions.pointBorderWidth
    };

    timelineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    ...datasetBase,
                    label:              'Afeto Positivo',
                    data:               positiveData,
                    borderColor:        CONFIG.colors.positiveLine,
                    backgroundColor:    CONFIG.colors.positiveBg,
                    pointBackgroundColor: CONFIG.colors.positiveLine
                },
                {
                    ...datasetBase,
                    label:              'Afeto Negativo',
                    data:               negativeData,
                    borderColor:        CONFIG.colors.negativeLine,
                    backgroundColor:    CONFIG.colors.negativeBg,
                    pointBackgroundColor: CONFIG.colors.negativeLine
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { usePointStyle: true, padding: 20 }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: '#ddd',
                    borderWidth: 1,
                    cornerRadius: 6,
                    displayColors: true
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Data/Hora', color: CONFIG.colors.axisText, font: { size: 14 } },
                    grid:  { color: CONFIG.colors.gridLines },
                    ticks: { maxRotation: 45, minRotation: 45 }
                },
                y: {
                    beginAtZero: true,
                    max: 50,
                    title: { display: true, text: 'Pontuação', color: CONFIG.colors.axisText, font: { size: 14 } },
                    grid:  { color: CONFIG.colors.gridLines }
                }
            },
            interaction: { mode: 'nearest', axis: 'x', intersect: false }
        }
    });
}

// ==============================================
// TABELA E AÇÕES
// ==============================================
function updateTable() {
    const tableBody = sel('dataTableBody');
    tableBody.innerHTML = '';

    allData.forEach((row, index) => {
        const tr = document.createElement('tr');
        const date     = new Date(row.dataHora);
        const duration = Math.round(row.duracao / 60);

        tr.innerHTML = `
            <td>${date.toLocaleString('pt-BR')}</td>
            <td style="color:${CONFIG.colors.positiveLine};font-weight:bold;">${row.afetoPositivo}</td>
            <td style="color:${CONFIG.colors.negativeLine};font-weight:bold;">${row.afetoNegativo}</td>
            <td>${duration} min</td>
            <td>
                <button class="btn btn-secondary" style="padding:5px 10px;font-size:0.8em;"
                        onclick="showDetails(${index})">
                    Ver Detalhes
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });

    sel('dataTable').style.display = 'block';
}

function showDetails(index) {
    const row     = allData[index];
    const details = Object.entries(row.rawData)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n');

    // Alerta nativo — documentado em CONFIG para futura substituição por Modal
    alert(`Detalhes do registro:\n\n${details}`);
}

// ==============================================
// HELPERS DE ESTADO
// ==============================================
function showNoDataMessage() {
    sel('noDataMessage').style.display = 'block';
    sel('statsGrid').style.display     = 'none';
    sel('dataTable').style.display     = 'none';

    if (timelineChart) {
        timelineChart.destroy();
        timelineChart = null;
    }
}

function hideNoDataMessage() {
    sel('noDataMessage').style.display = 'none';
}

function loadSampleData() {
    allData = CONFIG.sampleData;
    sel('fileStatus').textContent = `✅ ${allData.length} registro(s) de exemplo carregados`;
    updateVisualization();
}

function clearData() {
    allData = [];
    sel('fileStatus').textContent = 'Dados limpos';
    sel('fileInput').value = '';
    showNoDataMessage();
}

// ==============================================
// INICIALIZAÇÃO
// ==============================================
showNoDataMessage();
