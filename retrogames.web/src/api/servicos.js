import { api } from './api.js'

async function obterDados(caminho, configuracao) {
  const { data: resposta } = await api.get(caminho, configuracao)
  return resposta.data
}

export const jogoApi = {
  listar: (filtros, signal) => obterDados('/Jogo', { params: filtros, signal }),
  buscarPorId: (id, signal) => obterDados('/Jogo/' + encodeURIComponent(id), { signal }),
}

export const plataformaApi = {
  listar: (signal) => obterDados('/Plataforma', { signal }),
}

export const generoApi = {
  listar: (signal) => obterDados('/Genero', { signal }),
}

export const condicaoJogoApi = {
  listar: (signal) => obterDados('/CondicaoJogo', { signal }),
}

export const autenticacaoApi = {
  eu: (signal) => obterDados('/Autenticacao/eu', { signal }),

  async login(credenciais) {
    const { data: resposta } = await api.post('/Autenticacao/login', credenciais)
    return resposta.data
  },

  async logout() {
    await api.post('/Autenticacao/logout')
  },
}
