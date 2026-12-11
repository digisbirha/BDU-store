// UI Component - Button
export const Button = ({ children, className, ...props }) => (
  <button
    className={`px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 transition ${className || ''}`}
    {...props}
  >
    {children}
  </button>
);

// UI Component - Input
export const Input = ({ className, ...props }) => (
  <input
    className={`w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600 ${className || ''}`}
    {...props}
  />
);

// UI Component - Modal
export const Modal = ({ open, onClose, children, title }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
};

// UI Component - Badge
export const Badge = ({ children, variant = 'default', className }) => {
  const variants = {
    default: 'bg-gray-200 text-gray-800',
    success: 'bg-green-200 text-green-800',
    error: 'bg-red-200 text-red-800',
    info: 'bg-blue-200 text-blue-800'
  };

  return (
    <span className={`px-3 py-1 rounded-full text-sm ${variants[variant]} ${className || ''}`}>
      {children}
    </span>
  );
};

// UI Component - Table
export const Table = ({ columns, data }) => (
  <div className="overflow-x-auto">
    <table className="w-full border-collapse border border-gray-300">
      <thead>
        <tr className="bg-gray-100">
          {columns.map((col) => (
            <th key={col} className="border border-gray-300 px-4 py-2 text-left">
              {col}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx} className="hover:bg-gray-50">
            {Object.values(row).map((cell, i) => (
              <td key={i} className="border border-gray-300 px-4 py-2">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
