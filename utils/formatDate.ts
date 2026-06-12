import { format, parseISO, isToday, isTomorrow, isYesterday, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const locale = ptBR;

const INVALID_DATE_FALLBACK = '—';

export const formatEventDate = (dateString: string, timeString: string): string => {
  const date = parseISO(dateString);
  const dateTime = parseISO(`${dateString}T${timeString}`);

  if (!isValid(date) || !isValid(dateTime)) return INVALID_DATE_FALLBACK;

  const time = format(dateTime, "HH:mm", { locale });

  if (isToday(date)) {
    return `Hoje às ${time}`;
  }

  if (isTomorrow(date)) {
    return `Amanhã às ${time}`;
  }

  if (isYesterday(date)) {
    return `Ontem às ${time}`;
  }

  return format(dateTime, "dd 'de' MMMM 'às' HH:mm", { locale });
};

export const formatDate = (dateString: string): string => {
  const date = parseISO(dateString);
  if (!isValid(date)) return INVALID_DATE_FALLBACK;
  return format(date, "dd/MM/yyyy", { locale });
};

export const formatDateTime = (dateString: string): string => {
  const date = parseISO(dateString);
  if (!isValid(date)) return INVALID_DATE_FALLBACK;
  return format(date, "dd/MM/yyyy 'às' HH:mm", { locale });
};
