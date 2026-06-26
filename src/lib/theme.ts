export function getThemeColors(isDark: boolean) {
  return {
    muted: isDark ? 'text-[#a1a1aa]' : 'text-gray-500',
    card: isDark ? 'bg-[#18181b]/60 border-white/[0.08]' : 'bg-white border-black/[0.08]',
    cardHover: isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-black/[0.03]',
    input: isDark
      ? 'bg-[#27272a]/50 border-white/[0.08] text-[#fafafa] placeholder:text-[#a1a1aa]'
      : 'bg-gray-100 border-black/[0.08] text-gray-900 placeholder:text-gray-400',
    surface2: isDark ? 'bg-[#27272a]' : 'bg-gray-100',
    border: isDark ? 'border-white/[0.08]' : 'border-black/[0.08]',
    divider: isDark ? 'border-white/[0.06]' : 'border-black/[0.06]',
    hover: isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.04]',
  };
}
