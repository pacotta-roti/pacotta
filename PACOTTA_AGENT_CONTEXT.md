# Pacotta — Project Context for AI Coding Agents

**Context updated:** 5 December 2026  
**Project repository:** https://github.com/pacotta-roti/pacotta  
**Relevant branch previously reviewed:** `bima/feature/fe-kelola-toko`  
**Primary source baseline:** SKPL Pacotta v1.6 (draft for approval), plus user-confirmed corrections and UI/UX alignment discussed on 3–4 December 2026.

> This document is a working context for coding agents. It is not a substitute for inspecting the current repository, the latest Figma screens, or the SKPL. When a newer user-confirmed decision below conflicts with SKPL v1.6, follow the newer decision and flag the source document section that may need updating. Do not silently restore an older rule from the SKPL.

## 1. Product overview

Pacotta is a cake-ordering web application. It replaces a fragmented order process that previously depended on social media, catalog links/PDFs, and WhatsApp conversations. Customers browse cake products, customize each cake where supported, submit an order, receive an admin-reviewed final price, pay using QRIS or BCA transfer, and track the order. Admins review orders, set custom-character prices, manage the menu/store UI, communicate with customers, and validate payment manually.

The product has two main portals:
- **Customer portal:** public catalog and product details; authenticated ordering, account, payment, and order tracking.
- **Admin portal:** protected admin login, order review and pricing, payment validation, store/menu management, and operational order handling according to the UI/UX.

## 2. Source-of-truth and precedence

Use this priority when materials disagree:

1. **Latest explicit user decisions** recorded in this context (especially 4 December 2026).
2. **Current Figma/UI/UX** for visual flow, delivery/pick-up experience, menu CRUD, and customer-facing/admin-facing status presentation where the user explicitly said to follow the design.
3. **SKPL Pacotta v1.6** for business rules and requirements that have not been superseded.
4. **Existing implementation** as evidence of the current code structure, not as proof that its behavior is correct. Some screens were previously found to use dummy data and local state.

Do not assume the SKPL is already updated with the latest decisions. In particular, the changes below affect schema, validation, order deadlines, and UI flow.

## 3. Confirmed decisions and corrections

### 3.1 Product customization and per-cake scope

- Additional items belong to an **individual cake/order line**, not to the entire order.
- Custom character also belongs to an **individual cake/order line**. Two cakes in one order may have different reference photos, notes, and custom prices.
- Custom character is a separate concept from additional items; do not model it as another topping/additional-item type.
- Greeting cards are **not a general-purpose add-on**; they are available only with the Birthday package.
- Paper bags are **not available for cakes in the Gift package**.
- The SKPL v1.6 lists four additional-item master types (`LILIN`, `PISAU_KUE`, `KARTU_UCAPAN`, `PAPER_BAG`). The latest package-specific restrictions above qualify that baseline. Do not expose an item to every product/package without checking eligibility rules in the UI/UX or product data.

### 3.2 Order schedule

- Use **`tanggal_pelaksanaan` only**. There is no customer-selected `jam_pelaksanaan` in the agreed flow; remove the time input and do not require a `jam_pelaksanaan` database field.
- `tanggal_pelaksanaan` means the planned date for delivery or pick-up.
- Minimum booking is **H+1** (at least the next calendar day).
- A booking for tomorrow is allowed only when submitted **before 19:00 WIB** on the current day. At or after 19:00 WIB, the earliest selectable date is the day after tomorrow.
- Admin checks capacity/availability manually; do not invent an automated capacity scheduler unless the user later requests one.
- Payment deadline remains **H-1 at 19:00:00 WIB**, calculated from `tanggal_pelaksanaan`. The old SKPL explanation that fulfillment time changes nothing remains conceptually true, but there is no fulfillment-time field in the corrected model.

### 3.3 Important correction to automatic cancellation

The SKPL v1.6 baseline says an order still in `Dibuat` has no deadline and is not automatically cancelled. The user explicitly corrected assumption 25:

