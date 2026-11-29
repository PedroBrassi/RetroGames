import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { autenticacaoApi } from '../../api/servicos.js'
import { obterMensagemErro } from '../../api/erros.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'

export default function Cadastro({ usuario, verificandoSessao, aoEntrar }) {
  const local = useLocation()
  const [enviando, definirEnviando] = useState(false)
  const [mensagem, definirMensagem] = useState(null)

  async function cadastrar(evento) {
    evento.preventDefault()
    if (enviando) return
    const campos = new FormData(evento.currentTarget)
    definirMensagem(null)
    definirEnviando(true)
    try {
      const cliente = await autenticacaoApi.cadastrar({
        nome: campos.get('nome').trim(), email: campos.get('email').trim(), senha: campos.get('senha'),
      })
      aoEntrar(cliente)
    } catch (erro) {
      definirMensagem(obterMensagemErro(erro))
    } finally {
      definirEnviando(false)
    }
  }

  if (usuario) return <Navigate to={local.state?.voltar ?? '/'} replace />
  if (verificandoSessao) return <Carregando mensagem="Verificando sessão..." />

  return (
    <section className="form-conta card p-4 mx-auto">
      <h1>Criar conta</h1>
      {mensagem && <MensagemErro mensagem={mensagem} />}
      <form onSubmit={cadastrar}>
        <label className="form-label" htmlFor="cadastro-nome">Nome</label>
        <input className="form-control mb-3" id="cadastro-nome" name="nome" autoComplete="name" maxLength={100} required />
        <label className="form-label" htmlFor="cadastro-email">E-mail</label>
        <input className="form-control mb-3" id="cadastro-email" name="email" type="email" autoComplete="email" maxLength={256} required />
        <label className="form-label" htmlFor="cadastro-senha">Senha</label>
        <input className="form-control" id="cadastro-senha" name="senha" type="password" autoComplete="new-password"
          aria-describedby="regra-senha" minLength={8} maxLength={128} required />
        <p className="form-text mb-3" id="regra-senha">Use de 8 a 128 caracteres.</p>
        <button className="btn btn-primary" type="submit" disabled={enviando}>{enviando ? 'Criando conta...' : 'Criar conta'}</button>
        <Link className="btn btn-link" to="/login" state={local.state}>Já tenho conta</Link>
      </form>
    </section>
  )
}
