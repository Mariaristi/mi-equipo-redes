import { useId } from "react";
// Una cinta de seda que escribe la "m" de mi equipo.
export function Marca({ tam = 30 }: { tam?: number }) {
  const id = useId();
  return (
    <svg width={tam} height={tam} viewBox="0 0 40 40" aria-hidden="true" className="flex-none">
      <defs><linearGradient id={id} x1="4" y1="34" x2="36" y2="8" gradientUnits="userSpaceOnUse"><stop stopColor="#dba9b1" /><stop offset=".45" stopColor="#99344f" /><stop offset="1" stopColor="#5b1227" /></linearGradient></defs>
      <path d="M6 31V17.500a7 7 0 0 1 14 0V24" fill="none" stroke={`url(#${id})`} strokeWidth="6.200" strokeLinecap="round" />
      <path d="M20 24v-6.500a7 7 0 0 1 14 0V31" fill="none" stroke={`url(#${id})`} strokeWidth="6.200" strokeLinecap="round" />
    </svg>
  );
}
