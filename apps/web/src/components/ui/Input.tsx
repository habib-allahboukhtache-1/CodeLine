import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  isValid?: boolean;
}

export function Input({ label, error, isValid, className = '', ...props }: InputProps) {
  const isError = !!error;
  
  const baseInputStyles = "w-full bg-transparent border-b-2 py-2 px-1 font-sans text-ink-black placeholder:text-gray-400 outline-none transition-colors duration-200";
  
  let stateStyles = "border-gray-300 focus:border-ink-black";
  if (isError) {
    stateStyles = "border-stamp-red bg-stamp-red-error/30 text-stamp-red";
  } else if (isValid) {
    stateStyles = "border-stamp-green focus:border-stamp-green";
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label className="text-sm font-sans font-medium text-ink-black flex justify-between">
          {label}
        </label>
      )}
      <div className="relative">
        <input 
          className={`${baseInputStyles} ${stateStyles}`}
          {...props}
        />
        {isValid && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-stamp-green font-bold">
            ✓
          </span>
        )}
      </div>
      {error && (
        <span className="text-xs text-stamp-red font-medium flex items-center gap-1 mt-1">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
          {error}
        </span>
      )}
    </div>
  );
}
