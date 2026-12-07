// Only normalized rows are sealed. Shared objects keep both validation and disk identity across snapshots.
export function seal<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) seal(nested)
    Object.freeze(value)
  }
  return value
}
