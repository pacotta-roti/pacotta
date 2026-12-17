# Pacotta

**A web-based cake ordering application for catalogs, customization, manual payments, and order tracking.**

[Repository](https://github.com/pacotta-roti/pacotta) · [Technical Documentation](docs/) · [Order Lifecycle Guide](docs/PACOTTA_ORDER_LIFECYCLE_GUIDE.md)

------------------------------------------------------------------------

## Table of Contents

-   [About](#about)
-   [Features](#features)
-   [Tech Stack](#tech-stack)
-   [Architecture](#architecture)
-   [Project Structure](#project-structure)
-   [Getting Started](#getting-started)
-   [Configuration](#configuration)
-   [Running the Application](#running-the-application)
-   [Testing and Code Quality](#testing-and-code-quality)
-   [Security](#security)
-   [Contributing](#contributing)
-   [What's Next](#whats-next)
-   [License](#license)
-   [Acknowledgements](#acknowledgements)
-   [Author and Project](#author-and-project)

## About

Pacotta is a web-based cake ordering application for **Pacotta Roti**.
It brings product discovery, order customization, checkout, payment
confirmation, and order tracking into one application.

The application has two main areas:

-   **Customer portal** --- browse the catalog, choose products and
    eligible add-ons, customize cake items, place orders, upload payment
    proofs, and track order progress.
-   **Admin portal** --- manage store/menu information, review incoming
    orders, determine the final bill, validate payment proofs, and
    manage fulfillment.

Pacotta uses Laravel server-side routing and controllers with a React
frontend powered by Inertia.js. The current repository implementation is
the technical reference; the latest business decisions confirmed by the
project owner take precedence over older draft documents.

## Features

  -----------------------------------------------------------------------
  Feature                             Description
  ----------------------------------- -----------------------------------
  Product catalog                     Browse cake menus and product
                                      details.

  Shopping cart                       Select products, quantities, and
                                      eligible additional items.

  Cake customization                  Attach a reference photo and
                                      optional note to an individual cake
                                      item.

  Checkout                            Submit an order with delivery or
                                      pick-up details and a planned
                                      fulfillment date.

  Admin order review                  Review new orders and determine the
                                      final bill, including shipping and
                                      manual additional charges.

  Manual payment                      Choose QRIS or BCA transfer and
                                      upload payment proof.

  Payment validation                  Admins approve or reject payment
                                      proofs; rejected proofs can be
                                      uploaded again.

  Order tracking                      Customers track order progress and
                                      review payment attempts.

  Fulfillment management              Admins update delivery or pick-up
                                      progress and mark an order
                                      complete.

  Store management                    Manage menu and additional-item
                                      availability through the admin
                                      interface.

  Automatic expiration                Scheduled processing cancels
                                      eligible unpaid orders after the
                                      business deadline.
  -----------------------------------------------------------------------

### Order status overview

Normal lifecycle:

`Dibuat` → `Diterima` → `Diproses` → `Dikirim` / `Diambil` → `Selesai`

Exceptional outcomes include `Ditolak` and `Dibatalkan`.

Payment validation is tracked separately from order status. Payment
attempts use `Menunggu`, `Tidak Valid`, and `Valid`. Successful admin
validation advances an order from `Diterima` to `Diproses`.

## Tech Stack

  -----------------------------------------------------------------------
  Layer                               Technology
  ----------------------------------- -----------------------------------
  Backend                             PHP 8.3+, Laravel 13

  Frontend                            React 19, TypeScript

  Server/client bridge                Inertia.js 3

  Styling                             Tailwind CSS 4

  Build tooling                       Vite Plus / Vite-compatible
                                      toolchain

  Database                            Laravel-supported relational
                                      database; configure through `.env`
                                      (SQLite is the example default;
                                      MySQL can also be configured)

  Backend testing                     PHPUnit 12

  Frontend testing                    Vitest

  Static analysis and formatting      PHPStan / Larastan, Laravel Pint,
                                      TypeScript compiler
  -----------------------------------------------------------------------

Dependency versions are defined in [`composer.json`](composer.json) and
[`package.json`](package.json).

## Architecture

Laravel handles routing, authentication and authorization, validation,
business operations, persistence, and Inertia responses. React renders
the interactive customer and admin interfaces.

``` mermaid
flowchart TD
    A[Customer / Admin Browser] --> B[React + TypeScript]
    B <--> C[Inertia.js]
    C <--> D[Laravel Routes and Middleware]
    D --> E[Controllers and Form Requests]
    E --> F[Services / Business Logic]
    F --> G[Eloquent Models]
    G --> H[(Relational Database)]
    F --> I[Private File Storage]
    J[Laravel Scheduler] --> K[Order Expiration Command]
    K --> F
```

Key implementation principles:

-   Controllers coordinate HTTP requests; business operations are
    separated into service classes where appropriate.
-   Prices are calculated and validated on the server, not trusted from
    browser input.
-   Order items and additional items preserve transaction snapshots so
    historical orders do not depend on later catalog price changes.
-   Payment proofs and customization reference photos are private files
    served through authorized endpoints.
-   Order status transitions and payment validation must preserve
    transactional consistency.
-   Business deadlines use Asia/Jakarta (WIB); persisted timestamps use
    the configured timezone strategy (UTC in the current
    implementation).

## Project Structure

High-level guide to the important directories:

``` text
pacotta/
├── app/
│   ├── Http/
│   │   ├── Controllers/       # HTTP controllers
│   │   ├── Middleware/        # Request access and role checks
│   │   └── Requests/          # Request validation
│   ├── Models/                # Eloquent models and relationships
│   └── Services/              # Payment, order, and business services
├── bootstrap/                 # Laravel application bootstrap
├── config/                    # Framework and Pacotta configuration
├── database/
│   ├── factories/
│   ├── migrations/
│   └── seeders/
├── docs/                      # Project, agent, lifecycle, frontend, and QA docs
├── public/                    # Public assets
├── resources/
│   ├── js/                    # React pages, components, hooks, and types
│   └── views/                 # Blade/Inertia root views
├── routes/                    # Web and console routes
├── storage/                   # Logs and application-managed files
├── tests/                     # PHPUnit and frontend tests
├── composer.json
├── package.json
└── vite.config.ts
```

Useful documentation:

-   [`docs/PACOTTA_ORDER_LIFECYCLE_GUIDE.md`](docs/PACOTTA_ORDER_LIFECYCLE_GUIDE.md)
    --- order, payment, and tracking lifecycle.
-   [`docs/PACOTTA_AGENT_CONTEXT.md`](docs/PACOTTA_AGENT_CONTEXT.md) ---
    context for coding agents; re-check it against current decisions and
    code before relying on older snapshots.
-   [`docs/FRONTEND.md`](docs/FRONTEND.md) --- frontend structure and
    conventions.
-   [`docs/HASIL_PENGUJIAN_QA.md`](docs/HASIL_PENGUJIAN_QA.md) --- QA
    execution notes and results.

## Getting Started

### Prerequisites

-   PHP 8.3 or newer with Laravel-required extensions.
-   Composer.
-   Node.js and npm (compatible with the lockfile and Vite Plus
    toolchain).
-   A Laravel-supported relational database, such as MySQL, or SQLite
    for local development.
-   Git.

### 1. Clone the repository

``` bash
git clone https://github.com/pacotta-roti/pacotta.git
cd pacotta
```

### 2. Install dependencies

``` bash
composer install
npm ci
```

### 3. Create the environment file

macOS/Linux:

``` bash
cp .env.example .env
```

Windows Command Prompt:

``` bat
copy .env.example .env
```

Generate the application key:

``` bash
php artisan key:generate
```

### 4. Configure the database

Edit `.env`. Example for MySQL:

``` dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=pacotta
DB_USERNAME=root
DB_PASSWORD=
```

Create the database before running migrations. For SQLite, configure
`DB_CONNECTION=sqlite` and ensure the database file exists as required
by your local environment.

### 5. Configure Pacotta-specific values

Set the store and payment configuration described in
[Configuration](#configuration).

### 6. Run migrations and seeders

After verifying that `.env` points to the intended **local development
database**:

``` bash
php artisan migrate --seed
```

> **Important:** Never run migrations or seeders against production
> unless the deployment procedure and backup have been reviewed. Inspect
> seeders and environment configuration first.

### 7. Build frontend assets

``` bash
npm run build
```

## Configuration

The project uses `.env` values loaded through Laravel configuration. See
`.env.example` and `config/pacotta.php`.

### Admin account provisioning

The optional admin seeder creates an initial admin account only when the
required values are supplied.

  Variable                   Purpose
  -------------------------- --------------------------------
  `PACOTTA_ADMIN_NAME`       Initial administrator name
  `PACOTTA_ADMIN_EMAIL`      Initial administrator email
  `PACOTTA_ADMIN_PASSWORD`   Initial administrator password
  `PACOTTA_ADMIN_WHATSAPP`   Administrator WhatsApp contact

Use a strong, unique password. Do not commit `.env` or share
credentials.

### Additional-item prices

  Variable                       Additional item
  ------------------------------ -----------------
  `PACOTTA_PRICE_LILIN`          `LILIN`
  `PACOTTA_PRICE_PISAU_KUE`      `PISAU_KUE`
  `PACOTTA_PRICE_KARTU_UCAPAN`   `KARTU_UCAPAN`
  `PACOTTA_PRICE_PAPER_BAG`      `PAPER_BAG`

A missing price keeps the corresponding item inactive until its price is
confirmed. Set a value of `0` only when the store explicitly confirms
that the item is free.

The current implementation synchronizes additional-item eligibility by
menu category. The master item must also be active to be orderable.

### Payment methods

  Variable                       Purpose
  ------------------------------ ------------------------------------------
  `PACOTTA_QRIS_IMAGE_PATH`      Path to the configured public QRIS image
  `PACOTTA_BCA_ACCOUNT_NAME`     BCA account holder name
  `PACOTTA_BCA_ACCOUNT_NUMBER`   BCA account number
  `PACOTTA_BCA_INSTRUCTIONS`     Optional transfer instructions

A payment method is offered only when its required configuration is
complete. Pacotta currently supports manual QRIS and BCA transfer; the
current flow does not use an online payment gateway.

### Other environment variables

Configure standard Laravel variables, including:

-   `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, and `APP_URL`.
-   `DB_*` database connection values.
-   `SESSION_*`, `CACHE_*`, and `QUEUE_*` for the selected drivers.
-   `MAIL_*` if mail delivery is enabled.

For production, set `APP_ENV=production`, `APP_DEBUG=false`, a valid
HTTPS `APP_URL`, and production-grade database, session, cache, and
storage configuration.

## Running the Application

Open separate terminals from the project root.

### Terminal 1 --- Laravel application

``` bash
php artisan serve
```

By default, the application is available at `http://127.0.0.1:8000`.

### Terminal 2 --- frontend development server

``` bash
npm run dev
```

### Production-style local preview

``` bash
npm run build
php artisan serve
```

### Scheduler

Pacotta schedules automatic unpaid-order expiration every minute.
Configure Laravel's scheduler in production:

``` cron
* * * * * cd /path/to/pacotta && php artisan schedule:run >> /dev/null 2>&1
```

Use the actual absolute deployment path and PHP executable path. Confirm
scheduler execution in logs before relying on automatic expiration.

## Testing and Code Quality

Run relevant checks before submitting a change.

  Purpose                   Command
  ------------------------- ------------------------
  Backend test suite        `php artisan test`
  Frontend checks           `npm run check`
  TypeScript checks         `npm run types:check`
  PHP formatting check      `composer lint:check`
  PHP static analysis       `composer types:check`
  Combined project checks   `composer ci:check`

Some checks require a configured test database and environment. Do not
claim a commit is fully tested unless the relevant commands have
actually been run against that commit.

For order/payment changes, add or update tests for success, validation
failure, authorization, deadline boundaries, duplicate/concurrent
requests, and historical snapshots.

## Security

Preserve these protections when extending the application:

-   Never commit `.env`, API keys, passwords, payment credentials, or
    real customer data.
-   Keep `APP_DEBUG=false` in production.
-   Validate input on the server, including quantities, dates, uploaded
    files, and order ownership.
-   Calculate prices and totals on the server; never trust totals
    submitted by the browser.
-   Keep payment proofs and customization reference photos private. Do
    not expose private storage paths as public URLs.
-   Authorize access before streaming private files.
-   Protect admin routes with authentication, active-account, and admin
    middleware.
-   Use database transactions and row locking for sensitive
    order/payment state transitions.
-   Preserve idempotency and prevent duplicate order/cart operations.
-   Use HTTPS in production and for external delivery links where
    required.
-   Keep dependencies updated and run tests and static analysis after
    security-sensitive changes.

Report suspected vulnerabilities privately to the project maintainers
rather than publishing exploit details.

## Contributing

Contributions should preserve the existing architecture and confirmed
business rules.

1.  Check the current branch and working tree before making changes.
2.  Create a focused feature or fix branch from the intended base
    branch.
3.  Read relevant files under `docs/`, especially the order lifecycle
    and frontend guides.
4.  Inspect existing routes, controllers, services, models, requests,
    React components, and tests before adding new ones.
5.  Keep changes scoped; avoid unrelated refactors.
6.  Add or update automated tests for changed behavior.
7.  Run relevant formatting, static-analysis, type-checking, and test
    commands.
8.  Open a pull request with a clear summary, rationale, test evidence,
    and migration/deployment notes.

**Do not push directly to `main`, rewrite shared history, or merge a
pull request without explicit maintainer authorization.** Never edit an
already-applied migration; create a new migration for schema changes.

When requirements, Figma, Notion decisions, and code disagree, document
the discrepancy and request confirmation instead of inventing a business
rule.

## What's Next

The repository does not currently publish a confirmed public roadmap.
Future work should be tracked through the project's agreed issue or task
workflow.

Potential areas for future planning (not commitments):

-   Maintain deployment and operational runbooks.
-   Re-run the complete QA suite against the latest release candidate.
-   Review legacy migrations/seeders and configuration for unused
    payment-method settings before cleanup.
-   Keep the README, technical documentation, and business decisions
    synchronized.

## License

The `composer.json` project metadata currently declares the **MIT**
license. Confirm that a matching `LICENSE` file is present and approved
before redistributing the repository or relying on that declaration as
the final legal license.

## Acknowledgements

Pacotta is built with the Laravel, React, Inertia.js, TypeScript, and
Tailwind CSS ecosystems. See `composer.json` and `package.json` for
dependency details and their respective licenses.

Thanks to the project contributors, reviewers, and Pacotta team for
product requirements, design feedback, implementation, and testing.

## Author and Project

**Project:** Pacotta Roti\
**Repository:**
[pacotta-roti/pacotta](https://github.com/pacotta-roti/pacotta)

For project questions, feature requests, or bug reports, use the
repository issue tracker or the communication channel agreed by the
project maintainers.
