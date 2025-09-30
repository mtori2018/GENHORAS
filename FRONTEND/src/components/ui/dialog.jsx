import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;

/* ⬇️ FIX: forwardRef para Overlay */
export const DialogOverlay = React.forwardRef(function DialogOverlay(
  { className = "", ...props },
  ref
) {
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      {...props}
      className={
        "fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out " +
        "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 " +
        className
      }
    />
  );
});

/* ⬇️ FIX: forwardRef para Content */
export const DialogContent = React.forwardRef(function DialogContent(
  { className = "", children, ...props },
  ref
) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        {...props}
        className={
          "fixed left-1/2 top-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 " +
          "gap-4 rounded-lg border bg-white p-6 shadow-lg " +
          "data-[state=open]:animate-in data-[state=open]:zoom-in-95 " +
          "data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 " +
          className
        }
      >
        {children}
        <DialogPrimitive.Close
          className="absolute right-4 top-4 inline-flex rounded p-1 opacity-70 transition hover:opacity-100 focus:outline-none"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});

export function DialogHeader({ className = "", ...props }) {
  return <div {...props} className={"flex flex-col gap-2 text-left " + className} />;
}

export function DialogFooter({ className = "", ...props }) {
  return <div {...props} className={"flex flex-col gap-2 sm:flex-row sm:justify-end " + className} />;
}

export function DialogTitle({ className = "", ...props }) {
  return (
    <DialogPrimitive.Title {...props} className={"text-lg font-semibold leading-none " + className} />
  );
}

export function DialogDescription({ className = "", ...props }) {
  return (
    <DialogPrimitive.Description {...props} className={"text-sm text-gray-500 " + className} />
  );
}