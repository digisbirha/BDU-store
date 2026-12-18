export const STAFF_DEPARTMENTS = Object.freeze([
  'Academic Affairs',
  'Administration',
  'Operations',
  'Property Administration',
  'Records',
  'Store',
  'Dormitory',
  'Clerk',
  'Storekeeping',
  'Human Resources',
  'Registrar',
  'Security Services',
  'Transport Services',
  'Facilities and Maintenance',
]);

export const SOCIAL_SCIENCE_DEPARTMENTS = Object.freeze([
  'Social Work',
  'Economics',
  'Business',
  'Sociology',
  'Psychology',
  'Geography',
  'History',
  'Political Science',
  'Civics and Ethical Studies',
  'Social Anthropology',
  'Gender and Development Studies',
  'Rural Development',
  'Law',
  'Humanities',
  'English',
  'Amharic',
  'Management',
  'Accounting',
  'Finance',
  'Marketing',
  'Human Resource Management',
  'Public Administration',
  'Procurement and Supply Chain Management',
  'Development Studies',
  'Journalism and Communication',
  'Library and Information Science',
  'Afaan Oromo',
]);

export const NATURAL_SCIENCE_DEPARTMENTS = Object.freeze([
  'Information Technology',
  'Biology',
  'Chemistry',
  'Physics',
  'Mathematics',
  'Statistics',
  'Geology',
  'Sport Science',
  'Environmental Science',
  'Medicine',
  'Nursing',
  'Pharmacy',
  'Public Health',
  'Medical Laboratory Science',
  'Midwifery',
  'Computer Science',
  'Engineering',
  'Plant Science',
  'Animal Science',
  'Agricultural Science',
  'Horticulture',
  'Forestry',
  'Soil Science',
  'Water Resources',
  'Food Science',
  'Biotechnology',
]);

export const DEPARTMENT_GROUPS = Object.freeze({
  Staff: STAFF_DEPARTMENTS,
  'Social Sciences': SOCIAL_SCIENCE_DEPARTMENTS,
  'Natural Sciences': NATURAL_SCIENCE_DEPARTMENTS,
});

export const DEPARTMENTS = Object.freeze([
  ...new Set(Object.values(DEPARTMENT_GROUPS).flat()),
]);

export const DEPARTMENT_ALIASES = Object.freeze({
  cs: 'Computer Science',
  it: 'Information Technology',
  sw: 'Social Work',
  'central store': 'Store',
});

export const normalizeDepartment = (value) => {
  const submitted = String(value || '').trim();
  if (!submitted) return '';
  return DEPARTMENTS.find((department) => department.toLowerCase() === submitted.toLowerCase())
    || DEPARTMENT_ALIASES[submitted.toLowerCase()]
    || '';
};

export default DEPARTMENTS;
