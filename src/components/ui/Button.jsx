import React from 'react';

const variants = {
    primary: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md",
    secondary: "bg-white hover:bg-gray-50 text-indigo-600 border border-indigo-200 shadow-sm",
    success: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md",
    danger: "bg-red-600 hover:bg-red-700 text-white shadow-md",
    ghost: "text-gray-500 hover:text-gray-700 hover:bg-gray-100",
};

const Button = ({
    children,
    onClick,
    variant = 'primary',
    type = 'button',
    className = '',
    disabled = false,
    fullWidth = false
}) => {
    const baseStyle = "px-4 py-2 rounded-lg font-medium transition duration-200 flex items-center justify-center gap-2";
    const wStyle = fullWidth ? "w-full" : "";
    const variantStyle = variants[variant] || variants.primary;
    const disabledStyle = disabled ? "opacity-50 cursor-not-allowed" : "";

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${baseStyle} ${variantStyle} ${wStyle} ${disabledStyle} ${className}`}
        >
            {children}
        </button>
    );
};

export default Button;
