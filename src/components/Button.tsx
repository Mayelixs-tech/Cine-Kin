import { forwardRef } from "react";
import { FiLoader } from "react-icons/fi";
import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08080A] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-[#E5A93C] text-[#08080A] hover:bg-[#F2C265] active:bg-[#D49526] shadow-[0_6px_22px_rgba(229,169,60,0.22)]",
        secondary:
          "bg-white/[0.05] text-[#F6F4EF]/85 border border-white/[0.12] hover:bg-white/[0.10] hover:border-[#E5A93C]/35 hover:text-[#F6F4EF]",
        outline:
          "border border-[#E5A93C]/40 text-[#E5A93C] hover:bg-[#E5A93C]/10 hover:border-[#E5A93C]/70",
        ghost:
          "text-[#F6F4EF]/65 hover:text-[#F6F4EF] hover:bg-white/[0.05]",
        danger:
          "bg-red-500/10 text-red-400 border border-red-500/25 hover:bg-red-500/20",
      },
      size: {
        sm: "px-4 py-2.5 text-xs",
        md: "px-6 py-3.5 text-sm",
        lg: "px-8 py-4 text-base",
      },
      fullWidth: {
        true: "w-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  loadingText?: string;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, isLoading, loadingText, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, fullWidth, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <FiLoader className="w-4 h-4 animate-spin" />}
        {isLoading && loadingText ? loadingText : children}
      </button>
    );
  }
);

Button.displayName = "Button";

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };
