export function formatTimeAgo(date: Date | string | number): string {
  const now = new Date();
  const past = new Date(date);
  const diffInMs = now.getTime() - past.getTime();
  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInSeconds < 60) {
    return 'ahora mismo';
  }
  if (diffInMinutes < 60) {
    return `hace ${diffInMinutes} min`;
  }
  if (diffInHours < 24) {
    return `hace ${diffInHours} h`;
  }
  if (diffInDays === 1) {
    return 'ayer';
  }
  if (diffInDays < 7) {
    return `hace ${diffInDays} días`;
  }
  
  return past.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: past.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

