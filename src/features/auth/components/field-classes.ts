/** Qism 7.5: oq karta ichida yirik, yumshoq maydonlar; xato maydon ostida qizil matn. */
export const V2_FIELD = {
  input:
    "h-14 w-full rounded-[14px] bg-surface-2 px-4 text-body text-fg outline-none ring-1 ring-inset ring-line transition-shadow placeholder:text-fg-subtle focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent" +
    // Maksimalizm (M6.4): 3px ink ramka, qattiq soya; fokusda soya cobalt rangga o'tadi
    " max:border-[3px] max:border-fg max:bg-surface max:shadow-[var(--max-shadow-sm)] max:ring-0 max:focus:ring-0 max:focus:bg-brand-50 max:focus:shadow-[4px_4px_0_0_var(--color-accent)]",
  inputErr: "bg-danger/5 ring-2 ring-danger max:ring-0 max:shadow-[4px_4px_0_0_var(--color-danger)]",
  label: "mb-1.5 block text-small font-semibold text-fg",
  error: "mt-1.5 flex items-center gap-1.5 text-small font-medium text-danger-700 max-shake",
  hint: "mt-1.5 text-small text-fg-muted",
};

