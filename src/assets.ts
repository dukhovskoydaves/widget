const files = import.meta.glob('./assets/*', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export const asset = (name: string) => files[`./assets/${name}`]
