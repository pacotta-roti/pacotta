<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>{{ $title }} - Pacotta</title>
        <style>
            :root { color-scheme: light; }
            * { box-sizing: border-box; }
            body {
                margin: 0;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 1rem;
                background: #fff9fb;
                color: #1e1e1e;
                font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
            }
            .card {
                width: 100%;
                max-width: 28rem;
                border: 1px solid #f5e3ea;
                border-radius: 24px;
                background: #fff;
                padding: 2rem;
                text-align: center;
                box-shadow: 0 20px 45px rgba(217, 27, 92, 0.08);
            }
            .brand {
                margin: 0;
                font-size: 10px;
                font-weight: 700;
                letter-spacing: 0.1em;
                text-transform: uppercase;
                color: #d91b5c;
            }
            .code {
                margin: 1rem 0 0;
                font-size: 3.5rem;
                font-weight: 700;
                line-height: 1;
                color: #f3c9d8;
            }
            h1 { margin: 0.75rem 0 0; font-size: 1.5rem; }
            p.message {
                margin: 0.5rem 0 0;
                font-size: 0.875rem;
                line-height: 1.6;
                color: #52524e;
            }
            .actions {
                margin-top: 1.5rem;
                display: grid;
                gap: 0.75rem;
                grid-template-columns: 1fr 1fr;
            }
            .actions a, .actions button {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                border-radius: 0.75rem;
                padding: 0.75rem 1rem;
                font-size: 0.75rem;
                font-weight: 600;
                text-decoration: none;
                cursor: pointer;
            }
            .primary {
                border: 0;
                background: #d91b5c;
                color: #fff;
            }
            .primary:hover { background: #be164f; }
            .secondary {
                border: 1px solid #f3dce4;
                background: #fff;
                color: #d91b5c;
            }
            .secondary:hover { background: #fdf2f5; }
        </style>
    </head>
    <body>
        <main class="card">
            <p class="brand">Pacotta</p>
            <p class="code">{{ $code }}</p>
            <h1>{{ $title }}</h1>
            <p class="message">{{ $message }}</p>

            <div class="actions">
                @if ($reload ?? false)
                    <button type="button" class="primary" onclick="window.location.reload()">
                        Coba lagi
                    </button>
                @else
                    <a class="primary" href="{{ $actionUrl ?? '/' }}">
                        {{ $actionLabel ?? 'Kembali ke beranda' }}
                    </a>
                @endif
                <a class="secondary" href="/">Beranda</a>
            </div>
        </main>
    </body>
</html>
