import type { Auth } from '@/types/auth';
import type { CartItem } from '@/types/cart';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            appUrl: string;
            auth: Auth;
            cartItems: CartItem[];
            cartItemCount: number;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
