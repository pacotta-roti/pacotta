/**
 * URL halaman lacak pesanan. Sertakan nomor pesanan agar halaman menyorot
 * pesanan yang baru dibuat, bukan pesanan lama.
 */
export function buildTrackingUrl(nomorPesanan?: string | null): string {
    const nomor = nomorPesanan?.trim();

    return nomor
        ? `/lacak-pesanan?nomor_pesanan=${encodeURIComponent(nomor)}`
        : '/lacak-pesanan';
}
