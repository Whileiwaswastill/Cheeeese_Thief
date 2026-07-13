import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-bold text-mouse-600 mb-1 ml-1">
          {label}
        </label>
      )}
      <input className={`input-cheese ${error ? 'border-thief-500 focus:border-thief-500 focus:ring-thief-200' : ''} ${className}`} {...props} />
      {error && (
        <p className="text-thief-500 text-sm mt-1 ml-1 font-semibold">{error}</p>
      )}
    </div>
  );
}
