// ==============================================
// CONFIG — variáveis de configuração do questionário
// ⚠️ MEXA AQUI para alterar comportamento e dados
// ==============================================
const CONFIG = {
    // ------------------------------------------
    // ITENS DA ESCALA — 21 itens, 8 fatores
    // Cada item tem uma palavra (word) e o fator
    // ao qual pertence (factor).
    // Para adicionar/remover itens, edite esta lista.
    // ------------------------------------------
    items: [
        // Fator: Tristeza (4 itens)
        { word: 'abandonado(a)',   factor: 'tristeza'      },
        { word: 'triste',          factor: 'tristeza'      },
        { word: 'infeliz',         factor: 'tristeza'      },
        { word: 'sozinho(a)',       factor: 'tristeza'      },

        // Fator: Alegria (4 itens)
        { word: 'feliz',           factor: 'alegria'       },
        { word: 'alegre',          factor: 'alegria'       },
        { word: 'aliviado(a)',     factor: 'alegria'       },
        { word: 'relaxado(a)',     factor: 'alegria'       },

        // Fator: Medo (2 itens)
        { word: 'amedrontado(a)',  factor: 'medo'          },
        { word: 'aterrorizado(a)', factor: 'medo'          },

        // Fator: Cansaço (2 itens)
        { word: 'exausto(a)',      factor: 'cansaco'       },
        { word: 'cansado(a)',      factor: 'cansaco'       },

        // Fator: Ansiedade (3 itens)
        { word: 'inquieto(a)',     factor: 'ansiedade'     },
        { word: 'ansioso(a)',      factor: 'ansiedade'     },
        { word: 'desconfiado(a)', factor: 'ansiedade'     },

        // Fator: Raiva (2 itens)
        { word: 'bravo(a)',        factor: 'raiva'         },
        { word: 'raivoso(a)',      factor: 'raiva'         },

        // Fator: Ressentimento (2 itens)
        { word: 'humilhado(a)',    factor: 'ressentimento' },
        { word: 'desrespeitado(a)',factor: 'ressentimento' },

        // Fator: Energia (2 itens)
        { word: 'disposto(a)',     factor: 'energia'       },
        { word: 'determinado(a)', factor: 'energia'       },
    ],

    // ------------------------------------------
    // NOMES LEGÍVEIS DOS FATORES
    // Exibidos nos cards de resultado e no CSV.
    // Chave = valor de factor nos itens acima.
    // ------------------------------------------
    factorNames: {
        'tristeza':      'Tristeza',
        'alegria':       'Alegria',
        'medo':          'Medo',
        'cansaco':       'Cansaço',
        'ansiedade':     'Ansiedade',
        'raiva':         'Raiva',
        'ressentimento': 'Ressentimento',
        'energia':       'Energia',
    },

    // ------------------------------------------
    // IDENTIFICADOR DA VERSÃO
    // Usado no nome do arquivo CSV e no campo "Versao".
    // ------------------------------------------
    version:   'longa',
    csvPrefix: 'EAPB_Longa',

    // ------------------------------------------
    // EMBARALHAMENTO
    // true  = apresenta os itens em ordem aleatória
    //         a cada aplicação (recomendado)
    // false = apresenta na ordem definida em items[]
    // ------------------------------------------
    shuffleItems: true,

    // ------------------------------------------
    // TECLAS DE ATALHO (navegação por teclado)
    // ------------------------------------------
    keyNext:     'ArrowRight',
    keyPrev:     'ArrowLeft',
    keyConfirm:  'Enter',
    keyMinScore: '1',
    keyMaxScore: '5',
};

// ==============================================
// ESTADO INTERNO (não edite)
// ==============================================
let currentQuestion = 0;
let responses       = [];
let startTime       = new Date();
let shuffledIndexes = [];

// ==============================================
// UTILITÁRIOS
// ==============================================

/** Embaralhamento Fisher-Yates in-place */
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

/** Retorna o índice original do item na posição displayIndex */
function originalIndex(displayIndex) {
    return shuffledIndexes[displayIndex];
}

/** Agrega respostas por fator → { fator: { sum, count } } */
function aggregateByFactor() {
    const result = {};
    for (let i = 0; i < responses.length; i++) {
        const factor = CONFIG.items[i].factor;
        if (!result[factor]) result[factor] = { sum: 0, count: 0 };
        result[factor].sum += responses[i];
        result[factor].count++;
    }
    return result;
}

// ==============================================
// FLUXO PRINCIPAL
// ==============================================

/** Inicia o questionário: esconde a intro, exibe as questões */
function startQuestionnaire() {
    document.getElementById('intro').style.display = 'none';
    document.getElementById('questionnaire').style.display = 'block';
    startTime = new Date();

    shuffledIndexes = Array.from(CONFIG.items.keys());
    if (CONFIG.shuffleItems) shuffleArray(shuffledIndexes);

    responses = new Array(CONFIG.items.length).fill(null);
    currentQuestion = 0;
    updateQuestion();
}