- If an order is left unattended by admin until **H-1 delivery date at 19:00 WIB**, it must still be cancelled. It must not remain indefinitely in a pending state merely because the admin has not reviewed it.
- Therefore, do **not** copy the old rule that excludes `Dibuat` from deadline cancellation. The implementation must cover orders still awaiting admin action as well as accepted/payment-pending orders.
- Derive/persist the applicable deadline in a way that allows pending `Dibuat` orders to be cancelled on time. The old SKPL says the deadline is set on approval; this must be adjusted because an order may never reach approval. Prefer deriving it from `tanggal_pelaksanaan` when the order is created, or otherwise ensure the scheduler can calculate it reliably.
- Exactly **19:00:00 WIB** is the final allowed instant in the SKPL baseline; actions after the deadline must be rejected. Use server time in `Asia/Jakarta`, not the browser clock.
- A paid order validated within the deadline remains paid. A late payment or late admin validation must not reactivate an already cancelled order; handle late/duplicate/under/over payment through manual reconciliation.

### 3.4 Payment methods and handoff

- Buyer can choose **QRIS or BCA bank transfer**.
- For the QRIS option, admin enters/provides the QRIS information through an admin popup, then shares/displays it to the buyer.
- The buyer should see the payment information corresponding to the selected method. BCA account-detail presentation should follow the current UI/UX and actual store-provided account information; do not fabricate bank account details.
- The SKPL uses manual payment verification. Preserve this unless a later decision explicitly adds a payment gateway/API:
  - Buyer submits proof of payment.
  - Uploading proof means **waiting for validation**, not that payment is successful.
  - Admin checks actual incoming funds, amount against the final order total, and transaction reference against the merchant/bank records.
  - A screenshot alone is not sufficient to mark an order paid.
  - Require a reason when proof is rejected; allow re-upload for the same order while the deadline has not passed.
  - One valid payment per order; transaction references for valid payments must be unique and cannot be reused for another order.
  - Late, duplicate, underpaid, overpaid, or otherwise unmatched funds go through manual reconciliation/refund. Do not automatically reopen a final/cancelled order.
- Do not implement a payment gateway, automatic bank reconciliation, or automatic QRIS confirmation unless explicitly requested later.

### 3.5 Soft delete and retention

- Use a **soft-delete approach** where records need to be removed from active UI while preserving data/history. Do not use destructive hard deletes by default.
- Apply soft delete thoughtfully per model. In particular, preserve order, payment, reconciliation, and status-history records needed for audit and financial traceability. Avoid cascading deletion of transaction history when a user or menu entry is removed/deactivated.
- The SKPL already expects inactive accounts to lose login access while order/payment history remains. Keep this retention behavior.
- The exact list of models that receive a `deleted_at` column should be checked against the existing migrations and UI actions; do not add soft deletes indiscriminately to append-only/audit records.

### 3.6 Statuses and UI/UX

- **Order statuses (presentation and transitions) must be aligned with the UI/UX.** The user explicitly corrected assumption 27 to follow the status design shown in UI/UX.
- SKPL v1.6 lists these order statuses as its baseline: `Dibuat`, `Diterima`, `Ditolak`, `Dibatalkan`, `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`. Treat them as a baseline only; inspect current UI/UX before finalizing status labels, grouping, and any fulfillment states.
- SKPL `PEMBAYARAN.status_validasi` baseline enum: `Menunggu`, `Valid`, `Tidak Valid`, `Kedaluwarsa`. This is a payment-validation state, not the order's status. Keep these concepts separate unless the current UI/UX and revised requirements specify a different mapping.
- Assumptions **28 and 29** were explicitly marked “follow UI/UX”, but the specific subject matter and exact rules were not included in the correction text. Inspect the relevant design screens/comments before implementing these points; do not guess what they refer to.

### 3.7 Menu/store management

- Admin menu management supports **CRUD according to the UI/UX design**, even though SKPL v1.6 previously listed admin catalog management as outside baseline scope.
- Treat the newer UI/UX decision as the current working requirement. Inspect exact fields and actions in Figma and the branch before implementation.
- Existing product/menu data in SKPL includes fields such as name, description, base price, image, category, and availability. Use server-side validation and price authority; do not trust client-submitted prices.

### 3.8 Delivery and pick-up

- Delivery/pick-up must follow the **UI/UX design**, not the older incomplete delivery description in SKPL.
- The previously reviewed checkout design included delivery vs. pick-up selection, address for delivery, delivery cost, and a Shopee Instant-related handoff/link. Figma comments included adding a Shopee Instant link and a modal for entering the link after the order is sent.
- Recheck current Figma screens/comments before deciding exact shipping-fee calculation, when the Shopee Instant link is entered, and how the link is presented to the buyer. Do not invent a carrier API or automatic shipping calculation.

### 3.9 Customer biodata

