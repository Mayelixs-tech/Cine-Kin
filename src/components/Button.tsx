import { forwardRef } from "react";
import { FiLoader } from "react-icons/fi";
import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8AA6E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0B0D] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-white text-[#0A0B0D] hover:bg-[#ECECE8] active:bg-[#DFDFDA] shadow-sm",
        olive:
          "bg-[#687959] text-white hover:bg-[#768966] active:bg-[#5B6B4D]",
        secondary:
          "bg-white/[0.05] text-[#F5F5F3]/85 border border-white/[0.12] hover:bg-white/[0.10] hover:border-[#C8AA6E]/35 hover:text-white",
        outline:
          "border border-[#C8AA6E]/35 text-[#C8AA6E] hover:bg-[#C8AA6E]/10 hover:border-[#C8AA6E]/60",
        ghost:
          "text-[#F5F5F3]/65 hover:text-white hover:bg-white/[0.05]",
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
