export type Product = {
    id: string;
    name: string;
    description: string;
    price: number;
    image: string;
    category: string;
    customizable: boolean;
    options?: ProductOption[];
};

export type AdditionalOption = {
    id: string;
    code: string;
    label: string;
    price: number;
    description?: string;
};

export type CatalogProduct = Product & {
    available: boolean;
    additionalItems?: AdditionalOption[];
    sizeSpec?: string;
    detailedDescription?: string;
};

export type ProductOption = {
    id: string;
    name: string;
    type: "select" | "checkbox" | "radio";
    required: boolean;
    values: ProductOptionValue[];
    priceAdjustment: number;
};

export type ProductOptionValue = {
    id: string;
    label: string;
    priceAdjustment: number;
};
