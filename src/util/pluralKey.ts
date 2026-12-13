/** The message key for `count`: `one` for exactly 1, otherwise `many`. */
export const pluralKey = <Key extends string>(
  count: number,
  one: Key,
  many: Key,
): Key => (count === 1 ? one : many);
