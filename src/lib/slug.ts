export const slugify = (text: string) =>
  text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const cleanSymbol = (name: string) =>
  name.toUpperCase().replace(/^(NSE:|BSE:|MCX:)/, '').replace(/-(EQ|BE|SM|N1|N2)$/, '')