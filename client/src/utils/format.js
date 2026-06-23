export const formatPrice = (amount) => {
  if (!amount && amount !== 0) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatNumber = (n) =>
  new Intl.NumberFormat('en-IN').format(n);

export const formatDate = (date) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(date));
};

export const formatDateShort = (date) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(new Date(date));
};

export const getTimeRemaining = (endTime) => {
  const total = new Date(endTime) - new Date();
  if (total <= 0) return { hours: 0, minutes: 0, seconds: 0, total: 0 };
  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / 1000 / 60 / 60) % 24);
  const days = Math.floor(total / 1000 / 60 / 60 / 24);
  return { days, hours, minutes, seconds, total };
};

export const getStatusColor = (status) => {
  const map = {
    live: 'badge-live',
    upcoming: 'badge-upcoming',
    ended: 'badge-ended',
    sold: 'badge-sold',
    cancelled: 'badge-ended',
  };
  return map[status] || 'badge-ended';
};

export const conditionLabel = (c) => {
  const map = { excellent: 'Excellent', good: 'Good', fair: 'Fair', poor: 'Poor' };
  return map[c] || c;
};

export const truncate = (str, n = 120) =>
  str?.length > n ? str.substring(0, n) + '...' : str;
