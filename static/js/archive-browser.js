(function () {
  const browser = document.querySelector('[data-archive-browser]');

  if (!browser) {
    return;
  }

  const filters = Array.from(browser.querySelectorAll('.archive-filter'));
  const entries = Array.from(browser.querySelectorAll('[data-archive-entry]'));
  const status = browser.querySelector('[data-archive-status]');
  const count = browser.querySelector('[data-archive-count]');
  const empty = browser.querySelector('[data-archive-empty]');
  const pager = browser.querySelector('[data-archive-pager]');
  const prevButton = browser.querySelector('[data-archive-prev]');
  const nextButton = browser.querySelector('[data-archive-next]');
  const pagesContainer = browser.querySelector('[data-archive-pages]');
  const pageStatus = browser.querySelector('[data-archive-page-status]');
  const resultsList = browser.querySelector('[data-archive-results]');
  const pageSize = 5;
  let currentPage = 1;
  let filteredEntries = entries;
  let activeKind = 'all';
  let activeValue = 'all';
  let activeLabel = 'All posts';

  const updateStatus = (visibleCount) => {
    const label = activeKind === 'all' ? 'All posts' : activeLabel;

    if (status) {
      status.textContent = `${label} · ${visibleCount} ${visibleCount === 1 ? 'post' : 'posts'}`;
    }

    if (count) {
      count.textContent = `${visibleCount} ${visibleCount === 1 ? 'post' : 'posts'}`;
    }
  };

  const buildPageTokens = (totalPages, current) => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const tokens = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(totalPages - 1, current + 1);

    if (start > 2) {
      tokens.push('ellipsis');
    }

    for (let page = start; page <= end; page += 1) {
      tokens.push(page);
    }

    if (end < totalPages - 1) {
      tokens.push('ellipsis');
    }

    tokens.push(totalPages);
    return tokens;
  };

  const renderPageButtons = (totalPages) => {
    if (!pagesContainer) {
      return;
    }

    pagesContainer.innerHTML = '';
    const tokens = buildPageTokens(totalPages, currentPage);

    tokens.forEach((token) => {
      if (token === 'ellipsis') {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'archive-page-ellipsis';
        ellipsis.textContent = '...';
        pagesContainer.appendChild(ellipsis);
        return;
      }

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'archive-page-button';
      if (token === currentPage) {
        button.classList.add('is-active');
        button.setAttribute('aria-current', 'page');
      }
      button.textContent = String(token);
      button.addEventListener('click', () => {
        if (token === currentPage) {
          return;
        }

        currentPage = token;
        renderPage();
      });
      pagesContainer.appendChild(button);
    });
  };

  const renderPage = () => {
    const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));

    if (currentPage > totalPages) {
      currentPage = totalPages;
    }

    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;

    entries.forEach((entry) => {
      entry.hidden = true;
    });

    filteredEntries.forEach((entry, index) => {
      entry.hidden = index < start || index >= end;
    });

    if (resultsList) {
      resultsList.scrollTop = 0;
    }

    renderPageButtons(totalPages);

    if (prevButton) {
      prevButton.disabled = currentPage <= 1;
      prevButton.setAttribute('aria-disabled', String(currentPage <= 1));
    }

    if (nextButton) {
      nextButton.disabled = currentPage >= totalPages;
      nextButton.setAttribute('aria-disabled', String(currentPage >= totalPages));
    }

    if (pager) {
      pager.classList.toggle('is-empty', filteredEntries.length === 0);
    }

    if (pageStatus) {
      pageStatus.textContent = `Page ${currentPage} / ${totalPages}`;
    }

    if (empty) {
      empty.hidden = filteredEntries.length > 0;
    }

    updateStatus(filteredEntries.length);
  };

  const render = (kind, value, label) => {
    filteredEntries = [];
    activeKind = kind;
    activeValue = value;
    activeLabel = label || 'selection';

    filters.forEach((filter) => {
      const isActive = filter.dataset.filterKind === kind && filter.dataset.filterValue === value;
      filter.classList.toggle('is-active', isActive);
      filter.setAttribute('aria-pressed', String(isActive));
    });

    entries.forEach((entry) => {
      const category = entry.dataset.category || '';
      const tags = (entry.dataset.tags || '').split('|').filter(Boolean);
      const isVisible =
        kind === 'all' ||
        (kind === 'category' && category === value) ||
        (kind === 'tag' && tags.includes(value));

      if (isVisible) {
        filteredEntries.push(entry);
      }
    });

    currentPage = 1;
    renderPage();
  };

  entries.forEach((entry) => {
    entry.addEventListener('click', (event) => {
      const interactive = event.target.closest('button, a');
      if (interactive && interactive !== entry) {
        return;
      }

      const permalink = entry.dataset.permalink;
      if (permalink) {
        window.location.href = permalink;
      }
    });
  });

  filters.forEach((filter) => {
    filter.addEventListener('click', () => {
      render(filter.dataset.filterKind, filter.dataset.filterValue, filter.dataset.filterLabel || filter.querySelector('.archive-filter__name')?.textContent || 'selection');
    });
  });

  if (prevButton) {
    prevButton.addEventListener('click', () => {
      if (currentPage <= 1) {
        return;
      }

      currentPage -= 1;
      renderPage();
    });
  }

  if (nextButton) {
    nextButton.addEventListener('click', () => {
      const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));

      if (currentPage >= totalPages) {
        return;
      }

      currentPage += 1;
      renderPage();
    });
  }

  render('all', 'all', 'All posts');
})();
