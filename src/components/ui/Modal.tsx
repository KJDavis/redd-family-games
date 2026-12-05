import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full';
  closeOnOverlayClick?: boolean;
  /**
   * Below the md breakpoint, fill the whole viewport (no overlay padding,
   * no rounded corners) — for immersive content like the gallery lightbox.
   * Desktop keeps the standard centered-dialog behavior.
   */
  fullScreenOnMobile?: boolean;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

// Stack of currently-open modals so nested modals behave: only the top-most
// modal responds to Escape, and background scroll stays locked until the LAST
// modal closes (a nested dialog closing must not unlock the page behind its
// still-open parent).
const openModalStack: symbol[] = [];

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  maxWidth,
  closeOnOverlayClick = true,
  fullScreenOnMobile = false,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy
}) => {
  const modalRef = React.useRef<HTMLDivElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const mouseDownTargetRef = React.useRef<EventTarget | null>(null);
  const modalIdRef = React.useRef<symbol | null>(null);
  if (!modalIdRef.current) {
    modalIdRef.current = Symbol('modal');
  }
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const modalId = modalIdRef.current as symbol;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openModalStack[openModalStack.length - 1] === modalId) {
        onCloseRef.current();
      }
    };

    if (isOpen) {
      openModalStack.push(modalId);
      previousFocusRef.current = document.activeElement as HTMLElement;
      document.addEventListener('keydown', handleEscape);
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        if (modalRef.current) {
          modalRef.current.focus();
        }
      }, 0);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      const stackIndex = openModalStack.indexOf(modalId);
      if (stackIndex !== -1) {
        openModalStack.splice(stackIndex, 1);
      }
      if (openModalStack.length === 0) {
        document.documentElement.style.overflow = '';
        document.body.style.overflow = 'unset';
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizes: Record<string, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  const maxWidthClasses: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-full',
  };

  const sizeClass = maxWidth ? maxWidthClasses[maxWidth] : sizes[size];

  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    mouseDownTargetRef.current = event.target;
  };

  const handleMouseUp = (event: React.MouseEvent<HTMLDivElement>) => {
    if (closeOnOverlayClick &&
        event.target === event.currentTarget &&
        mouseDownTargetRef.current === event.target) {
      onClose();
    }
    mouseDownTargetRef.current = null;
  };

  // Portaled to <body>: a modal rendered deep in the tree (e.g. a confirm
  // dialog inside a tile's `absolute z-10` menu) would otherwise be trapped
  // by that ancestor's stacking context, letting sibling z-10 elements paint
  // over the z-50 overlay.
  return createPortal(
    <div
      className={clsx(
        'fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]',
        fullScreenOnMobile ? 'p-0 md:p-4' : 'p-4'
      )}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy || (title ? 'modal-title' : undefined)}
      aria-describedby={ariaDescribedBy}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={clsx(
          'relative w-full bg-white shadow-lg animate-slide-up focus:outline-none flex flex-col',
          fullScreenOnMobile
            ? 'h-[100dvh] max-h-[100dvh] rounded-none md:h-auto md:max-h-[90vh] md:rounded-lg'
            : 'rounded-lg max-h-[90vh]',
          sizeClass
        )}
      >
        {title && (
          <div className="flex items-center justify-between p-6 border-b border-border flex-shrink-0">
            <h2 id="modal-title" className="text-lg font-semibold text-text-primary">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="text-text-tertiary hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand rounded transition-colors p-1"
              aria-label="Close modal"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        )}
        <div className={clsx(
          'overflow-y-auto',
          title ? "p-6" : "p-0",
          fullScreenOnMobile && 'flex-1 min-h-0'
        )}>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export { Modal };
