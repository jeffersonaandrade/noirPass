/**
 * Formata telefone brasileiro.
 * 10 dígitos: (XX) XXXX-XXXX
 * 11 dígitos: (XX) 9XXXX-XXXX
 */
export function formatPhone(phone?: string | null): string {
  if (!phone || typeof phone !== 'string') return '—';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return phone;
}
