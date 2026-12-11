import { DEPARTMENT_GROUPS } from '../utils/constants';

export default function DepartmentOptions() {
  return Object.entries(DEPARTMENT_GROUPS).map(([group, departments]) => (
    <optgroup key={group} label={group}>
      {departments.map((department) => (
        <option key={department} value={department}>
          {department}
        </option>
      ))}
    </optgroup>
  ));
}
