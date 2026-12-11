// Currency Formatter
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount);
};

// Date Formatter
export const formatDate = (date) => {
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date));
};

// Quantity Formatter
export const formatQuantity = (quantity, unit) => {
  return `${quantity} ${unit}`;
};

// Status Badge Color
export const getStatusColor = (status) => {
  const colors = {
    draft: 'bg-gray-100',
    submitted: 'bg-blue-100',
    pending_clerk_verification: 'bg-amber-100',
    returned_for_correction: 'bg-orange-100',
    approved_head: 'bg-indigo-100',
    rejected_head: 'bg-red-100',
    pending_authorization: 'bg-blue-100',
    authorized: 'bg-green-100',
    issued: 'bg-cyan-100',
    completed: 'bg-emerald-100',
  };
  return colors[status] || 'bg-gray-100';
};