- Use the authenticated account as the source for customer biodata; do not ask for redundant name input where the UI design removed it.
- WhatsApp/contact should be prefilled from the account. The previously discussed UI behavior allows an optional override; an empty override falls back to the account's saved WhatsApp number.
- Persist the customer name/contact snapshot on the order so later profile edits do not rewrite historical order details.

## 4. Business flow

### Customer flow

1. Browse public catalog, categories, product details, and photos without logging in.
2. Login/register before starting a protected ordering flow.
3. Select one or more cakes. Apply eligible additional items to each cake separately; optionally attach custom-character reference photo and note to the relevant cake.
4. Checkout with account-derived biodata, delivery or pick-up selection, address if delivery, and `tanggal_pelaksanaan` only.
5. Submit the order. It enters the pending review state (`Dibuat` in SKPL baseline).
6. Admin reviews details, availability/capacity, add-ons, and any custom-character pricing. Customer/admin discussion is manual through WhatsApp.
7. Once accepted and final price is locked, buyer selects QRIS or BCA transfer, receives the corresponding payment instructions, and submits payment proof.
8. Admin validates actual funds manually. Buyer can see order status, reasons, payment deadline, and relevant actions in the tracking UI.

### Admin flow

1. Authenticate through the admin portal.
2. Review incoming orders and open their line items, each cake's add-ons, custom photo/note, pricing state, delivery/pick-up information, and deadline.
3. Before acceptance, edit eligible additional-item choices/quantities and set custom-character price per cake after discussion. `NULL` means not priced yet; `0` is an explicit free price and must not be treated as missing.
4. Reject with a required reason, or accept only after all prices are resolved and capacity is checked.
5. Acceptance/finalization locks the order's line details and price snapshots.
6. Provide payment instructions (QRIS popup data or BCA transfer details) and manually validate proof against actual funds.
7. Preserve audit trail for status transitions, payment decisions, cancellations, and reconciliation.
8. Manage menu/store data using the CRUD flow in UI/UX.

## 5. Pricing and data-integrity rules

- All prices are authoritative on the server. Never accept product/additional/custom prices from the browser as trusted values.
- Save snapshots of menu names/prices and additional-item names/prices on order lines so later catalog price edits do not change historical orders.
- Additional-item quantity and price are calculated per cake line.
- Custom-character price is per cake line. Each `ITEM_PESANAN` may have at most one custom-character record in the SKPL baseline (`CUSTOM_KARAKTER.item_id` unique).
- Formula conceptually:

  `order total = sum(cake line subtotals + that cake's add-on subtotals + that cake's custom-character price) + delivery fee (when applicable)`

- If any custom-character price is still `NULL`, the order total is provisional; admin cannot finalize/accept it. A price of zero is valid only when explicitly saved by admin.
- At acceptance, recalculate on the server and atomically lock the final price and line snapshots. Do not allow customer-side price edits.
- After acceptance, order pricing/details are locked according to SKPL baseline; after `Dibayar`, the order is final and immutable.

## 6. Authentication, access, and communications

- SKPL baseline uses one `USER` table for buyers and admins with an `is_admin` role flag, but separate customer/admin portals and server-side role checks.
- Public pages: home/catalog/product detail. Ordering, account, payment, order tracking, and admin actions require authentication as appropriate.
- Buyer registration must never allow the client to set `is_admin=true`.
- Admin account/email is created from the official owner-provided address; no public admin registration and no email change through the app.
- Passwords are stored as hashes. Password reset uses an emailed, hashed, one-time, expiring token bound to the account and correct portal/role; not OTP. The SKPL does not require email verification at registration.
- A buyer may read only their own orders; admins may read orders under admin authorization. An order number is not an access credential.
- WhatsApp is a **manual deep-link/contact workflow**, not an integrated WhatsApp API or in-app chat. The system may construct a message/link with order context, but does not send, store, or track the conversation.

## 7. Data model baseline and required adjustments

The SKPL v1.6 conceptual model contains 11 entities:

- `USER`
- `MENU`
- `PESANAN`
- `ITEM_PESANAN`
- `ADDITIONAL_ITEM`
- `PESANAN_ADDITIONAL_ITEM`
- `CUSTOM_KARAKTER`
- `PEMBAYARAN`
- `RIWAYAT_STATUS_PESANAN`
- `RESET_PASSWORD_TOKEN`
- `REKONSILIASI_PEMBAYARAN`

Important relationships/changes for implementation:

