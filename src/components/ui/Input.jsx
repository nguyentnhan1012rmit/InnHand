import React from 'react';

const Input = ({
    label,
    type = "text",
    value,
    onChange,
    placeholder,
    className = "",
    error = "",
    ...props
}) => {
    return (
        <div className={`form-group ${className}`}>
            {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
            <input
                type={type}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors ${error ? "border-red-300 focus:ring-red-200" : "border-gray-300"
                    }`}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                {...props}
            />
            {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
        </div>
    );
};

export default Input;
