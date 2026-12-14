
"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidth?: string;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}: ModalProps) {

//   useEffect(() => {
//     if (!isOpen) return;

//     const handleEscape = (event: KeyboardEvent) => {
//       if (event.key === "Escape") {
//         onClose();
//       }
//     };
//     document.addEventListener("keydown", handleEscape);
//     document.body.style.overflow = "hidden";

//     return () => {
//       document.removeEventListener("keydown", handleEscape);
//       document.body.style.overflow = "";
//     };
//   }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    //   onMouseDown={(e) => {
    //     if (e.target === e.currentTarget) onClose();
    //   }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`w-full ${maxWidth} rounded-xl border border-[#EAEAEA] bg-white shadow-xl`}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#EEEEEE] px-5 py-4">
          <div>
            <h2
              id="modal-title"
              className="text-base font-semibold text-[#111111]"
            >
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-xs text-[#777777]">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-[#777777] hover:bg-[#F2F2F2] hover:text-black"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="px-5 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}
