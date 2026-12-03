// js/pages/admin/kelola-menu.tsx
import { Head } from "@inertiajs/react";
import { Check, ChevronDown, ChevronUp, Search } from "lucide-react";
import React, { useMemo, useRef, useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { DeleteMenuModal } from "@/components/popups/DeleteMenuModal";
import {
    ADMIN_MENU_CATEGORIES,
    formatRpNoSpace,
    initialAdminMenus,
    type AdminMenuCategory,
    type AdminMenuItem,
} from "@/data/adminDummy";

type EditorMode = "closed" | "add" | "edit";

interface MenuFormState {
    name: string;
    description: string;
    priceInput: string;
    category: AdminMenuCategory;
    image: string;
}

const EMPTY_FORM: MenuFormState = {
    name: "",
    description: "",
    priceInput: "0",
    category: "Basque Burnt Cheesake",
    image: "/images/strawberry-shortcake.png",
};

export default function KelolaMenu() {
    const [menus, setMenus] = useState<AdminMenuItem[]>(initialAdminMenus);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategoryFilter, setSelectedCategoryFilter] =
        useState<string>("Semua kategori");
    const [activeTab, setActiveTab] = useState<"all" | "archived">("all");

    const [editorMode, setEditorMode] = useState<EditorMode>("closed");
    const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
    const [form, setForm] = useState<MenuFormState>(EMPTY_FORM);
    const [isFormCategoryOpen, setIsFormCategoryOpen] = useState(true);
    const [formError, setFormError] = useState<string | null>(null);

    const [menuToDelete, setMenuToDelete] = useState<AdminMenuItem | null>(
        null,
    );
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const showToast = (message: string) => {
        setToastMessage(message);
        window.setTimeout(() => {
            setToastMessage((prev) => (prev === message ? null : prev));
        }, 3200);
    };

    const archivedCount = useMemo(
        () => menus.filter((m) => m.isArchived).length,
        [menus],
    );

    const recommendedCount = useMemo(
        () => menus.filter((m) => m.isRecommended).length,
        [menus],
    );

    const filterCategoryOptions = useMemo(() => {
        const set = new Set<string>(["Cheesecake", "Roll", "Mini"]);
        menus.forEach((m) => set.add(m.category));
        return Array.from(set);
    }, [menus]);

    const visibleMenus = useMemo(() => {
        return menus.filter((menu) => {
            if (activeTab === "archived" && !menu.isArchived) return false;

            if (
                selectedCategoryFilter !== "Semua kategori" &&
                menu.category !== selectedCategoryFilter
            ) {
                return false;
            }

            const q = searchQuery.trim().toLowerCase();
            if (q && !menu.name.toLowerCase().includes(q)) return false;

            return true;
        });
    }, [menus, activeTab, selectedCategoryFilter, searchQuery]);

    const openAddPanel = () => {
        setEditorMode("add");
        setEditingMenuId(null);
        setForm(EMPTY_FORM);
        setIsFormCategoryOpen(true);
        setFormError(null);
    };

    const openEditPanel = (menu: AdminMenuItem) => {
        setEditorMode("edit");
        setEditingMenuId(menu.id);
        setForm({
            name: menu.name,
            description: menu.description,
            priceInput: new Intl.NumberFormat("id-ID").format(menu.price),
            category: menu.category,
            image: menu.image,
        });
        setIsFormCategoryOpen(true);
        setFormError(null);
    };

    const closeEditorPanel = () => {
        setEditorMode("closed");
        setEditingMenuId(null);
        setFormError(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!["image/jpeg", "image/png"].includes(file.type)) {
            setFormError("Format foto harus JPG atau PNG.");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setFormError("Ukuran foto maksimal 5 MB.");
            return;
        }

        setFormError(null);
        const objectUrl = URL.createObjectURL(file);
        setForm((prev) => ({ ...prev, image: objectUrl }));
    };

    const parsePrice = (raw: string): number => {
        const digits = raw.replace(/\D/g, "");
        return digits ? Number.parseInt(digits, 10) : 0;
    };

    const handleSaveMenu = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmedName = form.name.trim();
        if (!trimmedName) {
            setFormError("Nama menu wajib diisi.");
            return;
        }

        const price = parsePrice(form.priceInput);
        setFormError(null);

        if (editorMode === "add") {
            const newMenu: AdminMenuItem = {
                id: `menu-${Date.now()}`,
                name: trimmedName,
                category: form.category,
                price,
                description: form.description.trim(),
                image: form.image || "/images/strawberry-shortcake.png",
                isArchived: false,
                isRecommended: true,
            };
            setMenus((prev) => [newMenu, ...prev]);
            setEditorMode("closed");
            showToast(`Menu "${trimmedName}" ditambahkan ke daftar.`);
            return;
        }

        if (editorMode === "edit" && editingMenuId) {
            setMenus((prev) =>
                prev.map((item) =>
                    item.id === editingMenuId
                        ? {
                              ...item,
                              name: trimmedName,
                              category: form.category,
                              price,
                              description: form.description.trim(),
                              image: form.image,
                          }
                        : item,
                ),
            );
            setEditorMode("closed");
            setEditingMenuId(null);
            showToast(`Perubahan pada "${trimmedName}" disimpan.`);
        }
    };

    const handleToggleArchive = (menuId: string) => {
        let targetName = "";
        let nextArchived = false;

        setMenus((prev) =>
            prev.map((item) => {
                if (item.id !== menuId) return item;
                targetName = item.name;
                nextArchived = !item.isArchived;
                return { ...item, isArchived: nextArchived };
            }),
        );

        if (targetName) {
            showToast(
                nextArchived
                    ? `"${targetName}" dipindahkan ke Arsip.`
                    : `"${targetName}" dipulihkan ke menu aktif.`,
            );
        }
    };

    const handleDeleteConfirmed = (menuId: string) => {
        const target = menus.find((m) => m.id === menuId);
        setMenus((prev) => prev.filter((m) => m.id !== menuId));
        if (editingMenuId === menuId) {
            setEditorMode("closed");
            setEditingMenuId(null);
        }
        setMenuToDelete(null);
        if (target) {
            showToast(`Menu "${target.name}" telah dihapus.`);
        }
    };

    const isEditorOpen = editorMode !== "closed";
    const editorTitle =
        editorMode === "edit"
            ? form.name.trim() || "Ubah menu"
            : "Tambah menu baru";

    return (
        <AdminLayout activeSection="kelola-menu">
            <Head title="Kelola Menu — pacotta" />

            {toastMessage && (
                <div className="mb-4 rounded-2xl border border-[#F3DCE4] bg-[#FDF2F5] px-4 py-3 text-xs font-medium text-[#D91B5C]">
                    {toastMessage}
                </div>
            )}

            {/* Top Header */}
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                    <p className="text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase">
                        MENU / KELOLA MENU
                    </p>
                    <h1 className="mt-2 text-[28px] leading-tight font-bold tracking-tight text-[#1E1E1E] sm:text-[32px]">
                        Racik menu, hadirkan cerita manis.
                    </h1>
                    <p className="mt-1 text-xs text-[#7A7275] sm:text-sm">
                        Atur koleksi menu, kategori, dan rekomendasi untuk
                        pelanggan Pacotta.
                    </p>
                </div>

                <span className="text-xs text-[#9A9A9A]">24 November 2026</span>
            </div>

            {/* KPI Summary Cards */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
                <div className="flex items-baseline justify-between rounded-[20px] border border-[#F5ECEF] bg-white px-5 py-4">
                    <div>
                        <p className="text-xs font-medium text-[#6E6A6C]">
                            Total menu
                        </p>
                        <p className="mt-2 text-[28px] leading-none font-bold text-[#1E1E1E]">
                            {menus.length}
                        </p>
                    </div>
                    <span className="text-[11px] text-[#8A8A8E]">
                        Semua kreasi Pacotta
                    </span>
                </div>

                <div className="flex items-baseline justify-between rounded-[20px] border border-[#F5ECEF] bg-white px-5 py-4">
                    <div>
                        <p className="text-xs font-medium text-[#6E6A6C]">
                            Rekomendasi
                        </p>
                        <p className="mt-2 text-[28px] leading-none font-bold text-[#1E1E1E]">
                            {recommendedCount}
                        </p>
                    </div>
                    <span className="text-[11px] font-medium text-[#D91B5C]">
                        Ditampilkan di etalase
                    </span>
                </div>

                <div className="flex items-baseline justify-between rounded-[20px] border border-[#F5ECEF] bg-white px-5 py-4">
                    <div>
                        <p className="text-xs font-medium text-[#6E6A6C]">
                            Kategori
                        </p>
                        <p className="mt-2 text-[28px] leading-none font-bold text-[#1E1E1E]">
                            3
                        </p>
                    </div>
                    <span className="text-[11px] text-[#8A8A8E]">
                        Cheesecake, Roll, Mini
                    </span>
                </div>
            </div>

            {/* Split Grid: Daftar Menu + Form Panel (Saat Tambah / Ubah Aktif) */}
            <div
                className={`mt-7 grid grid-cols-1 items-start gap-6 ${
                    isEditorOpen ? "xl:grid-cols-12" : ""
                }`}
            >
                {/* Kolom Kiri / Utama: Daftar Menu */}
                <section className={isEditorOpen ? "xl:col-span-7" : ""}>
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-xl font-bold text-[#1E1E1E]">
                            Daftar menu
                        </h2>

                        <button
                            type="button"
                            onClick={openAddPanel}
                            className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                                editorMode === "add"
                                    ? "bg-[#D91B5C] text-white hover:bg-[#BE164F]"
                                    : "border border-[#EFE6E9] bg-white text-[#1E1E1E] hover:bg-[#FDF2F5]"
                            }`}
                        >
                            + Tambah menu
                        </button>
                    </div>

                    {/* Search & Category Filter */}
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#A39B9E]" />
                            <input
                                type="text"
                                placeholder="Cari nama menu..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-xl border border-[#F5ECEF] bg-white py-3 pr-4 pl-10 text-xs text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                            />
                        </div>

                        <div className="relative sm:w-[210px] sm:shrink-0">
                            <select
                                aria-label="Filter kategori menu"
                                value={selectedCategoryFilter}
                                onChange={(e) =>
                                    setSelectedCategoryFilter(e.target.value)
                                }
                                className="w-full appearance-none rounded-xl border border-[#F5ECEF] bg-white px-4 py-3 pr-9 text-xs text-[#524E50] focus:border-[#D91B5C] focus:outline-none"
                            >
                                <option value="Semua kategori">
                                    Semua kategori
                                </option>
                                {filterCategoryOptions.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8E]" />
                        </div>
                    </div>

                    {/* Tabs: Semua menu / Arsip */}
                    <div className="mt-4 flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab("all")}
                            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                                activeTab === "all"
                                    ? "bg-[#FDF2F5] text-[#D91B5C]"
                                    : "bg-white text-[#7A7275] hover:text-[#1E1E1E]"
                            }`}
                        >
                            Semua menu ({menus.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("archived")}
                            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                                activeTab === "archived"
                                    ? "bg-[#FDF2F5] text-[#D91B5C]"
                                    : "bg-white text-[#7A7275] hover:text-[#1E1E1E]"
                            }`}
                        >
                            Arsip ({archivedCount})
                        </button>
                    </div>

                    {/* Grid Kartu Menu */}
                    <div
                        className={`mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                            isEditorOpen ? "lg:grid-cols-2" : "lg:grid-cols-3"
                        }`}
                    >
                        {visibleMenus.map((menu) => {
                            const isEditingThis =
                                editorMode === "edit" &&
                                editingMenuId === menu.id;

                            return (
                                <article
                                    key={menu.id}
                                    className={`overflow-hidden rounded-[20px] border bg-white transition-all ${
                                        isEditingThis
                                            ? "border-[#D91B5C] ring-2 ring-[#D91B5C]/20"
                                            : "border-[#F5ECEF]"
                                    }`}
                                >
                                    <div className="relative h-44 w-full overflow-hidden bg-[#F7EFF1]">
                                        <img
                                            src={menu.image}
                                            alt={menu.name}
                                            className="h-full w-full object-cover"
                                        />
                                        {menu.isArchived && (
                                            <span className="absolute top-3 left-3 rounded-lg border border-[#EFE6E9] bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#524E50] shadow-2xs">
                                                Diarsipkan
                                            </span>
                                        )}
                                    </div>

                                    <div className="p-4">
                                        <p className="text-[11px] text-[#9A9A9A]">
                                            {menu.category}
                                        </p>
                                        <h3 className="mt-1 text-base font-bold text-[#1E1E1E]">
                                            {menu.name}
                                        </h3>
                                        <p className="mt-1 text-xs font-semibold text-[#D91B5C]">
                                            {formatRpNoSpace(menu.price)}
                                        </p>

                                        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEditPanel(menu)
                                                    }
                                                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                                        isEditingThis
                                                            ? "border-[#D91B5C] bg-[#FDF2F5] text-[#D91B5C]"
                                                            : "border-[#F3DCE4] bg-white text-[#D91B5C] hover:bg-[#FDF2F5]"
                                                    }`}
                                                >
                                                    Ubah
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleToggleArchive(
                                                            menu.id,
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#6E6A6C] transition-colors hover:bg-[#FAF6F7] hover:text-[#1E1E1E]"
                                                >
                                                    {menu.isArchived
                                                        ? "Pulihkan"
                                                        : "Arsipkan"}
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setMenuToDelete(menu)
                                                }
                                                className="cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {/* Footer Info */}
                    <div className="mt-6 flex items-center justify-between text-xs text-[#9A9A9A]">
                        <span>
                            Menampilkan {visibleMenus.length} dari{" "}
                            {menus.length} menu
                        </span>
                        <span>1 halaman</span>
                    </div>
                </section>

                {/* Kolom Kanan: Panel Form Tambah / Ubah Menu */}
                {isEditorOpen && (
                    <aside className="rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xs xl:sticky xl:top-22 xl:col-span-5">
                        <h2 className="text-xl font-bold text-[#1E1E1E]">
                            {editorTitle}
                        </h2>
                        <p className="mt-1 text-xs text-[#8A8A8E]">
                            Lengkapi detail untuk menambah kreasi baru.
                        </p>

                        <form
                            onSubmit={handleSaveMenu}
                            className="mt-5 space-y-4"
                        >
                            {/* Foto Menu */}
                            <div>
                                <p className="text-xs font-semibold text-[#1E1E1E]">
                                    Foto menu
                                </p>
                                <p className="mt-1 text-xs font-semibold text-[#1E1E1E]">
                                    Tampilkan menu terbaikmu
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#8A8A8E]">
                                    JPG atau PNG · Maksimal 5 MB
                                </p>

                                {editorMode === "edit" && form.image && (
                                    <div className="mt-3 overflow-hidden rounded-2xl border border-[#F5ECEF] bg-[#F7EFF1]">
                                        <img
                                            src={form.image}
                                            alt={form.name || "Preview menu"}
                                            className="h-36 w-full object-cover"
                                        />
                                    </div>
                                )}

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="mt-3 cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                                >
                                    Pilih foto
                                </button>
                            </div>

                            {/* Nama Menu */}
                            <div>
                                <label
                                    htmlFor="menu-name-input"
                                    className="mb-1.5 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    Nama menu
                                </label>
                                <input
                                    id="menu-name-input"
                                    type="text"
                                    placeholder="Contoh: Strawberry Cheesecake"
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            name: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-xl border border-[#EFE6E9] bg-white px-3.5 py-2.5 text-xs text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                                />
                            </div>

                            {/* Deskripsi */}
                            <div>
                                <label
                                    htmlFor="menu-description-input"
                                    className="mb-1.5 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    Deskripsi
                                </label>
                                <textarea
                                    id="menu-description-input"
                                    rows={3}
                                    maxLength={200}
                                    placeholder="Ceritakan rasa, ukuran, dan keistimewaan menu..."
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            description: e.target.value,
                                        }))
                                    }
                                    className="w-full resize-none rounded-xl border border-[#EFE6E9] bg-white p-3.5 text-xs text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                                />
                                <p className="mt-1 text-[11px] text-[#9A9A9A]">
                                    {form.description.length}/200 karakter
                                </p>
                            </div>

                            {/* Harga */}
                            <div>
                                <label
                                    htmlFor="menu-price-input"
                                    className="mb-1.5 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    Harga
                                </label>
                                <div className="flex items-center gap-3 rounded-xl border border-[#EFE6E9] bg-white px-3.5 py-2.5">
                                    <span className="text-xs font-medium text-[#8A8A8E]">
                                        Rp
                                    </span>
                                    <input
                                        id="menu-price-input"
                                        type="text"
                                        value={form.priceInput}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                priceInput: e.target.value,
                                            }))
                                        }
                                        onBlur={() => {
                                            const parsed = parsePrice(
                                                form.priceInput,
                                            );
                                            setForm((prev) => ({
                                                ...prev,
                                                priceInput:
                                                    new Intl.NumberFormat(
                                                        "id-ID",
                                                    ).format(parsed),
                                            }));
                                        }}
                                        className="w-full bg-transparent text-xs font-medium text-[#1E1E1E] focus:outline-none"
                                    />
                                </div>
                            </div>

                            {/* Dropdown Kategori */}
                            <div>
                                <label
                                    htmlFor="menu-category-trigger"
                                    className="mb-1.5 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    Kategori
                                </label>

                                <button
                                    id="menu-category-trigger"
                                    type="button"
                                    onClick={() =>
                                        setIsFormCategoryOpen((prev) => !prev)
                                    }
                                    className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#F3DCE4] bg-white px-3.5 py-2.5 text-xs text-[#1E1E1E]"
                                >
                                    <span>{form.category}</span>
                                    {isFormCategoryOpen ? (
                                        <ChevronUp className="h-4 w-4 text-[#8A8A8E]" />
                                    ) : (
                                        <ChevronDown className="h-4 w-4 text-[#8A8A8E]" />
                                    )}
                                </button>

                                {isFormCategoryOpen && (
                                    <div className="mt-2 space-y-1 rounded-2xl border border-[#F5ECEF] bg-white p-1.5 shadow-sm">
                                        {ADMIN_MENU_CATEGORIES.map(
                                            (category) => {
                                                const selected =
                                                    form.category === category;
                                                return (
                                                    <button
                                                        key={category}
                                                        type="button"
                                                        onClick={() =>
                                                            setForm((prev) => ({
                                                                ...prev,
                                                                category,
                                                            }))
                                                        }
                                                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                                                            selected
                                                                ? "bg-[#FDF2F5] font-medium text-[#1E1E1E]"
                                                                : "text-[#6E6A6C] hover:bg-[#FAF6F7]"
                                                        }`}
                                                    >
                                                        <span>{category}</span>
                                                        {selected && (
                                                            <Check className="h-3.5 w-3.5 text-[#1E1E1E]" />
                                                        )}
                                                    </button>
                                                );
                                            },
                                        )}
                                    </div>
                                )}
                            </div>

                            {formError && (
                                <p className="text-xs font-medium text-[#D91B5C]">
                                    {formError}
                                </p>
                            )}

                            <p className="pt-1 text-[11px] text-[#9A9A9A]">
                                Menu baru akan tampil setelah disimpan.
                            </p>

                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={closeEditorPanel}
                                    className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-2.5 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="cursor-pointer rounded-xl bg-[#D91B5C] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                                >
                                    Simpan menu
                                </button>
                            </div>
                        </form>
                    </aside>
                )}
            </div>

            {/* Popup Konfirmasi Hapus */}
            <DeleteMenuModal
                menu={menuToDelete}
                onClose={() => setMenuToDelete(null)}
                onConfirm={handleDeleteConfirmed}
            />
        </AdminLayout>
    );
}
