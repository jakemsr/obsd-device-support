import { ReactEventHandler } from "react";


export const LoadingSpinner = () => {
  return (
    <span aria-hidden="true" className="mr-2 inline-block h-6 w-6 rounded-full border-4 border-gray-200 border-t-transparent motion-safe:animate-spin" />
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
      className="flex min-h-9 items-center justify-center rounded bg-blue-700 px-2 py-1 text-sm text-white hover:bg-blue-800 sm:text-base"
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
      className="flex min-h-9 items-center justify-center wrap-anywhere rounded bg-blue-700 p-2 text-sm text-white hover:bg-blue-800 sm:text-base"
    >
      {children}
    </div>
  )
}
