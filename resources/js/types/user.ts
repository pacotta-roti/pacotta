export type User = {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: 'customer' | 'admin';
    avatar?: string;
};
