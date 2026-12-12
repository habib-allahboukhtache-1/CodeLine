import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: React.ReactNode;
}

export function Button({ variant = 'primary', children, className = '', ...props }: ButtonProps) {
  const baseStyles = 'px-6 py-2 uppercase font-sans font-medium tracking-wide transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ink-black focus-visible:ring-offset-2';
  
  const variants = {
    primary: 'bg-stamp-red text-white border-2 border-ink-black hover:bg-[#8f322b]',
    secondary: 'bg-transparent text-ink-black border-2 border-ink-black hover:bg-black/5',
    danger: 'bg-white text-stamp-red border-2 border-stamp-red hover:bg-stamp-red-error',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
