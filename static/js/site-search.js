(function () {
  const root = document.querySelector('[data-quick-list]');
  const input = document.querySelector('[data-site-search-input]');
  const form = document.querySelector('[data-site-search-form]');

  if (!root || !input) {
    return;
  }

  const label = root.querySelector('[data-quick-list-label]');
  const list = root.querySelector('[data-quick-list-items]');
  const empty = root.querySelector('[data-quick-list-empty]');
  const more = root.querySelector('[data-quick-list-more]');
  const templateItems = Array.from(root.querySelectorAll('[data-quick-list-item]'));

  if (!list || !templateItems.length) {
    return;
  }

  const fallbackPosts = templateItems.map((item) => ({
    title: item.dataset.title || item.querySelector('strong')?.textContent || '',
    url: item.dataset.url || item.getAttribute('href') || '#',
    date: item.dataset.date || item.querySelector('span')?.textContent || 'Undated',
    description: item.dataset.description || '',
    body: item.dataset.searchText || item.textContent || '',
  }));
  const fallbackByPath = new Map(
    fallbackPosts.map((post) => {
      const url = new URL(post.url, window.location.origin);
      return [url.pathname.replace(/\/$/, ''), post];
    })
  );

  let posts = fallbackPosts;
  let discoveryPosts = [];
  let query = '';
  let animationTimer = 0;
  let debounceTimer = 0;

  const normalize = (value) => String(value || '').toLowerCase().replace(/#/g, ' ').trim().replace(/\s+/g, ' ');

  const getPostTimestamp = (post) => {
    const time = Date.parse(post.date || '');
    return Number.isNaN(time) ? 0 : time;
  };

  const getPostText = (post) => normalize([
    post.title,
    post.description,
    post.body,
  ].join(' '));

  const sortByDateDesc = (a, b) => getPostTimestamp(b) - getPostTimestamp(a);

  const stableHash = (value) => {
    let hash = 2166136261;
    const text = String(value || '');

    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0;
  };

  const buildDiscoveryPosts = () => {
    const sortedPosts = posts.slice().sort(sortByDateDesc);
    const skipLatest = sortedPosts.length > 8 ? 3 : 0;
    const sourcePosts = sortedPosts.slice(skipLatest);
    const poolSize = Math.min(sourcePosts.length, 10);

    discoveryPosts = sourcePosts
      .map((post) => ({
        post,
        score: stableHash(`${post.url}|${post.title}`),
      }))
      .sort((a, b) => b.score - a.score || sortByDateDesc(a.post, b.post))
      .slice(0, poolSize)
      .map((entry) => entry.post)
      .sort(sortByDateDesc);
  };

  const normalizeSearchPost = (entry) => {
    const rawUrl = entry.permalink || entry.url || entry.ref || entry.path || '#';
    const parsedUrl = new URL(rawUrl, window.location.origin);
    const path = parsedUrl.pathname.replace(/\/$/, '');
    const fallback = fallbackByPath.get(path);

    if (!fallback) {
      return null;
    }

    const title = entry.title || entry.doc?.title || 'Untitled';
    const date = entry.date || entry.doc?.date || entry.datetime || fallback.date;
    const description = entry.description || entry.summary || entry.doc?.description || fallback.description || '';
    const body = [
      entry.body || entry.content || entry.doc?.body || '',
      fallback.body,
    ].join(' ');

    return { title, url: fallback.url, date, description, body };
  };

  const loadSearchIndex = async () => {
    const configuredUrl = root.dataset.searchIndexUrl;
    const candidates = [
      configuredUrl,
      '/search_index.en.json',
      '/search_index.zh.json',
      '/search_index.json',
    ].filter(Boolean);

    for (const path of candidates) {
      try {
        const response = await fetch(path, { credentials: 'same-origin' });

        if (!response.ok) {
          continue;
        }

        const data = await response.json();
        const rawItems = Array.isArray(data) ? data : data.documents || data.docs || [];

        if (rawItems.length) {
          posts = rawItems.map(normalizeSearchPost).filter((post) => post && post.title && post.url);
          buildDiscoveryPosts();
          render();
          return;
        }
      } catch (error) {
        // Keep the template-rendered fallback when the generated index is unavailable.
      }
    }
  };

  const scorePost = (post, tokens) => {
    const title = normalize(post.title);
    const description = normalize(post.description);
    const body = getPostText(post);
    let score = 0;

    for (const token of tokens) {
      if (!body.includes(token)) {
        return 0;
      }

      if (title.includes(token)) {
        score += 8;
      }

      if (description.includes(token)) {
        score += 3;
      }

      score += 1;
    }

    return score;
  };

  const getRows = () => {
    const normalized = normalize(query);

    if (!normalized) {
      return discoveryPosts;
    }

    const tokens = normalized.split(' ').filter(Boolean);

    return posts
      .map((post) => ({ post, score: scorePost(post, tokens) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || getPostTimestamp(b.post) - getPostTimestamp(a.post))
      .map((entry) => entry.post);
  };

  const createItem = (post) => {
    const item = document.createElement('a');
    const title = document.createElement('strong');
    const date = document.createElement('span');

    item.className = 'mini-list__item';
    item.href = post.url || '#';
    title.textContent = post.title || 'Untitled';
    date.textContent = post.date || 'Undated';
    item.append(title, date);

    return item;
  };

  const updateMore = (total, visible, isSearching) => {
    if (!more) {
      return;
    }

    const remaining = total - visible;

    if (remaining > 0) {
      more.textContent = `+ ${remaining} more ${isSearching ? 'matches' : 'posts'}`;
      more.hidden = false;
    } else {
      more.hidden = true;
      more.textContent = '';
    }
  };

  const trimToFit = (rows, isSearching) => {
    let items = Array.from(list.querySelectorAll('.mini-list__item'));

    updateMore(rows.length, items.length, isSearching);

    if (items.length === rows.length && list.scrollHeight <= list.clientHeight) {
      return;
    }

    while (items.length > 1) {
      updateMore(rows.length, items.length, isSearching);

      if (list.scrollHeight <= list.clientHeight) {
        break;
      }

      const item = items.pop();
      item.remove();
    }

    updateMore(rows.length, items.length, isSearching);
  };

  const render = () => {
    const rows = getRows();
    const isSearching = normalize(query).length > 0;

    if (label) {
      label.textContent = isSearching ? 'Search Results' : 'Discovery';
    }

    list.replaceChildren();

    if (empty) {
      empty.hidden = rows.length > 0;
      if (!empty.hidden) {
        list.appendChild(empty);
      }
    }

    if (more) {
      more.hidden = true;
      more.textContent = '';
    }

    if (!rows.length) {
      return;
    }

    rows.forEach((post) => {
      list.appendChild(createItem(post));
    });

    trimToFit(rows, isSearching);
  };

  const animateRender = () => {
    root.classList.add('is-switching');
    window.clearTimeout(animationTimer);
    animationTimer = window.setTimeout(() => {
      render();
      root.classList.remove('is-switching');
    }, 90);
  };

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });
  }

  input.addEventListener('input', () => {
    query = input.value;
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(animateRender, 120);
  });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(render);
    observer.observe(root);
  } else {
    window.addEventListener('resize', render);
  }

  buildDiscoveryPosts();
  render();
  loadSearchIndex();
})();
