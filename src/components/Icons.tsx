import type { SVGProps } from 'react';

const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const BackIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M15 18l-6-6 6-6" /></svg>;
export const HomeIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
export const FridgeIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M5 10h14M9 6v2M9 13v3" /></svg>;
export const CheckCartIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M3 4h2l2.4 11h10.2L20 8H7" /><path d="M10 11l2 2 4-4" /><circle cx="9" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></svg>;
export const RecipeIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M8 7c0-1.5 1-2 1-3M12 7c0-1.5 1-2 1-3M16 7c0-1.5 1-2 1-3" /></svg>;
export const UserIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
export const CheckIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M5 12l5 5 9-10" /></svg>;
export const InfoIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} width={18} height={18} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>;
export const AlertIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} width={28} height={28} {...p}><path d="M12 3l10 18H2z" /><path d="M12 10v4M12 17h.01" /></svg>;
export const SearchIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} width={28} height={28} {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>;
export const BellIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>;
export const SmallSearchIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} width={18} height={18} {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>;
