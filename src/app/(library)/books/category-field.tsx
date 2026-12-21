export function CategoryField({
  categories,
  current = '',
}: {
  categories: { slug: string; name: string }[]
  current?: string
}) {
  return (
    <label className="field">
      <span>분야</span>
      <select name="categorySlug" defaultValue={current}>
        <option value="">미분류</option>
        {categories.map(({ slug, name }) => (
          <option key={slug} value={slug}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
