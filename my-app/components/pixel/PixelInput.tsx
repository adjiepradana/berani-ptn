import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function PixelInput({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`font-body w-full border-2 border-[#102542] bg-white px-3 py-2.5 text-sm text-[#102542] shadow-[2px_2px_0px_#102542] placeholder:text-[#102542]/45 focus:bg-[#F5FDFF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF] ${className}`}
      {...props}
    />
  );
}

export function PixelSelect({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`font-body w-full border-2 border-[#102542] bg-white px-3 py-2.5 text-sm text-[#102542] shadow-[2px_2px_0px_#102542] focus:bg-[#F5FDFF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF] ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function PixelTextarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`font-body w-full border-2 border-[#102542] bg-white px-3 py-2.5 text-sm text-[#102542] shadow-[2px_2px_0px_#102542] placeholder:text-[#102542]/45 focus:bg-[#F5FDFF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF] ${className}`}
      {...props}
    />
  );
}
