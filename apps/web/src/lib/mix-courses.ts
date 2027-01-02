/**
 * Free and paid courses take turns (free, paid, free, paid…) so visitors see both; leftovers follow in
 * their original order. The paid course placed next to a free one avoids that free course's category and
 * the next free course's category where possible: a free starter shares its full course's picture, so
 * the two would look like duplicates side by side.
 */
export function mixFreeAndPaid<T extends { price?: number | null; category?: string | null }>(list: T[]): T[] {
  const free = list.filter((c) => !c.price);
  const paid = list.filter((c) => !!c.price);
  const mixed: T[] = [];
  for (let i = 0; i < free.length; i++) {
    mixed.push(free[i]);
    if (!paid.length) continue;
    const avoid = [free[i].category, free[i + 1]?.category];
    const pick = paid.findIndex((c) => !avoid.includes(c.category));
    mixed.push(paid.splice(pick === -1 ? 0 : pick, 1)[0]);
  }
  return [...mixed, ...paid];
}
