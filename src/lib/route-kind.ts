/** What a stop is on a route, by its place among the others. */
export function routeKind(index: number, count: number): 'start' | 'middle' | 'end' {
  return index === 0 ? 'start' : index === count - 1 ? 'end' : 'middle';
}
