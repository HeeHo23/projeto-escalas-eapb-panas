# Escalas de Avaliação de Afetos — EAPB & PANAS

Sistema web para aplicação e monitoramento de escalas psicológicas de avaliação de afetos. Permite que pesquisadores, profissionais e usuários leigos coletem respostas dos participantes, salvem os resultados em CSV e visualizem o histórico em gráficos interativos. 

Este projeto foi refatorado sob uma arquitetura modular, operando inteiramente no lado do cliente (Client-side) para garantir máxima privacidade dos dados e facilidade de deploy.

---

## 📁 Estrutura do Projeto

```text
📂 projeto-escalas/
├── 📄 index.html              ← Página de entrada (Seletor de módulos)
├── 📂 css/
│   └── 📄 style.css           ← Estilos da página de entrada
├── 📂 js/
│   └── 📄 main.js             ← Script da página de entrada
├── 📄 README.md               ← Esta documentação geral
│
├── 📂 eapb/                   ← Módulo EAPB (Escala de Afeto do Português-Brasileiro)
│   ├── 📄 index.html          ← Hub EAPB
│   ├── 📄 questionario-curto.html
│   ├── 📄 questionario-longo.html
│   ├── 📄 historico.html
│   ├── 📄 concatenador.html
│   └── 📄 README.md           ← Documentação específica do EAPB
│
└── 📂 panas/                  ← Módulo PANAS (Positive and Negative Affect Schedule)
    ├── 📄 index.html          ← Hub PANAS
    ├── 📄 questionario-panas.html
    ├── 📄 historico-panas.html
    ├── 📄 concatenador.html
    └── 📄 README.md           ← Documentação específica do PANAS
```

## 🚀 Como Executar

Localmente

    Clone ou baixe a pasta do projeto.

    Abra o arquivo index.html na raiz diretamente no navegador.

    Navegue entre os módulos EAPB e PANAS pelos cards da tela inicial.
  

