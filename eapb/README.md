# Módulo EAPB — Escala de Afeto do Português-Brasileiro

Este módulo contém a suíte completa de ferramentas para a EAPB, incluindo aplicação de questionários (versões Curta e Longa), histórico interativo e concatenador de bancos de dados.

---

## 🚀 Navegação e Execução

O ponto de entrada deste módulo é o `index.html` (Hub EAPB). A partir dele, o usuário pode acessar:
- **Versão Curta:** 9 itens, ~3 minutos.
- **Versão Longa:** 21 itens (8 fatores), ~10 minutos.
- **Histórico:** Visualização de CSVs e gráficos.
- **Concatenador:** Mesclagem de múltiplos CSVs.

---

## 🛠️ Guia de Customização por Componente

Todas as ferramentas operam baseadas em um objeto de configuração global (`CONFIG`) nos arquivos JS e variáveis nativas no topo dos arquivos CSS (`:root`).

### 1. Hub EAPB (`index.html`)
- **Visual (CSS):** Em `css/style.css`, altere `--color-bg-start` para ajustar o fundo roxo e `--color-cta-primary-start` para mudar a cor dos botões principais.
- **Comportamento (JS):** Em `js/main.js`, ajuste tempos de animação (`featureCardAnimation`) no objeto `CONFIG`.

### 2. Questionários (Curto e Longo)
- **Onde alterar as perguntas:** Acesse `js/questionario-curto.js` ou `js/questionario-longo.js`. No objeto `CONFIG.items`, você pode adicionar, remover ou editar as palavras-emoção (ex: `{ word: 'feliz', factor: 'afeto-positivo' }`).

- **Comportamento:** Ative ou desative o embaralhamento de perguntas mudando `CONFIG.shuffleItems` para `true` ou `false`.

- **Estilos:** Ambos dividem o mesmo arquivo base (`css/questionario.css`). Para alterar o tamanho exclusivo dos botões da versão longa, há uma tag `<style>` injetada no próprio `questionario-longo.html`.

### 3. Histórico Interativo
- **Cores dos Fatores:** No arquivo `js/historico.js`, o bloco `CONFIG.factorColors` mapeia os nomes das colunas CSV com suas respectivas cores nos gráficos (ex: `'Tristeza': '#6c757d'`). Se adicionar novos fatores ao questionário, adicione a cor aqui.

- **Cards de Destaque:** Altere a array `CONFIG.highlightedFactors` para escolher quais médias devem aparecer nos cards numéricos iniciais.

- **Lógica de Versão:** A detecção automática de se o arquivo é curto ou longo baseia-se na contagem de colunas no CSV (`CONFIG.versionDetection`).

### 4. Concatenador de CSVs
- **Validação:** Em `js/main.js` do concatenador, `CONFIG.csvRules.commonHeaders` define quais colunas DEVEM existir para o sistema aceitar o arquivo (ex: `ID`, `Data_Hora`, `Versao`). Ele é capaz de mesclar arquivos curtos e longos inteligentemente preservando as colunas faltantes em branco.