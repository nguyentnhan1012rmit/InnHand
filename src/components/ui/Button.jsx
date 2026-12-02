import React from 'react';

const variants = {
    primary: "bg-primary hover:bg-primary-dark text-white shadow-xs",
    secondary: "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-xs",
    success: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs",
    danger: "bg-red-600 hover:bg-red-700 text-white shadow-xs",
    ghost: "text-slate-600 hover:text-slate-900 hover:bg-slate-100",
};

const Button = ({
    children,
    onClick,
    variant = 'primary',
    type = 'button',
    className = '',
    disabled = false,
    fullWidth = false,
    ...props
}) => {
    const baseStyle = "min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light";
    const wStyle = fullWidth ? "w-full" : "";
    const variantStyle = variants[variant] || variants.primary;
    const disabledStyle = disabled ? "opacity-50 cursor-not-allowed" : "";

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${baseStyle} ${variantStyle} ${wStyle} ${disabledStyle} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
};

export default Button;
