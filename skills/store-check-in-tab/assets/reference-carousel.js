(function () {
  'use strict';

  const PRODUCT_LIMIT = 20;
  const REQUEST_TIMEOUT_MS = 12000;
  const BRIDGE_CHANNEL = 'kiosk-embedded-tab';
  const COMPONENT_ID = 'store-check-in-reference-carousel';

  const state = {
    hostReady: false,
    products: [],
    loading: true,
    error: '',
    sessionId: '',
    tab: null,
    pendingRequests: new Map(),
    requestSequence: 0,
  };

  const root = document.getElementById('app');

  const escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatPrice = (price) => {
    if (!price || !price.amount || !price.currencyCode) {
      return 'Unavailable';
    }

    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: price.currencyCode,
      }).format(Number(price.amount));
    } catch (error) {
      console.warn('[StoreCheckInCarousel] Failed to format price', error);
      return `${price.amount} ${price.currencyCode}`;
    }
  };

  const postToHost = (name, payload, type, id) => {
    if (window.parent === window) {
      return;
    }

    window.parent.postMessage(
      {
        channel: BRIDGE_CHANNEL,
        version: 1,
        type: type || 'command',
        id: id || undefined,
        name,
        payload: payload || {},
      },
      '*'
    );
  };

  const trackActivity = () => {
    postToHost('kiosk.activity', {}, 'event');
  };

  const trackEvent = (eventName, payload) => {
    postToHost(
      'kiosk.analytics.track',
      {
        event_name: eventName,
        component: COMPONENT_ID,
        ...(payload || {}),
      },
      'event'
    );
  };

  const callHost = (name, payload) =>
    new Promise((resolve, reject) => {
      if (window.parent === window) {
        reject(new Error('Store Check-In bridge is not available outside an embedded tab.'));
        return;
      }

      const id = `store-check-in-${Date.now()}-${++state.requestSequence}`;
      const timeout = window.setTimeout(() => {
        state.pendingRequests.delete(id);
        reject(new Error(`Timed out waiting for ${name}`));
      }, REQUEST_TIMEOUT_MS);

      state.pendingRequests.set(id, { resolve, reject, timeout, name });
      postToHost(name, payload, 'command', id);
    });

  const resolvePendingRequest = (replyTo, payload) => {
    const entry = state.pendingRequests.get(replyTo);
    if (!entry) {
      return;
    }

    window.clearTimeout(entry.timeout);
    state.pendingRequests.delete(replyTo);

    if (payload && payload.ok === false) {
      entry.reject(new Error(payload.error || `Store Check-In rejected ${entry.name}`));
      return;
    }

    entry.resolve(payload || {});
  };

  const render = () => {
    const productMarkup = state.products
      .map((product) => {
        const image = product.image
          ? `<img class="tp-card__image" src="${escapeHtml(product.image.url)}" alt="${escapeHtml(product.image.altText || product.title)}" loading="lazy" />`
          : '<div class="tp-card__image tp-card__image--placeholder">No image</div>';

        const addDisabled = product.defaultVariant && product.defaultVariant.availableForSale ? '' : 'disabled';
        const addLabel = product.defaultVariant && product.defaultVariant.availableForSale ? 'Add to cart' : 'Sold out';

        return `
          <article class="tp-card">
            <div class="tp-card__media">${image}</div>
            <div class="tp-card__body">
              <p class="tp-card__eyebrow">Reference product</p>
              <h2 class="tp-card__title">${escapeHtml(product.title)}</h2>
              <p class="tp-card__price">${escapeHtml(formatPrice(product.price))}</p>
              <p class="tp-card__description">${escapeHtml(product.description || 'Use this as a starting point and pass collectionHandle to kiosk.catalog.getProducts when you want a collection-backed layout.')}</p>
            </div>
            <div class="tp-card__actions">
              <button class="tp-button tp-button--secondary" data-action="view-product" data-handle="${escapeHtml(product.handle)}">
                View product
              </button>
              <button
                class="tp-button"
                data-action="add-to-cart"
                data-handle="${escapeHtml(product.handle)}"
                data-variant-id="${escapeHtml(product.defaultVariant ? product.defaultVariant.id : '')}"
                ${addDisabled}
              >
                ${escapeHtml(addLabel)}
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    root.innerHTML = `
      <style>
        :root {
          color-scheme: light;
          --tp-bg: linear-gradient(180deg, #f7f0e8 0%, #f5d7bf 100%);
          --tp-panel: rgba(255, 255, 255, 0.82);
          --tp-text: #1f1c1a;
          --tp-muted: #5f5952;
          --tp-border: rgba(31, 28, 26, 0.1);
          --tp-shadow: 0 24px 60px rgba(72, 46, 24, 0.16);
          --tp-accent: #afc75b;
          --tp-accent-text: #162200;
          --tp-secondary: #ffffff;
        }

        * {
          box-sizing: border-box;
        }

        html,
        body {
          margin: 0;
          min-height: 100%;
          font-family: 'DM Sans', system-ui, sans-serif;
          background: var(--tp-bg);
          color: var(--tp-text);
        }

        body {
          min-height: 100vh;
        }

        .tp-shell {
          min-height: 100vh;
          padding: 32px;
        }

        .tp-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 28px;
        }

        .tp-kicker {
          margin: 0 0 10px;
          text-transform: uppercase;
          letter-spacing: 0.16em;
          font-size: 12px;
          color: var(--tp-muted);
        }

        .tp-title {
          margin: 0;
          font-size: clamp(28px, 4vw, 48px);
          line-height: 0.95;
        }

        .tp-copy {
          max-width: 760px;
          margin: 12px 0 0;
          color: var(--tp-muted);
          font-size: 18px;
          line-height: 1.5;
        }

        .tp-toolbar {
          display: flex;
          gap: 12px;
          align-items: center;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .tp-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid var(--tp-border);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.72);
          padding: 10px 14px;
          font-size: 13px;
          color: var(--tp-muted);
        }

        .tp-button {
          appearance: none;
          border: 0;
          border-radius: 999px;
          background: var(--tp-accent);
          color: var(--tp-accent-text);
          font: inherit;
          font-weight: 700;
          padding: 12px 18px;
          cursor: pointer;
          transition: transform 120ms ease, box-shadow 120ms ease, opacity 120ms ease;
          box-shadow: 0 12px 24px rgba(175, 199, 91, 0.24);
        }

        .tp-button:hover:not(:disabled),
        .tp-button:focus-visible:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 18px 32px rgba(175, 199, 91, 0.3);
        }

        .tp-button:disabled {
          cursor: not-allowed;
          opacity: 0.5;
          box-shadow: none;
        }

        .tp-button--secondary {
          background: var(--tp-secondary);
          color: var(--tp-text);
          box-shadow: inset 0 0 0 1px var(--tp-border);
        }

        .tp-panel {
          border: 1px solid var(--tp-border);
          border-radius: 28px;
          background: var(--tp-panel);
          box-shadow: var(--tp-shadow);
          backdrop-filter: blur(16px);
        }

        .tp-status {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 320px;
          padding: 32px;
          font-size: 18px;
          color: var(--tp-muted);
          text-align: center;
        }

        .tp-error {
          color: #8c2c19;
        }

        .tp-carousel {
          display: grid;
          gap: 18px;
          grid-auto-flow: column;
          grid-auto-columns: minmax(260px, 320px);
          overflow-x: auto;
          padding: 18px;
          scroll-snap-type: x proximity;
        }

        .tp-carousel::-webkit-scrollbar {
          height: 10px;
        }

        .tp-carousel::-webkit-scrollbar-thumb {
          background: rgba(31, 28, 26, 0.18);
          border-radius: 999px;
        }

        .tp-card {
          display: flex;
          flex-direction: column;
          min-height: 100%;
          border-radius: 22px;
          overflow: hidden;
          background: rgba(255, 255, 255, 0.86);
          border: 1px solid rgba(31, 28, 26, 0.08);
          scroll-snap-align: start;
        }

        .tp-card__media {
          aspect-ratio: 1 / 1;
          background: #efe3d6;
        }

        .tp-card__image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .tp-card__image--placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--tp-muted);
          font-weight: 500;
        }

        .tp-card__body {
          padding: 18px 18px 10px;
        }

        .tp-card__eyebrow {
          margin: 0 0 8px;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.14em;
          color: var(--tp-muted);
        }

        .tp-card__title {
          margin: 0 0 10px;
          font-size: 22px;
          line-height: 1.05;
        }

        .tp-card__price {
          margin: 0 0 12px;
          font-size: 18px;
          font-weight: 700;
        }

        .tp-card__description {
          margin: 0;
          color: var(--tp-muted);
          line-height: 1.45;
          font-size: 14px;
        }

        .tp-card__actions {
          margin-top: auto;
          display: grid;
          gap: 10px;
          padding: 0 18px 18px;
        }

        @media (max-width: 720px) {
          .tp-shell {
            padding: 18px;
          }

          .tp-header {
            flex-direction: column;
          }

          .tp-toolbar {
            width: 100%;
            justify-content: flex-start;
          }

          .tp-carousel {
            grid-auto-columns: minmax(240px, 84vw);
            padding: 14px;
          }
        }
      </style>
      <div class="tp-shell">
        <header class="tp-header">
          <div>
            <p class="tp-kicker">Store Check-In reference tab</p>
            <h1 class="tp-title">Collection-style carousel with kiosk-native actions</h1>
            <p class="tp-copy">
              This reference asks Store Check-In for the first ${PRODUCT_LIMIT} best-selling products through the host bridge.
              To adapt it to a collection surface, call <code>kiosk.catalog.getProducts</code> with
              <code>collectionHandle</code>. If you need direct Shopify access in your own worker, pin your client to
              Storefront API <code>2026-04</code> and keep those credentials outside the kiosk bridge.
            </p>
          </div>
          <div class="tp-toolbar">
            <span class="tp-pill">Store Check-In host bridge</span>
            <button class="tp-button tp-button--secondary" data-action="open-cart">Open cart</button>
          </div>
        </header>
        <section class="tp-panel">
          ${
            state.loading
              ? '<div class="tp-status">Waiting for Store Check-In and loading products…</div>'
              : state.error
                ? `<div class="tp-status tp-error">${escapeHtml(state.error)}</div>`
                : `<div class="tp-carousel">${productMarkup}</div>`
          }
        </section>
      </div>
    `;
  };

  const loadProducts = async () => {
    state.loading = true;
    state.error = '';
    render();

    try {
      const response = await callHost('kiosk.catalog.getProducts', {
        first: PRODUCT_LIMIT,
      });

      state.products = Array.isArray(response.products) ? response.products : [];
      state.loading = false;
      render();

      trackEvent('reference_products_loaded', {
        action: 'load',
        entity_type: 'product_list',
        value: state.products.length,
        meta: {
          source: response.source || { type: 'best-selling' },
        },
      });
    } catch (error) {
      console.error('[StoreCheckInCarousel] Failed to load products', error);
      state.loading = false;
      state.error = 'Failed to load products from Store Check-In.';
      render();
    }
  };

  const handleHostMessage = async (event) => {
    const data = event.data;
    if (!data || data.channel !== BRIDGE_CHANNEL || data.version !== 1 || typeof data.name !== 'string') {
      return;
    }

    if (data.type === 'response' && data.replyTo) {
      resolvePendingRequest(data.replyTo, data.payload || {});
      return;
    }

    if (data.name === 'kiosk.session.updated') {
      state.sessionId = data.payload && data.payload.sessionId ? data.payload.sessionId : state.sessionId;
      return;
    }

    if (data.name !== 'kiosk.host.ready') {
      return;
    }

    const payload = data.payload || {};
    state.sessionId = payload.session && payload.session.sessionId ? payload.session.sessionId : state.sessionId;
    state.tab = payload.tab || null;
    state.hostReady = true;
    await loadProducts();
  };

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) {
      return;
    }

    trackActivity();

    const action = target.getAttribute('data-action');

    if (action === 'open-cart') {
      trackEvent('reference_open_cart_clicked', {
        action: 'open_cart',
        entity_type: 'cart',
      });
      postToHost('kiosk.cart.open', {});
      return;
    }

    if (action === 'view-product') {
      const handle = target.getAttribute('data-handle');
      if (!handle) {
        return;
      }

      trackEvent('reference_product_view_clicked', {
        action: 'open_product',
        entity_type: 'product',
        entity_handle: handle,
      });
      postToHost('kiosk.navigation.openProduct', { handle: handle });
      return;
    }

    if (action === 'add-to-cart') {
      const handle = target.getAttribute('data-handle');
      const variantId = target.getAttribute('data-variant-id');
      if (!variantId) {
        return;
      }

      trackEvent('reference_add_to_cart_clicked', {
        action: 'add_to_cart',
        entity_type: 'product',
        entity_handle: handle || '',
      });
      postToHost('kiosk.cart.addLines', {
        component: COMPONENT_ID,
        openCart: true,
        lines: [
          {
            merchandiseId: variantId,
            quantity: 1,
            properties: {
              source: COMPONENT_ID,
            },
          },
        ],
      });
    }
  });

  ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
    window.addEventListener(eventName, trackActivity, { passive: true });
  });

  window.addEventListener('message', handleHostMessage);
  render();
})();
