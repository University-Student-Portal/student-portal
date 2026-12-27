# Using our Payment and Notification components in another project

Any other group can take payments and send in-app notifications through our services, with no change to our code. You only need a key.

## 1. Get the services running

Set a key (at least 16 characters, format `name:key`) and start the portal:

```bash
API_KEYS="yourgroup:a-long-random-key-1234" node dev.js
```

or, with Docker, put `API_KEYS=yourgroup:a-long-random-key-1234` and `SECRET=...` in `.env` and run `docker compose up --build`. Several groups can share one deployment: `API_KEYS="groupa:key-a-1234567890,groupb:key-b-1234567890"`.

The base URL is `http://localhost:8080`. Send the key in the `x-api-key` header, **from your server, never from a browser** (the key must stay secret).

## 2. Take a payment

```bash
curl -X POST http://localhost:8080/api/payments/checkouts \
  -H "x-api-key: a-long-random-key-1234" -H "content-type: application/json" \
  -d '{"payer":"user42","description":"Event ticket","amount":150}'
```

Response (`201`):

```json
{ "ref": "ext-4d6a7cd8fcbd20e4", "status": "paid" }
```

- With the **mock provider** (the default) the status is `paid` at once.
- With a **Chapa test key** the status is `pending` and the response also has a `url` (the checkout link): send your user there, then check the status.

Check a payment:

```bash
curl "http://localhost:8080/api/payments/checkouts?ref=REF_FROM_ABOVE" -H "x-api-key: a-long-random-key-1234"
```

The check returns the full record (`ref`, `app`, `payer`, `description`, `amount`, `status`, `url`). A pending checkout is verified with the provider each time you ask, and changes to `paid` when the provider confirms it. There is no callback, so poll this endpoint.

## 3. Send and read notifications

```bash
curl -X POST http://localhost:8080/api/notification/ \
  -H "x-api-key: a-long-random-key-1234" -H "content-type: application/json" \
  -d '{"to":"user42","message":"Your ticket is ready"}'

curl "http://localhost:8080/api/notification/?to=user42" -H "x-api-key: a-long-random-key-1234"
```

`to` is any id that is meaningful in your application. `type` is optional. In the response, `to` and `id` are prefixed with your application's name (for example `yourgroup/user42`); that is how your messages stay separate from other applications'. If you send an `id` yourself, sending the same `id` twice stores the message once, so retries are safe.

## 4. Rules

| Rule | What happens |
|---|---|
| Missing or wrong key | `401` |
| Key shorter than 16 characters | Not accepted as a key (`401`) |
| Another application's checkout reference | `404` (you never see other applications' data) |
| Your messages | Stored under your application's name; other applications cannot read them |
| `payer`, `description` or `amount` missing, or `amount` below 1 | `400` with a message |
| Amount | In ETB |

## 5. Limits

- Payment status is checked by polling; there is no webhook.
- The test providers never charge real money. A non-test Chapa key is refused.
- The full list of endpoints is in `openapi.yaml`; the events are in `events.asyncapi.yaml`.
- The Report component can also be extended (one entry in `services/report.js`), but it reads only this portal's own services.