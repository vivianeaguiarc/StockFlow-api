/**
 * Remove a senha de uma URL de conexão (Redis, Postgres...) antes de logar.
 *
 * Mantém protocolo, usuário, host, porta e path, que ajudam a diagnosticar,
 * e troca só a senha por `***`. Se a URL não puder ser lida, não devolve o
 * valor original: ele pode conter o segredo.
 */
export function redactUrlCredentials(url: string | undefined): string | undefined {
  if (url === undefined) {
    return undefined
  }

  try {
    const parsed = new URL(url)

    if (parsed.password) {
      parsed.password = '***'
    }

    return parsed.toString().replace(/\/$/, url.endsWith('/') ? '/' : '')
  } catch {
    return '[unparseable url]'
  }
}
