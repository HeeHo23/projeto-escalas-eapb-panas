// ==============================================
// CONFIG — variáveis de comportamento da página
// Mexa aqui para ajustar os efeitos visuais dos cards
// ==============================================
const CONFIG = {
    // Sombra do botão CTA no estado normal
    ctaShadowNormal: '0 5px 15px rgba(79, 172, 254, 0.4)',

    // Sombra do botão CTA quando o card está em hover
    ctaShadowHover: '0 10px 20px rgba(79, 172, 254, 0.6)',

    // Escala do botão CTA quando o card está em hover
    ctaScaleHover: 'scale(1.05)',

    // Escala do botão CTA no estado normal
    ctaScaleNormal: 'scale(1)',
};

// ==============================================
// LÓGICA DE HOVER DOS CARDS
// Sincroniza o efeito do botão CTA com o hover do card pai
// ==============================================
document.querySelectorAll('.app-card').forEach(card => {
    const button = card.querySelector('.cta-button');

    card.addEventListener('mouseenter', () => {
        button.style.transform = CONFIG.ctaScaleHover;
        button.style.boxShadow = CONFIG.ctaShadowHover;
    });

    card.addEventListener('mouseleave', () => {
        button.style.transform = CONFIG.ctaScaleNormal;
        button.style.boxShadow = CONFIG.ctaShadowNormal;
    });
});
