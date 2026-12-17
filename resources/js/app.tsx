import { createInertiaApp } from '@inertiajs/react';
import {
    AppErrorBoundary,
    AppErrorFeedback,
} from '@/components/errors/AppErrorShell';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    progress: {
        color: '#4B5563',
    },
    withApp: (app) => (
        <AppErrorBoundary>
            <AppErrorFeedback>{app}</AppErrorFeedback>
        </AppErrorBoundary>
    ),
});
