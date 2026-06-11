// ==============================================
// CONFIG — variáveis de comportamento da página
// Mexa aqui para ajustar animações e interações
// ==============================================
const CONFIG = {
    // Efeito de hover nos botões CTA
    btnHoverTransform: 'translateY(-5px) scale(1.05)',
    btnNormalTransform: 'translateY(0) scale(1)',

    // Opacidade do botão ao clicar em um link
    linkClickOpacity: '0.7',
    linkClickRestoreDelay: 200, // ms

    // Configuração do IntersectionObserver (animação de entrada dos feature cards)
    observerThreshold: 0.1,
    observerRootMargin: '0px 0px -50px 0px',

    // Animação aplicada quando o card entra na viewport
    featureCardAnimation: 'fadeInUp 0.6s ease-out forwards',
};

// ==============================================
// HOVER NOS BOTÕES CTA
// Aplica efeito de elevação ao passar o mouse
// ==============================================
document.querySelectorAll('.cta-button').forEach(button => {
    button.addEventListener('mouseenter', function () {
        this.style.transform = CONFIG.btnHoverTransform;
    });

    button.addEventListener('mouseleave', function () {
        this.style.transform = CONFIG.btnNormalTransform;
    });
});

// ==============================================
// ANIMAÇÃO DE ENTRADA DOS FEATURE CARDS
// Usa IntersectionObserver para animar cada card
// conforme ele entra na área visível da tela
// ==============================================
const observerOptions = {
    threshold: CONFIG.observerThreshold,
    rootMargin: CONFIG.observerRootMargin,
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.animation = CONFIG.featureCardAnimation;
        }
    });
}, observerOptions);

document.querySelectorAll('.feature-card').forEach(card => {
    observer.observe(card);
});

// ==============================================
// FEEDBACK VISUAL AO CLICAR EM LINKS
// Pisca brevemente o link clicado para indicar
// que a navegação foi iniciada
// ==============================================
document.querySelectorAll('a[href]').forEach(link => {
    link.addEventListener('click', function () {
        const href = this.getAttribute('href');
        if (href && href.endsWith('.html')) {
            this.style.opacity = CONFIG.linkClickOpacity;
            setTimeout(() => {
                this.style.opacity = '1';
            }, CONFIG.linkClickRestoreDelay);
        }
    });
});
