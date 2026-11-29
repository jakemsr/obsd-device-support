import { ReactEventHandler } from "react";


export const LoadingSpinner = () => {
  return (
    <div className="inline-block mr-2 h-6 w-6 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"></div>
  )  
}

interface ButtonProps {
  onClick?: ReactEventHandler;
  disabled?: boolean;
  type?: "button" | "submit" | "reset"; 
  children: React.ReactNode;
}

export const Button = ({ onClick, children, disabled, type }: ButtonProps) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      type={type}
      className="flex items-center justify-center text-sm sm:text-base px-2 py-1 bg-blue-500 text-white rounded hover:scale-105 transition-transform duration-200"
    >
      {children}
    </button>
  )
}

interface LinkButtonProps {
  children?: React.ReactNode;
}

export const LinkButton = ({ children }: LinkButtonProps) => {
  return (
    <div
      className="flex items-center justify-center text-sm sm:text-base p-2 bg-blue-500 text-white rounded hover:scale-105 transition-transform duration-200"
    >
      {children}
    </div>
  )
}
