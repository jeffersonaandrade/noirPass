export const formatPrice = (price: number): string => {
  const safePrice = Number.isFinite(price) ? price : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safePrice);
};

export const formatFreeEvent = (): string => {
  return 'Gratuito';
};
