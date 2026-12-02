import React, { useId } from 'react';

const Input = ({
    label,
    type = "text",
    value,
    onChange,
    placeholder,
    className = "",
    inputClassName = "",
    error = "",
    id,
    ...props
}) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const isNumeric = type === "number";

    return (
        <div className={`form-group ${className}`}>
            {label && (
                <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {label}
                </label>
            )}
            <input
                id={inputId}
                type={type}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? errorId : undefined}
                className={`w-full min-h-[44px] px-3.5 py-2.5 border rounded-xl text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-light/25 focus:border-primary-light disabled:bg-slate-100 disabled:text-slate-500 transition-colors ${isNumeric ? "tabular-nums" : ""} ${error ? "border-red-400 focus:ring-red-200 focus:border-red-500" : "border-slate-300"} ${inputClassName}`}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                {...props}
            />
            {error && (
                <span id={errorId} role="alert" className="block text-xs text-red-600 mt-1 font-medium">
                    {error}
                </span>
            )}
        </div>
    );
};

export default Input;
