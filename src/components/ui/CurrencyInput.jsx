import React, { useState, useEffect } from 'react';
import { formatCurrency, unformatCurrency } from '../../utils/formatters';

const CurrencyInput = ({
    label,
    value,
    onChange,
    placeholder,
    className = "",
    error = "",
    allowNegative = false,
    ...props
}) => {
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
            // When focused, display raw string to avoid cursor jumping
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
        // Strip out any accidental commas typed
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

        // Prevent typing alphabetic characters
        if (unformatted && isNaN(Number(unformatted))) {
            return;
        }

        setDisplayValue(unformatted);

        if (onChange) {
            // Create synthetic event-like object to pass to parent
            const syntheticEvent = {
                ...e,
                target: {
                    ...e.target,
                    name: props.name,
                    value: unformatted,
                }
            };
            onChange(syntheticEvent);
        }
    };

    return (
        <div className={`form-group ${className}`}>
            {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
            <input
                type="text"
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${error ? "border-red-300 focus:ring-red-200" : "border-gray-300"
                    }`}
                value={displayValue}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                placeholder={placeholder}
                {...props}
            />
            {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
        </div>
    );
};

export default CurrencyInput;
