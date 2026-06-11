# Módulo PANAS — Positive and Negative Affect Schedule

Este módulo contém a suíte de ferramentas para a escala PANAS (Watson, Clark e Tellegen, 1988), traduzida e validada para o português brasileiro por Carvalho et al. (2013). Avalia os fatores isolados de Afeto Positivo e Afeto Negativo.

---

## 🚀 Navegação e Execução

O ponto de entrada deste módulo é o `index.html` (Hub PANAS). A partir dele, o usuário pode acessar:
- **Questionário PANAS:** 20 itens avaliando 2 grandes fatores.
- **Histórico:** Gráfico temporal e cards numéricos dedicados ao PANAS.
- **Concatenador:** Ferramenta estrita de mesclagem de sessões.

---

## 🛠️ Guia de Customização por Componente

### 1. Hub PANAS (`index.html`)
- **Diferenciação Visual:** Para que o hub PANAS não fique idêntico ao EAPB, sugere-se alterar a cor de fundo em `css/style.css` na seção `:root` para tons de azul-petróleo:
```css
  --color-bg-start: #0f4c75;
  --color-bg-end: #1b6ca8;

  Todas as descrições e links dos botões podem ser alterados diretamente na estrutura semântica do index.html.
```

### 2. Questionário PANAS

    Os 20 Itens: Em js/questionario-panas.js, as palavras-emoção estão mapeadas em CONFIG.items. Elas usam a propriedade type: 'positive' ou type: 'negative'.

    Exportação CSV: O arquivo exporta fixamente Q1 até Q20 preservando a ordem original dos itens do Array do código, mesmo se a variável CONFIG.shuffleItems (embaralhamento de interface) estiver ativa.

    Estilos Visuais: Ele herda grande parte do arquivo ../eapb/css/questionario.css para manter consistência no projeto, possuindo pequenas variações de tamanho de fonte fixadas em uma tag <style> interna.

### 3. Histórico PANAS

    Leitura Otimizada: Ao contrário do EAPB (que usa PapaParse), o histórico do PANAS usa um parser de CSV limpo, nativo via FileReader, que espera estritamente o cabeçalho gerado pelo módulo.

    Cores Específicas: Em js/main.js, o bloco CONFIG.colors define exatamente as linhas verde (Positivo) e vermelha (Negativo) do Chart.js.

    UI Alertas: O botão "Ver Detalhes" da tabela está documentado para acionar um alert() nativo do navegador exibindo o JSON cru, ideal para análises rápidas ou para ser substituído por um Modal no futuro.

### 4. Concatenador PANAS

    Diferente do EAPB, a validação contida em js/main.js do concatenador exige correspondência estrita de colunas. Se os arquivos PANAS submetidos tiverem cabeçalhos divergentes, o sistema acusará erro, garantindo a integridade científica do bloco de 20 perguntas em todos os sub-arquivos.

---