import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-CSRF-TOKEN',
})

let renovacao

export function renovarCsrf() {
  renovacao ??= api.get('/Autenticacao/csrf').finally(() => { renovacao = undefined })
  return renovacao
}

api.interceptors.request.use(async configuracao => {
  if (['post', 'put', 'delete', 'patch'].includes(configuracao.method) &&
      !document.cookie.split(';').some(par => par.trim().startsWith('XSRF-TOKEN='))) {
    await renovarCsrf()
  }
  return configuracao
})

api.interceptors.response.use(resposta => resposta, async erro => {
  const configuracao = erro.config
  if (configuracao && !configuracao.csrfRepetido && erro.response?.status === 400 &&
      erro.response.data?.data?.csrf) {
    configuracao.csrfRepetido = true
    await renovarCsrf()
    return api(configuracao)
  }
  throw erro
})
