# Store Check-In Embedded Tab Bridge

This reference defines the host/embed contract for custom Store Check-In tabs.

## Why this exists

Custom tabs should behave like kiosk-native surfaces, not like provider-specific quiz embeds. New work should use the shared `kiosk.*` bridge so Store Check-In owns Shopify integration details, absorbs upstream API changes, and normalizes analytics.

## Message envelope

All bridge messages use this envelope:

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "event",
  "name": "kiosk.host.ready",
  "id": "optional-request-id",
  "replyTo": "optional-request-id",
  "payload": {}
}
```

- `type` is `event`, `command`, or `response`.
- `id` is required for commands that expect a response.
- `replyTo` is required on responses.

## Host to embedded tab

### `kiosk.host.ready`

Sent by Store Check-In after the iframe loads.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "event",
  "name": "kiosk.host.ready",
  "payload": {
    "session": {
      "sessionId": "session-123"
    },
    "tab": {
      "title": "Store Check-In Carousel",
      "type": "tender-prompt",
      "handle": "store-check-in-carousel",
      "url": "/store-check-in-carousel.html"
    },
    "capabilities": [
      "kiosk.activity",
      "kiosk.catalog.getProducts",
      "kiosk.catalog.getProduct",
      "kiosk.navigation.openProduct",
      "kiosk.cart.addLines",
      "kiosk.cart.open",
      "kiosk.analytics.track",
      "kiosk.quiz.completed"
    ]
  }
}
```

Important: Store Check-In does not send Storefront credentials through the bridge.

### `kiosk.session.updated`

Sent whenever the kiosk session changes.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "event",
  "name": "kiosk.session.updated",
  "payload": {
    "sessionId": "session-456"
  }
}
```

## Embedded tab to host

### `kiosk.activity`

Use this to keep the kiosk inactivity timer alive.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "event",
  "name": "kiosk.activity",
  "payload": {}
}
```

### `kiosk.catalog.getProducts`

Ask Store Check-In for product cards. If `collectionHandle` is omitted, the host returns best-selling products.

Request:

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "command",
  "id": "req-products-1",
  "name": "kiosk.catalog.getProducts",
  "payload": {
    "first": 20,
    "collectionHandle": "frontpage"
  }
}
```

Response:

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "response",
  "replyTo": "req-products-1",
  "name": "kiosk.catalog.getProducts",
  "payload": {
    "ok": true,
    "source": {
      "type": "collection",
      "handle": "frontpage"
    },
    "products": [
      {
        "id": "gid://shopify/Product/7832371953775",
        "title": "Coffee Grinder",
        "handle": "coffee-grinder",
        "description": "Experience the perfect grind every time with our Coffee Grinder. Choose from a variety of grind settings to suit your brewing method, and enjoy the aroma and flavor of freshly ground coffee beans. With a large capacity, you can grind enough beans for multiple cups at once.",
        "descriptionHtml": "<p>Experience the perfect grind every time with our Coffee Grinder. Choose from a variety of grind settings to suit your brewing method, and enjoy the aroma and flavor of freshly ground coffee beans. With a large capacity, you can grind enough beans for multiple cups at once.</p>",
        "requiresSellingPlan": false,
        "availableForSale": true,
        "image": {
          "url": "https://cdn.shopify.com/s/files/1/0647/0018/6735/files/coffee-grinder-with-different-settings.png?v=1752984353",
          "altText": "Coffee grinder with different settings"
        },
        "price": {
          "amount": "50.0",
          "currencyCode": "USD"
        },
        "defaultVariant": {
          "id": "gid://shopify/ProductVariant/43133691363439",
          "title": "Default Title",
          "availableForSale": true,
          "price": {
            "amount": "50.0",
            "currencyCode": "USD"
          },
          "selectedOptions": [
            {
              "name": "Title",
              "value": "Default Title"
            }
          ],
          "sellingPlans": [
            {
              "id": "gid://shopify/SellingPlan/4547870831",
              "name": "Deliver every week, 10% off",
              "options": [
                {
                  "name": "Delivery frequency",
                  "value": "Deliver every week"
                }
              ]
            }
          ]
        }
      }
    ]
  }
}
```

### `kiosk.catalog.getProduct`

Ask Store Check-In for a single product with full variants and selling plans.

