interface SourceFilterProps {
  value: string;
  onChange: (value: string) => void;
}

function SourceFilter({ value, onChange }: SourceFilterProps) {
  return (
    <label>
      Source:{' '}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="all">All</option>
        <option value="real">Real</option>
        <option value="demo">Demo</option>
      </select>
    </label>
  );
}

export default SourceFilter;
