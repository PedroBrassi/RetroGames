import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { autenticacaoApi } from '../../api/servicos.js'
import { obterMensagemErro } from '../../api/erros.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'
import './login.css'

export default function Login({ usuario, verificandoSessao, aoEntrar }) {
  const local = useLocation()
  const [enviando, definirEnviando] = useState(false)
  const [mensagem, definirMensagem] = useState(null)

  async function entrar(evento) {
    evento.preventDefault()
    if (enviando) return

    const campos = new FormData(evento.currentTarget)
    definirMensagem(null)
    definirEnviando(true)

    try {
      const usuarioLogado = await autenticacaoApi.login({
        email: String(campos.get('email') ?? '').trim(),
        senha: String(campos.get('senha') ?? ''),
      })
      aoEntrar(usuarioLogado)
    } catch (erro) {
      definirMensagem(obterMensagemErro(erro))
    } finally {
      definirEnviando(false)
    }
  }

  if (usuario) return <Navigate to={local.state?.voltar ?? "/"} replace />
  if (verificandoSessao) return <Carregando mensagem="Verificando sessão..." />

  return (
    <section className="pagina-login form-conta card p-4" aria-labelledby="titulo-login">
      <div className="pagina-login__decoracao" aria-hidden="true">
        <span className="pagina-login__sprite pagina-login__invasor" />
        <span className="pagina-login__sprite pagina-login__mordedor" />
        <span className="pagina-login__sprite pagina-login__fantasma-vermelho" />
        <span className="pagina-login__sprite pagina-login__fantasma-azul" />
        <span className="pagina-login__sprite pagina-login__controle" />
      </div>
      <h1 id="titulo-login" className="mb-3">Entrar</h1>
      {mensagem && <MensagemErro mensagem={mensagem} />}
      <form onSubmit={entrar}>
        <div className="mb-3">
          <label className="form-label" htmlFor="login-email">E-mail</label>
          <input className="form-control" id="login-email" name="email" type="email"
            autoComplete="username" required />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="login-senha">Senha</label>
          <input className="form-control" id="login-senha" name="senha" type="password"
            autoComplete="current-password" required />
        </div>
        <button className="btn btn-primary" type="submit" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
        <Link className="btn btn-link" to="/cadastro" state={local.state}>Criar conta</Link>
      </form>
    </section>
  )
}