- `PESANAN` belongs to one buyer and has one or more `ITEM_PESANAN` rows.
- `CUSTOM_KARAKTER` belongs to an `ITEM_PESANAN` row (`item_id` FK, unique in SKPL baseline). This already matches the corrected per-cake requirement.
- **Update the additional-item relationship to the cake line.** The SKPL v1.6 baseline `PESANAN_ADDITIONAL_ITEM` uses `pesanan_id` (order-level), but the user's correction says add-ons apply to each cake. The schema/model should therefore associate each additional-item selection with `item_id` / `ITEM_PESANAN` (or an equivalently explicit line-level structure), not only with `pesanan_id`. Review migrations/models/controllers for all affected reads, writes, totals, and UI props.
- `PEMBAYARAN` belongs to `PESANAN`, stores selected method (`QRIS` or `BCA`/BCA transfer), proof, validation status, amount, unique transaction reference, timestamps, and validating admin as applicable.
- `RIWAYAT_STATUS_PESANAN` is an audit log. Keep it append-only; cancellation and validation transitions should be recorded once.
- `REKONSILIASI_PEMBAYARAN` stores exceptional cases such as late, insufficient, excessive, duplicate, or received-after-cancellation funds.
- Add appropriate soft-delete support only to entities that need recoverable removal; preserve historical references and financial/audit records.
- Inspect existing migrations before changing schema. Use a forward migration and update factories/seeders/models/relationships/validation/services/tests together. Do not rewrite historical migrations casually if they may already have been applied.

## 8. Status lifecycle and payment constraints

SKPL v1.6 baseline order transition model:

- `Dibuat` → `Diterima`, `Ditolak`, or `Dibatalkan`.
- `Diterima` → `Menunggu Validasi` or `Dibatalkan`.
- `Menunggu Validasi` → `Dibayar`, `Bukti Tidak Valid`, or `Dibatalkan`.
- `Bukti Tidak Valid` → `Menunggu Validasi` (re-upload) or `Dibatalkan`.
- `Dibayar`, `Ditolak`, and `Dibatalkan` are terminal/final in the baseline.

**Required correction:** cancellation deadline handling must also ensure an untouched `Dibuat` order is cancelled by H-1 19:00 WIB. Do not let it remain pending past the deadline.

Additional guards:
- Reject and require a reason for `Ditolak`.
- Reject/validate/re-upload/payment actions must check current server time and current status.
- A proof upload does not imply success.
- A payment is valid only when admin confirms the actual funds, the amount matches the locked final order total, and the transaction reference is unique.
- The cutoff is date-based: `(tanggal_pelaksanaan - 1 day) at 19:00:00 Asia/Jakarta`.
- At exactly 19:00:00 WIB the SKPL baseline permits completion; after that instant, reject actions and cancel applicable unpaid states.
- Use atomic database transactions and row-level locking (or an equivalent concurrency-safe strategy) around acceptance, validation, and automatic cancellation. Concurrent requests must not result in a paid order after the cutoff or duplicate status-history rows.
- Reconciliation/refund does not reactivate a cancelled/final order.

## 9. Previously reviewed implementation snapshot (verify before coding)

The repository/branch was previously reviewed as:

- Laravel 13 backend, React 19 + Inertia.js 3 frontend, TypeScript 5, Tailwind CSS 4, Vite Plus, and Lucide React.
- Frontend pages previously observed under `resources/js/pages/`, including customer pages such as `katalog.tsx`, `keranjang.tsx`, `pemesanan.tsx`, `lacak-pesanan.tsx`; admin pages such as `daftar-pesanan.tsx`, `kelola-toko.tsx`, `kelola-menu.tsx`; and authentication pages.
- Components previously observed under `resources/js/components/`, including `ecommerce/` (e.g. `CustomizationPanel`, `OrderTimeline`), `layout/`, `popups/`, and `ui/`.
- Some screens were previously found to rely on local dummy data (`data/dummy.ts`, `adminDummy.ts`) and local state, while Laravel routes used `Route::inertia()` scaffolding. Do not assume the UI is fully connected to real models/controllers yet; inspect the current branch.
- A prior CI/install issue was observed with PHP 8.3.37 while a locked Symfony 8.1 dependency required PHP >=8.4.1. Verify current `composer.lock`, local PHP, and CI runtime before acting on it; do not treat this older observation as guaranteed current.

