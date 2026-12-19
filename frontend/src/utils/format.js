export function formatINR(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildWhatsAppLink(phoneNumber, message) {
  const digits = String(phoneNumber || '919876543210').replace(/\D/g, '');
  const encoded = encodeURIComponent(message || 'Hello KalaVastra, I have an enquiry.');
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function getStatusPillClass(status) {
  const s = String(status || '').toLowerCase();
  if (['delivered', 'approved', 'collected', 'completed', 'resolved', 'active'].includes(s)) {
    return 'status-pill pill-success';
  }
  if (['pending', 'pending_approval', 'placed', 'processing', 'confirmed', 'in progress', 'cancellation requested', 'return requested'].includes(s)) {
    return 'status-pill pill-warning';
  }
  if (['cancelled', 'rejected', 'returned', 'inactive', 'out of stock'].includes(s)) {
    return 'status-pill pill-danger';
  }
  if (['shipped', 'out for delivery', 'refunded'].includes(s)) {
    return 'status-pill pill-info';
  }
  return 'status-pill pill-neutral';
}

export function humanizeApprovalStatus(status) {
  const map = {
    draft: 'Draft',
    pending_approval: 'Pending Approval',
    approved: 'Approved',
    rejected: 'Rejected',
  };
  return map[status] || status;
}
