// ==============================================
// CONFIG — variáveis de configuração do questionário
// ⚠️ MEXA AQUI para alterar comportamento e dados
// ==============================================
const CONFIG = {
    // ------------------------------------------
    // ITENS DA ESCALA — 20 itens (versão brasileira)
    // Tradução: Carvalho et al. (2013)
    // type: 'positive' = Afeto Positivo
    //       'negative' = Afeto Negativo
    // Para adicionar/remover itens, edite esta lista.
    // ------------------------------------------
    items: [
        { word: 'Interessado',  type: 'positive' },
        { word: 'Aflito',       type: 'negative' },
        { word: 'Entusiasmado', type: 'positive' },
        { word: 'Chateado',     type: 'negative' },
        { word: 'Forte',        type: 'positive' },
        { word: 'Culpado',      type: 'negative' },
        { word: 'Apavorado',    type: 'negative' },
        { word: 'Hostil',       type: 'negative' },
        { word: 'Empolgado',    type: 'positive' },
        { word: 'Orgulhoso',    type: 'positive' },
        { word: 'Irritável',    type: 'negative' },
        { word: 'Alerta',       type: 'positive' },
        { word: 'Envergonhado', type: 'negative' },
        { word: 'Inspirado',    type: 'positive' },
        { word: 'Nervoso',      type: 'negative' },
        { word: 'Determinado',  type: 'positive' },
        { word: 'Atento',       type: 'positive' },
        { word: 'Inquieto',     type: 'negative' },
        { word: 'Ativo',        type: 'positive' },
        { word: 'Com medo',     type: 'negative' },
    ],

    // ------------------------------------------
    // IDs DOS ELEMENTOS DE SCORE NO HTML
    // Correspondem aos atributos id dos .score-value
    // em questionario-panas.html. Não altere sem
    // ajustar o HTML simultaneamente.
    // ------------------------------------------
    scoreElementIds: {
        positive: 'positive-score',
        negative: 'negative-score',
    },

    // ------------------------------------------
    // IDENTIFICADOR DA VERSÃO
    // ------------------------------------------
    csvPrefix: 'PANAS',

    // ------------------------------------------
    // EMBARALHAMENTO
    // true  = ordem aleatória a cada aplicação
    // false = ordem fixa conforme items[] acima
    // ------------------------------------------
    shuffleItems: true,

    // ------------------------------------------
    // TECLAS DE ATALHO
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
let shuffledIndexes = [];
let startTime       = new Date();

// ==============================================
// UTILITÁRIOS
// ==============================================

/** Embaralhamento Fisher-Yates — retorna novo array embaralhado */
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/** Retorna o índice original do item exibido na posição displayIndex */
function originalIndex(displayIndex) {
    return shuffledIndexes[displayIndex];
}

/** Calcula e retorna { positiveScore, negativeScore } */
function calculateScoreValues() {
    let positiveScore = 0;
    let negativeScore = 0;
    for (let i = 0; i < responses.length; i++) {
        if (CONFIG.items[i].type === 'positive') {
            positiveScore += responses[i];
        } else {
            negativeScore += responses[i];
        }
    }
    return { positiveScore, negativeScore };
}

// ==============================================
// FLUXO PRINCIPAL
// ==============================================

/** Inicia o questionário */
function startQuestionnaire() {
    document.getElementById('intro').style.display = 'none';
    document.getElementById('questionnaire').style.display = 'block';
    startTime = new Date();

    shuffledIndexes = CONFIG.shuffleItems
        ? shuffleArray(Array.from(CONFIG.items.keys()))
        : Array.from(CONFIG.items.keys());

    responses = new Array(CONFIG.items.length).fill(null);
    currentQuestion = 0;
    updateQuestion();
}

/** Atualiza a UI para a questão atual */
function updateQuestion() {
    const total = CONFIG.items.length;
    const item  = CONFIG.items[originalIndex(currentQuestion)];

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
    const selected       = document.querySelector('input[name="current-answer"]:checked');
    const validationError = document.getElementById('validation-error');
    const total          = CONFIG.items.length;

    if (!selected) {
        validationError.style.display = 'block';
        return;
    }

    // Salvar na posição ORIGINAL (não na posição de apresentação)
    responses[originalIndex(currentQuestion)] = parseInt(selected.value);

    if (currentQuestion < total - 1) {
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
    renderScores();
}

// ==============================================
// EXIBIÇÃO DE SCORES
// ==============================================

/** Injeta as pontuações nos elementos do HTML */
function renderScores() {
    const { positiveScore, negativeScore } = calculateScoreValues();
    document.getElementById(CONFIG.scoreElementIds.positive).textContent = positiveScore;
    document.getElementById(CONFIG.scoreElementIds.negative).textContent = negativeScore;
}

// ==============================================
// EXPORTAÇÃO CSV
// ==============================================

/** Gera e faz download do CSV */
function exportResults() {
    const endTime   = new Date();
    const duration  = Math.round((endTime - startTime) / 1000);
    const sessionId = `${CONFIG.csvPrefix}_${Date.now()}`;
    const dateTime  = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const { positiveScore, negativeScore } = calculateScoreValues();

    // Cabeçalho — Q1…Q20 sem sufixo de palavra (padrão original PANAS)
    let headers = 'ID,Data_Hora,Duracao_Segundos';
    for (let i = 1; i <= CONFIG.items.length; i++) headers += `,Q${i}`;
    headers += ',Afeto_Positivo,Afeto_Negativo';

    // Dados
    let row = `${sessionId},${dateTime},${duration}`;
    for (const r of responses) row += `,${r}`;
    row += `,${positiveScore},${negativeScore}`;

    // Download
    const csv  = headers + '\n' + row;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `PANAS_Resultados_${sessionId}.csv`;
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

    // Resetar placeholders dos scores
    document.getElementById(CONFIG.scoreElementIds.positive).textContent = '—';
    document.getElementById(CONFIG.scoreElementIds.negative).textContent = '—';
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