Request:

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "command",
  "id": "req-product-1",
  "name": "kiosk.catalog.getProduct",
  "payload": {
    "handle": "coffee-grinder"
  }
}
```

Response:

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "response",
  "replyTo": "req-product-1",
  "name": "kiosk.catalog.getProduct",
  "payload": {
    "ok": true,
    "product": {
      "id": "gid://shopify/Product/7832371953775",
      "title": "Coffee Grinder",
      "handle": "coffee-grinder",
      "description": "Experience the perfect grind every time with our Coffee Grinder. Choose from a variety of grind settings to suit your brewing method, and enjoy the aroma and flavor of freshly ground coffee beans. With a large capacity, you can grind enough beans for multiple cups at once.",
      "requiresSellingPlan": false,
      "availableForSale": true,
      "image": {
        "url": "https://cdn.shopify.com/s/files/1/0647/0018/6735/files/coffee-grinder-with-different-settings.png?v=1752984353",
        "altText": "Coffee grinder with different settings"
      },
      "price": {
        "amount": "50.0",
        "currencyCode": "USD"
      },
      "defaultVariant": {
        "id": "gid://shopify/ProductVariant/43133691363439",
        "title": "Default Title",
        "availableForSale": true,
        "price": {
          "amount": "50.0",
          "currencyCode": "USD"
        },
        "selectedOptions": [
          {
            "name": "Title",
            "value": "Default Title"
          }
        ],
        "sellingPlans": [
          {
            "id": "gid://shopify/SellingPlan/4547870831",
            "name": "Deliver every week, 10% off",
            "options": [
              {
                "name": "Delivery frequency",
                "value": "Deliver every week"
              }
            ]
          },
          {
            "id": "gid://shopify/SellingPlan/4547903599",
            "name": "Deliver every 2 weeks, 10% off",
            "options": [
              {
                "name": "Delivery frequency",
                "value": "Deliver every 2 weeks"
              }
            ]
          }
        ]
      },
      "options": [
        {
          "name": "Title",
          "values": ["Default Title"]
        }
      ],
      "images": [
        {
          "url": "https://cdn.shopify.com/s/files/1/0647/0018/6735/files/coffee-grinder-with-different-settings.png?v=1752984353",
          "altText": "Coffee grinder with different settings"
        }
      ],
      "variants": [
        {
          "id": "gid://shopify/ProductVariant/43133691363439",
          "title": "Default Title",
          "availableForSale": true,
          "price": {
            "amount": "50.0",
            "currencyCode": "USD"
          },
          "selectedOptions": [
            {
              "name": "Title",
              "value": "Default Title"
            }
          ],
          "sellingPlans": [
            {
              "id": "gid://shopify/SellingPlan/4547870831",
              "name": "Deliver every week, 10% off"
            },
            {
              "id": "gid://shopify/SellingPlan/4547903599",
              "name": "Deliver every 2 weeks, 10% off"
            }
          ]
        }
      ]
    }
  }
}
```

### `kiosk.navigation.openProduct`

Open the kiosk product detail view by handle.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "command",
  "name": "kiosk.navigation.openProduct",
  "payload": {
    "handle": "coffee-grinder",
    "variantId": "gid://shopify/ProductVariant/43133691363439"
  }
}
```

### `kiosk.cart.addLines`

Add one or more lines to the kiosk cart.

- Prefer `merchandiseId`.
- `variantId` and legacy `id` are also accepted by the host.
- Subscription tabs can send either `sellingPlanId` or `selling_plan`.
- Line metadata can use either `attributes` or `properties`.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "command",
  "name": "kiosk.cart.addLines",
  "payload": {
    "component": "store-check-in-reference-carousel",
    "openCart": true,
    "lines": [
      {
        "merchandiseId": "gid://shopify/ProductVariant/43133691363439",
        "quantity": 1,
        "sellingPlanId": "gid://shopify/SellingPlan/4547870831",
        "properties": {
          "source": "store-check-in-reference-carousel"
        }
      }
    ]
  }
}
```

### `kiosk.cart.open`

Open the kiosk cart modal.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "command",
  "name": "kiosk.cart.open",
  "payload": {}
}
```

### `kiosk.analytics.track`

Emit normalized analytics from the embedded tab.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "event",
  "name": "kiosk.analytics.track",
  "payload": {
    "event_name": "recommendation_card_clicked",
    "component": "store-check-in-reference-carousel",
    "action": "open_product",
    "entity_type": "product",
    "entity_handle": "coffee-grinder",
    "value": 1,
    "meta": {
      "surface": "carousel"
    }
  }
}
```

### `kiosk.quiz.completed`

Use this for quiz-like tabs that want shared completion analytics without pretending to be Quiz Kit or Octane.

```json
{
  "channel": "kiosk-embedded-tab",
  "version": 1,
  "type": "event",
  "name": "kiosk.quiz.completed",
  "payload": {
    "quiz_id": "skin-consultation",
    "quiz_name": "Skin Consultation",
    "completion_id": "completion-11",
    "result_id": "result-1",
    "result_name": "Hydration Routine",
    "recommended_count": 2,
    "recommended_product_ids": ["200", "201"],
    "meta": {
      "surface": "embedded-tab"
    }
  }
}
```

For step views, answer selections, or recommendation impressions, use `kiosk.analytics.track` with a stable `event_name` and structured `meta`.

## Optional direct Shopify access

Prefer the Store Check-In bridge for tabs that run inside the kiosk. If the tab owns its own credentials and must call Shopify directly, pin Storefront API usage to `2026-04`.

```html
<script src="https://unpkg.com/@shopify/storefront-api-client@1.0.10/dist/umd/storefront-api-client.min.js"></script>
```

```js
const client = window.ShopifyStorefrontAPIClient.createStorefrontApiClient({
  storeDomain: 'store.myshopify.com',
  apiVersion: '2026-04',
  publicAccessToken: 'your-own-token',
});
```

## Reference implementation

The reference assets load the first 20 best-selling products through `kiosk.catalog.getProducts`. To reproduce a collection view, keep the same UI and pass `collectionHandle` in the request payload.
