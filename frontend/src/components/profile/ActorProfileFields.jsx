import { ACTOR_PROFILE_FIELDS } from './profileConfig';

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500';

export default function ActorProfileFields({ role, value = {}, department = '', onChange }) {
  const fields = ACTOR_PROFILE_FIELDS[role] || [];
  if (!fields.length) {
    return <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">This account has no actor-specific workflow fields.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const fieldValue = field.name === 'managedDepartment' ? department : value[field.name] ?? field.defaultValue ?? (field.type === 'list' ? [] : '');
        if (field.type === 'toggle') {
          return (
            <label key={field.name} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(fieldValue)}
                onChange={(event) => onChange(field.name, event.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              {field.label}
            </label>
          );
        }
        if (field.type === 'select') {
          return (
            <label key={field.name} className="block text-xs font-bold text-slate-700">
              {field.label}{field.required && ' *'}
              <select value={fieldValue} required={field.required} onChange={(event) => onChange(field.name, event.target.value)} className={inputClass}>
                <option value="">Select paper size</option>
                {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
          );
        }
        const isTextArea = field.type === 'textarea';
        const isList = field.type === 'list';
        const common = {
          value: isList ? (Array.isArray(fieldValue) ? fieldValue.join(', ') : '') : fieldValue,
          required: field.required,
          readOnly: field.readOnly,
          onChange: (event) => onChange(field.name, isList ? event.target.value.split(',').map((entry) => entry.trim()).filter(Boolean) : event.target.value),
          className: inputClass,
        };
        return (
          <label key={field.name} className={`block text-xs font-bold text-slate-700 ${isTextArea ? 'sm:col-span-2' : ''}`}>
            {field.label}{field.required && ' *'}
            {isTextArea
              ? <textarea {...common} rows={3} />
              : <input {...common} type="text" />}
          </label>
        );
      })}
    </div>
  );
}
