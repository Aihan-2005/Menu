import type { ReactNode } from 'react';
export const inputClass = 'w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700 disabled:bg-stone-100';
export const buttonClass = 'rounded-xl bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
export const secondaryClass = 'rounded-xl border border-stone-300 px-3 py-2 text-sm hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 disabled:opacity-50 disabled:cursor-not-allowed';
export const price = (n: number) => `${n.toLocaleString('fa-IR')} تومان`;
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1 text-sm font-medium"><span>{label}</span>{children}</label>;
}
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:p-5"><h2 className="mb-4 text-lg font-bold">{title}</h2>{children}</section>;
}
export function ErrorBanner({ message }: { message: string }) {
  return message ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800 break-words">{message}</p> : null;
}
export function Notice({ children }: { children: ReactNode }) {
  return <p role="status" className="rounded-xl bg-stone-100 p-3 text-sm text-stone-700">{children}</p>;
}
