// ==============================================
// CONFIG — Configurações do Concatenador
// ==============================================
const CONFIG = {
    // ------------------------------------------
    // Mapeamento de elementos do DOM
    // ------------------------------------------
    selectors: {
        fileInput: 'file-input',
        uploadSection: 'upload-section',
        loading: 'loading',
        statusMessage: 'status-message',
        filesList: 'files-list',
        filesContainer: 'files-container',
        actionsSection: 'actions-section',
        concatenateBtn: 'concatenate-btn',
        downloadBtn: 'download-btn',
        statsSection: 'stats-section',
        previewSection: 'preview-section',
        previewHeader: 'preview-header',
        previewBody: 'preview-body',
        statTotalSessions: 'stat-total-sessions',
        statDateRange: 'stat-date-range',
        statVersionCount: 'stat-version-count',
        statAvgDuration: 'stat-avg-duration'
    },

    // ------------------------------------------
    // Configurações do Parse de CSV
    // Colunas obrigatórias para ser considerado 
    // um arquivo EAPB válido para mesclagem
    // ------------------------------------------
    csvRules: {
        commonHeaders: ['ID', 'Data_Hora', 'Versao', 'Duracao_Segundos'],
        previewLimit: 20
    }
};

// ==============================================
// ESTADO INTERNO (Variáveis Globais)
// ==============================================
let uploadedFiles = [];
let concatenatedData = [];
let csvHeaders = [];

// Atalho para selecionar elementos
const $ = id => document.getElementById(CONFIG.selectors[id]);

// ==============================================
// INICIALIZAÇÃO E EVENT LISTERNERS (Drag & Drop)
// ==============================================
const uploadSection = $('uploadSection');
const fileInput = $('fileInput');

uploadSection.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadSection.classList.add('dragover');
});

uploadSection.addEventListener('dragleave', () => {
    uploadSection.classList.remove('dragover');
});

uploadSection.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadSection.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files).filter(file => file.name.endsWith('.csv'));
    handleFiles(files);
});

fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    handleFiles(files);
});

// ==============================================
// GERENCIAMENTO DE ARQUIVOS
// ==============================================
function handleFiles(files) {
    if (files.length === 0) {
        showMessage('Nenhum arquivo CSV foi selecionado.', 'warning');
        return;
    }

    showLoading(true);

    files.forEach(file => {
        if (!uploadedFiles.some(f => f.name === file.name)) {
            uploadedFiles.push(file);
        }
    });

    setTimeout(() => {
        showLoading(false);
        updateFilesList();
        showMessage(`${files.length} arquivo(s) adicionado(s) com sucesso!`, 'success');
    }, 500);
}

