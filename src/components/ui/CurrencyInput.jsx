import React, { useState, useEffect, useId } from 'react';
import { formatCurrency, unformatCurrency } from '../../utils/formatters';

const CurrencyInput = ({
    label,
    value,
    onChange,
    placeholder,
    className = "",
    inputClassName = "",
    error = "",
    allowNegative = false,
    id,
    ...props
}) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;

    const [displayValue, setDisplayValue] = useState("");
    const [isFocused, setIsFocused] = useState(false);

    useEffect(() => {
        if (!isFocused) {
            if (value === "-" || value === "" || value === null || value === undefined) {
                setDisplayValue("");
            } else {
                setDisplayValue(formatCurrency(value));
            }
        } else {
            setDisplayValue(value !== undefined && value !== null ? String(value) : "");
        }
    }, [value, isFocused]);

    const handleFocus = (e) => {
        setIsFocused(true);
        if (props.onFocus) props.onFocus(e);
    };

    const handleBlur = (e) => {
        setIsFocused(false);
        if (props.onBlur) props.onBlur(e);
    };

    const handleChange = (e) => {
        const unformatted = unformatCurrency(e.target.value);

        if (allowNegative && unformatted === "-") {
            setDisplayValue("-");
            if (onChange) {
                onChange({
                    ...e,
                    target: {
                        ...e.target,
                        name: props.name,
                        value: "-",
                    }
                });
            }
            return;
        }

        if (!allowNegative && String(unformatted).startsWith("-")) {
            return;
        }

        if (unformatted && isNaN(Number(unformatted))) {
            return;
        }

        setDisplayValue(unformatted);

        if (onChange) {
            onChange({
                ...e,
                target: {
                    ...e.target,
                    name: props.name,
                    value: unformatted,
                }
            });
        }
    };

    return (
        <div className={`form-group ${className}`}>
            {label && (
                <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {label}
                </label>
            )}
            <input
                id={inputId}
                type="text"
                inputMode={allowNegative ? "text" : "numeric"}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? errorId : undefined}
                className={`w-full min-h-[44px] px-3.5 py-2.5 border rounded-xl text-sm text-slate-900 bg-white tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-light/25 focus:border-primary-light disabled:bg-slate-100 disabled:text-slate-500 transition-colors ${error ? "border-red-400 focus:ring-red-200 focus:border-red-500" : "border-slate-300"} ${inputClassName}`}
                value={displayValue}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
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

export default CurrencyInput;
