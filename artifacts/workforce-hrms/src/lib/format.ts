import { format, parseISO } from "date-fns";

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function formatDate(dateString: string | null | undefined, formatStr: string = "MMM d, yyyy") {
  if (!dateString) return "-";
  try {
    return format(parseISO(dateString), formatStr);
  } catch (e) {
    return dateString;
  }
}

export function formatDateTime(dateString: string | null | undefined) {
  return formatDate(dateString, "MMM d, yyyy HH:mm");
}