function updateFilesList() {
    const filesContainer = $('filesContainer');
    const filesList = $('filesList');
    const actionsSection = $('actionsSection');

    if (uploadedFiles.length === 0) {
        filesList.style.display = 'none';
        actionsSection.style.display = 'none';
        return;
    }

    filesList.style.display = 'block';
    actionsSection.style.display = 'block';
    filesContainer.innerHTML = '';

    uploadedFiles.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-details">
                    Tamanho: ${(file.size / 1024).toFixed(2)} KB | 
                    Modificado: ${new Date(file.lastModified).toLocaleString('pt-BR')}
                </div>
            </div>
            <div class="file-actions">
                <button class="btn btn-danger" onclick="removeFile(${index})">Remover</button>
            </div>
        `;
        filesContainer.appendChild(fileItem);
    });
}

function removeFile(index) {
    uploadedFiles.splice(index, 1);
    updateFilesList();
    if (uploadedFiles.length === 0) {
        showMessage('Todos os arquivos foram removidos.', 'warning');
    }
}

function clearFiles() {
    uploadedFiles = [];
    concatenatedData = [];
    csvHeaders = [];
    updateFilesList();
    $('previewSection').style.display = 'none';
    $('statsSection').style.display = 'none';
    $('downloadBtn').style.display = 'none';
    fileInput.value = ''; // Reseta o input file
    showMessage('Todos os arquivos foram limpos.', 'warning');
}

// ==============================================
// LÓGICA DE CONCATENAÇÃO
// ==============================================
async function concatenateFiles() {
    if (uploadedFiles.length === 0) {
        showMessage('Nenhum arquivo foi selecionado.', 'error');
        return;
    }

    showLoading(true);
    $('concatenateBtn').disabled = true;

    try {
        concatenatedData = [];
        csvHeaders = [];

        for (let i = 0; i < uploadedFiles.length; i++) {
            const file = uploadedFiles[i];
            const text = await file.text();
            const lines = text.split('\n').filter(line => line.trim() !== '');

            if (lines.length === 0) continue;

            const headers = lines[0].split(',').map(h => h.trim());

            if (i === 0) {
                csvHeaders = headers;
            } else {
                // Validação de colunas obrigatórias
                const hasCommon = CONFIG.csvRules.commonHeaders.every(h => headers.includes(h));
                if (!hasCommon) {
                    throw new Error(`Arquivo "${file.name}" não tem os headers obrigatórios do EAPB.`);
                }
                // Mesclar headers diferentes entre versões curta/longa
                headers.forEach(header => {
                    if (!csvHeaders.includes(header)) csvHeaders.push(header);
                });
            }

            // Inserir dados padronizando as colunas (fill missing com '')
            for (let j = 1; j < lines.length; j++) {
                const row = lines[j].split(',').map(cell => cell.trim());
                if (row.length >= 4 && row.some(cell => cell !== '')) {
                    const adjustedRow = csvHeaders.map(header => {
                        const index = headers.indexOf(header);
                        return index >= 0 ? (row[index] || '') : '';
                    });
                    concatenatedData.push(adjustedRow);
                }
            }
        }

        // Ordenar dados por Data_Hora, se existir
        if (csvHeaders.includes('Data_Hora')) {
            const dateIndex = csvHeaders.indexOf('Data_Hora');
            concatenatedData.sort((a, b) => new Date(a[dateIndex]) - new Date(b[dateIndex]));
        }

        showLoading(false);
        $('concatenateBtn').disabled = false;
        $('downloadBtn').style.display = 'inline-block';

        showMessage(`Concatenação concluída! ${concatenatedData.length} sessões processadas.`, 'success');
        updateStats();

    } catch (error) {
        showLoading(false);
        $('concatenateBtn').disabled = false;
        showMessage(`Erro ao concatenar arquivos: ${error.message}`, 'error');
    }
}

// ==============================================
// ESTATÍSTICAS E UI
// ==============================================
function updateStats() {
    if (concatenatedData.length === 0) return;
    $('statsSection').style.display = 'block';

    $('statTotalSessions').textContent = concatenatedData.length;

    // Período
    const dateIndex = csvHeaders.indexOf('Data_Hora');
    if (dateIndex !== -1) {
        const validDates = concatenatedData
            .map(row => new Date(row[dateIndex]))
            .filter(date => !isNaN(date))
            .sort((a, b) => a - b);

        if (validDates.length > 0) {
            const firstDate = validDates[0].toLocaleDateString('pt-BR');
            const lastDate = validDates[validDates.length - 1].toLocaleDateString('pt-BR');
            $('statDateRange').textContent = firstDate === lastDate ? firstDate : `${firstDate} - ${lastDate}`;
        }
    }

    // Versões
    const versionIndex = csvHeaders.indexOf('Versao');
    if (versionIndex !== -1) {
        const versions = [...new Set(concatenatedData.map(row => row[versionIndex]))];
        $('statVersionCount').textContent = `${versions.length} (${versions.join(', ')})`;
    }

    // Duração Média
    const durationIndex = csvHeaders.indexOf('Duracao_Segundos');
    if (durationIndex !== -1) {
        const durations = concatenatedData
            .map(row => parseInt(row[durationIndex]))
            .filter(duration => !isNaN(duration));

        if (durations.length > 0) {
            const avgDuration = durations.reduce((sum, val) => sum + val, 0) / durations.length;
            $('statAvgDuration').textContent = Math.round(avgDuration / 60);
        }
    }
}

function previewData() {
    if (concatenatedData.length === 0) {
        showMessage('Primeiro você precisa concatenar os arquivos.', 'warning');
        return;
    }

    $('previewSection').style.display = 'block';

    $('previewHeader').innerHTML = `<tr>${csvHeaders.map(h => `<th>${h}</th>`).join('')}</tr>`;

    const limit = CONFIG.csvRules.previewLimit;
    const previewData = concatenatedData.slice(0, limit);
    
    let html = previewData.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
    
    if (concatenatedData.length > limit) {
        html += `<tr><td colspan="${csvHeaders.length}" style="text-align: center; font-style: italic; color: #666;">... e mais ${concatenatedData.length - limit} registros</td></tr>`;
    }
    
    $('previewBody').innerHTML = html;
}

// ==============================================
// DOWNLOAD
// ==============================================
function downloadConcatenatedCSV() {
    if (concatenatedData.length === 0) {
        showMessage('Primeiro você precisa concatenar os arquivos.', 'warning');
        return;
    }

    let csvContent = csvHeaders.join(',') + '\n';
    csvContent += concatenatedData.map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EAPB_Concatenado_${new Date().toISOString().split('T')[0]}.csv`;
    
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    showMessage('Arquivo CSV concatenado baixado com sucesso!', 'success');
}

// ==============================================
// HELPERS (Mensagens e Loading)
// ==============================================
function showMessage(message, type) {
    const el = $('statusMessage');
    el.textContent = message;
    el.className = `status-message status-${type}`;
    el.style.display = 'block';

    setTimeout(() => { el.style.display = 'none'; }, 5000);
}

function showLoading(show) {
    $('loading').style.display = show ? 'block' : 'none';
}