The branch name `bima/feature/fe-kelola-toko` was relevant in the previous frontend review. Re-check the actual checked-out branch and git status before editing.

## 10. UI/UX structure previously reviewed (verify latest Figma)

Customer journey: **Catalog → Customization → Cart → Checkout → Payment → Order Tracking**.

Admin journey: **Admin Login → Order Review → Custom Pricing → Approval → Payment Validation → Order Management**.

Previously reviewed visual direction was warm/editorial with a cake-focused product catalog, product cards and customization panel. Admin screens included dashboard/sidebar, order list/detail, store management, menu CRUD, and payment review. Desktop and mobile designs were both present. Treat screen-specific content, exact labels, and component details as requiring a fresh check against the current Figma file/comments.

Relevant Figma comments from the earlier review included:
- remove redundant customer name input because the customer is logged in;
- keep WhatsApp as optional override, defaulting to account number if empty;
- add a Shopee Instant link;
- custom-character price is set by admin;
- add a modal for entering the Shopee link after sending an order;
- reset-password is a separate screen with validation;
- show admin rejection reason;
- clearly explain system cancellation and invalid-payment/re-upload states.

## 11. Implementation guidance for coding agents

Before making changes:

1. Inspect `git status`, branch, current routes, migrations, models, controllers, request validation, services/actions, frontend pages/components, and tests. Do not assume the snapshot in this context is still exact.
2. Inspect the current Figma screens and comments for any behavior marked “follow UI/UX”, particularly statuses, delivery/pick-up, assumptions 28–29, and menu CRUD.
3. Identify whether each behavior is currently dummy/local state or already backed by the database. Replace dummy behavior only after tracing the complete flow.
4. Update the complete vertical slice: migration → model/relationship → request validation/authorization → service/transaction → controller/route → Inertia props/page/component → tests.
5. Preserve server-side price calculation, ownership checks, role checks, private file access, date/deadline enforcement, and audit history. Never rely only on frontend hiding/disabling.
6. Add tests for line-level add-ons/custom characters, package eligibility, payment-method choice, date-only booking validation, H+1 cutoff, cancellation of untouched pending orders, late payment/validation rejection, and concurrency around deadline/status updates.
7. When implementation and SKPL disagree because of a newer decision, document the mismatch and implement the newer confirmed decision. Do not silently change unrelated requirements.

## 12. Open points — inspect or clarify; do not invent

- Exact UI/UX order-status labels and whether post-payment production/delivery tracking states are included. The old SKPL ends its baseline scope at payment, while the previously reviewed Figma appeared to show later fulfillment states; the user's latest direction is to follow UI/UX for status presentation.
- Exact meaning/content of assumption 28 and assumption 29; only “follow UI/UX” was provided.
- Exact BCA account information and how it is configured/displayed in admin UI. Never fabricate account numbers.
- Exact admin QRIS popup behavior (upload, choose saved QRIS asset, or enter data) and whether QRIS information is global/store-level or can vary by order. Preserve the confirmed experience that admin supplies it through a popup and the buyer receives it.
- Exact shipping-fee calculation, Shopee Instant handoff timing, and link visibility; follow Figma and avoid invented API integration.
- Which specific models/tables receive soft deletes and which removals should instead use an availability/active flag. Preserve transactional history.
- Exact product/package eligibility matrix for each additional item, beyond the two confirmed restrictions (card only for Birthday; no paper bag for cakes in Gift package).

## 13. Key source notes

- **SKPL Pacotta v1.6:** primary written requirements baseline. Especially useful sections: FR-05/FR-06 (ordering form and validation), FR-09–FR-12 (admin review and add-on editing), FR-38 (custom-character pricing), FR-13–FR-17 (payment confirmation/validation/re-upload), BR-01–BR-26 (business rules), BR-16–BR-19 (deadline and cancellation), Chapter 9 (data model), and Chapter 11.11 (v1.6 change summary).
- **User-confirmed corrections, 4 December 2026:** add-on/package restrictions; add-ons and custom characters per cake; date-only scheduling; QRIS or BCA selection; soft delete; cancel orders left unattended by admin by H-1 19:00; UI/UX-aligned statuses, assumptions 28–29, delivery flow, and menu CRUD; QRIS info supplied by admin through popup.
- **Earlier UI/UX alignment, 3 December 2026:** customization follows SKPL; biodata uses account data with phone fallback; delivery follows Figma/UI (SKPL not yet updated); menu CRUD follows UI design.

