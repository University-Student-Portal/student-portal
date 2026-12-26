# Using our Payment and Notification components

Start them with `API_KEYS="yourgroup:a-long-random-key" node dev.js` (keys need 16+ characters).
Base URL: `http://localhost:8080`. Send the key in the `x-api-key` header, from your server only.

| Request | Body or query | Returns |
|---|---|---|
| POST /api/payments/checkouts | payer, description, amount (ETB) | ref, status, url (open it to pay) |
| GET /api/payments/checkouts?ref= | ref | the checkout with its current status |
| POST /api/notification/ | to, message, type (optional) | ok |
| GET /api/notification/?to= | to | that user's messages |

Without CHAPA_KEY, payments use the mock provider and are paid immediately.
Each app only sees its own checkouts and messages.
