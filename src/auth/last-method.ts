export type LoginMethod = 'google' | 'email'

const key = 'clube-livro-last-login-method'

export function readLastMethod(): LoginMethod | null {
  try {
    const value = localStorage.getItem(key)
    return value === 'google' || value === 'email' ? value : null
  } catch {
    return null
  }
}

export function saveLastMethod(method: LoginMethod) {
  try {
    localStorage.setItem(key, method)
  } catch {
    // O acesso continua funcionando quando o navegador bloqueia o armazenamento.
  }
}
