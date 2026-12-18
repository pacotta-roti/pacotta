import { X } from 'lucide-react';
import React from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';

const TUTORIAL_VIDEO_SRC = '/videos/tutorial_pesan_kue_pacotta.mp4';

export interface OrderingTutorialModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function OrderingTutorialModal({
    isOpen,
    onClose,
}: OrderingTutorialModalProps) {
    return (
        <PopupDialog
            isOpen={isOpen}
            onClose={onClose}
            labelledBy="ordering-tutorial-modal-title"
            maxWidthClassName="max-w-[720px]"
        >
            <div className="rounded-[24px] border border-[#F5E3EA] bg-white p-5 shadow-xl sm:p-6">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id="ordering-tutorial-modal-title"
                            className="text-xl leading-snug font-bold text-[#1E1E1E]"
                        >
                            Tutorial pesan kue
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-[#7A7275]">
                            Tonton langkah-langkah memilih kue dan
                            mengustomisasinya sebelum masuk keranjang.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup tutorial"
                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#F3DCE4] bg-white text-[#7A7275] transition-colors hover:border-[#D91B5C] hover:text-[#D91B5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91B5C]"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>

                <video
                    className="mt-4 aspect-video w-full rounded-2xl bg-black"
                    src={TUTORIAL_VIDEO_SRC}
                    controls
                    playsInline
                    preload="metadata"
                >
                    Browser Anda tidak mendukung pemutaran video.
                </video>
            </div>
        </PopupDialog>
    );
}
