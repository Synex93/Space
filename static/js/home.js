(function () {
  const carousel = document.querySelector('[data-carousel]');

  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('[data-slide]'));
    const dots = Array.from(carousel.querySelectorAll('[data-carousel-dot]'));
    const prevButton = carousel.querySelector('[data-carousel-prev]');
    const nextButton = carousel.querySelector('[data-carousel-next]');
    const autoAdvanceDelay = 6000;
    let autoAdvanceTimer = null;
    let activeIndex = Math.max(
      0,
      slides.findIndex((slide) => slide.classList.contains('is-active'))
    );

    const renderCarousel = () => {
      slides.forEach((slide, index) => {
        const isActive = index === activeIndex;
        slide.classList.toggle('is-active', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
      });

      dots.forEach((dot, index) => {
        const isActive = index === activeIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-pressed', String(isActive));
      });
    };

    const showSlide = (nextIndex) => {
      if (!slides.length) {
        return;
      }

      activeIndex = (nextIndex + slides.length) % slides.length;
      renderCarousel();
    };

    const stopAutoAdvance = () => {
      if (autoAdvanceTimer) {
        window.clearInterval(autoAdvanceTimer);
        autoAdvanceTimer = null;
      }
    };

    const startAutoAdvance = () => {
      if (slides.length <= 1 || document.hidden) {
        return;
      }

      stopAutoAdvance();
      autoAdvanceTimer = window.setInterval(() => {
        showSlide(activeIndex + 1);
      }, autoAdvanceDelay);
    };

    const moveSlide = (nextIndex) => {
      showSlide(nextIndex);
      startAutoAdvance();
    };

    if (prevButton) {
      prevButton.addEventListener('click', () => moveSlide(activeIndex - 1));
    }

    if (nextButton) {
      nextButton.addEventListener('click', () => moveSlide(activeIndex + 1));
    }

    dots.forEach((dot, index) => {
      dot.addEventListener('click', () => moveSlide(index));
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAutoAdvance();
      } else {
        startAutoAdvance();
      }
    });

    renderCarousel();
    startAutoAdvance();
  }
})();
