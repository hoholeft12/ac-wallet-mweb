/**
 * Flatten GET /wallet `data` into `{ id, group_id, name, chain, address, ... }`.
 * Accepts a flat array or a grouped map `{ [group_id]: wallet | wallet[] }`.
 * Chain is lowercased; a blank chain is kept so callers can fall back by address.
 */
export function flattenWalletRows(data, groupId = '') {
  if (!data) return []
  if (Array.isArray(data)) return data.flatMap((item) => flattenWalletRows(item, groupId))
  if (typeof data !== 'object') return []

  let address = ''
  if (typeof data.address === 'string') address = data.address
  else if (typeof data.wallet_address === 'string') address = data.wallet_address
  const chain = typeof data.chain === 'string' ? data.chain.trim().toLowerCase() : ''
  if (address || chain) {
    return [
      {
        ...data,
        id: data.id || '',
        group_id: data.group_id || data.groupId || groupId || '',
        name: data.name || '',
        chain,
        address
      }
    ]
  }

  return Object.keys(data).flatMap((key) => flattenWalletRows(data[key], groupId || key))
}