/** Atualiza a UI para a questão atual */
function updateQuestion() {
    const item  = CONFIG.items[originalIndex(currentQuestion)];
    const total = CONFIG.items.length;

    document.getElementById('emotion-word').textContent = item.word;
    document.getElementById('progress-text').textContent =
        `Questão ${currentQuestion + 1} de ${total}`;
    document.getElementById('progress-fill').style.width =
        `${((currentQuestion + 1) / total) * 100}%`;

    // Limpar seleção anterior
    document.querySelectorAll('input[name="current-answer"]').forEach(i => {
        i.checked = false;
    });

    // Restaurar resposta salva, se houver
    const saved = responses[originalIndex(currentQuestion)];
    if (saved !== null) {
        const radio = document.querySelector(`input[value="${saved}"]`);
        if (radio) radio.checked = true;
    }

    document.getElementById('prev-btn').disabled = currentQuestion === 0;
    document.getElementById('next-btn').textContent =
        currentQuestion === total - 1 ? 'Finalizar' : 'Próxima';

    document.getElementById('validation-error').style.display = 'none';
}

/** Avança ou finaliza */
function nextQuestion() {
    const selected = document.querySelector('input[name="current-answer"]:checked');
    const validationError = document.getElementById('validation-error');

    if (!selected) {
        validationError.style.display = 'block';
        return;
    }

    responses[originalIndex(currentQuestion)] = parseInt(selected.value);

    if (currentQuestion < CONFIG.items.length - 1) {
        currentQuestion++;
        updateQuestion();
    } else {
        finishQuestionnaire();
    }
}

/** Retorna à questão anterior */
function previousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        updateQuestion();
    }
}

/** Exibe a tela de resultados */
function finishQuestionnaire() {
    document.getElementById('questionnaire').style.display = 'none';
    document.getElementById('results').style.display = 'block';
    calculateScores();
}

// ==============================================
// CÁLCULO DE PONTUAÇÕES
// ==============================================

/** Renderiza os score-cards na tela de resultados */
function calculateScores() {
    const factorScores = aggregateByFactor();
    const scoreDisplay = document.getElementById('score-display');
    scoreDisplay.innerHTML = '';

    for (const [factor, data] of Object.entries(factorScores)) {
        const maxScore = data.count * 5;
        const card = document.createElement('div');
        card.className = 'score-item';
        card.innerHTML = `
            <div class="score-value">${data.sum}</div>
            <div class="score-label">${CONFIG.factorNames[factor] ?? factor}</div>
            <div class="score-range">(${data.count} – ${maxScore})</div>
        `;
        scoreDisplay.appendChild(card);
    }
}

// ==============================================
// EXPORTAÇÃO CSV
// ==============================================

/** Gera e faz download do CSV */
function exportResults() {
    const endTime      = new Date();
    const duration     = Math.round((endTime - startTime) / 1000);
    const sessionId    = `${CONFIG.csvPrefix}_${Date.now()}`;
    const dateTime     = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const factorScores = aggregateByFactor();

    // Cabeçalho
    let headers = 'ID,Data_Hora,Versao,Duracao_Segundos';
    for (let i = 0; i < CONFIG.items.length; i++) {
        headers += `,Q${i + 1}_${CONFIG.items[i].word.replace(/[^a-zA-Z0-9]/g, '_')}`;
    }
    for (const factor of Object.keys(factorScores)) {
        headers += `,Fator_${(CONFIG.factorNames[factor] ?? factor).replace(/\s+/g, '_')}`;
    }

    // Dados
    let row = `${sessionId},${dateTime},${CONFIG.version},${duration}`;
    for (const r of responses) row += `,${r}`;
    for (const data of Object.values(factorScores)) row += `,${data.sum}`;

    // Download
    const csv  = headers + '\n' + row;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${sessionId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ==============================================
// REINÍCIO
// ==============================================

/** Volta ao estado inicial sem recarregar a página */
function restartQuestionnaire() {
    currentQuestion = 0;
    responses       = [];
    shuffledIndexes = [];
    startTime       = new Date();

    document.getElementById('results').style.display    = 'none';
    document.getElementById('intro').style.display      = 'block';
}

// ==============================================
// NAVEGAÇÃO POR TECLADO
// ==============================================
document.addEventListener('keydown', function (e) {
    const visible =
        document.getElementById('questionnaire').style.display === 'block';
    if (!visible) return;

    if (e.key === CONFIG.keyNext || e.key === CONFIG.keyConfirm) {
        nextQuestion();
    } else if (e.key === CONFIG.keyPrev) {
        previousQuestion();
    } else if (e.key >= CONFIG.keyMinScore && e.key <= CONFIG.keyMaxScore) {
        const radio = document.querySelector(`input[value="${e.key}"]`);
        if (radio) radio.checked = true;
    }
});
