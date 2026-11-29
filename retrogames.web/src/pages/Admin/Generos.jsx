import { useEffect, useState } from 'react'
import { generoApi } from '../../api/servicos.js'
import { obterMensagemErro } from '../../api/erros.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'

export default function Generos({ aoSessaoExpirada }) {
  const [generos, definirGeneros] = useState(null)
  const [editando, definirEdicao] = useState(null)
  const [nome, definirNome] = useState('')
  const [confirmacao, definirConfirmacao] = useState(null)
  const [mensagem, definirMensagem] = useState(null)
  const [gravando, definirGravando] = useState(false)
  const [versao, atualizar] = useState(0)

  useEffect(() => {
    const controle = new AbortController()
    generoApi.listar(controle.signal).then(dados => {
      if (!controle.signal.aborted) definirGeneros(dados)
    }).catch(erro => {
      if (controle.signal.aborted) return
      if (erro.response?.status === 401) aoSessaoExpirada()
      definirGeneros([])
      definirMensagem(obterMensagemErro(erro))
    })
    return () => controle.abort()
  }, [versao, aoSessaoExpirada])

  function editar(genero) {
    definirEdicao(genero)
    definirNome(genero?.nome ?? '')
    definirMensagem(null)
  }

  async function gravar(acao) {
    if (gravando) return
    definirGravando(true)
    definirMensagem(null)
    try {
      await acao()
      editar(null)
      definirConfirmacao(null)
      atualizar(valor => valor + 1)
    } catch (erro) {
      if (erro.response?.status === 401) aoSessaoExpirada()
      definirMensagem(obterMensagemErro(erro))
    } finally {
      definirGravando(false)
    }
  }

  return (
    <section>
      <h1>Gêneros</h1>
      {mensagem && <MensagemErro mensagem={mensagem} />}
      <form className="card p-3 mb-3" onSubmit={evento => {
        evento.preventDefault()
        if (!nome.trim()) return
        const dados = { nome: nome.trim() }
        void gravar(() => editando ? generoApi.alterar(editando.id, dados) : generoApi.inserir(dados))
      }}>
        <label className="form-label" htmlFor="nome-genero">{editando ? 'Editar gênero' : 'Novo gênero'}</label>
        <div className="d-flex flex-wrap gap-2">
          <input className="form-control w-auto" id="nome-genero" value={nome} maxLength={50} required
            onChange={evento => definirNome(evento.target.value)} />
          <button className="btn btn-primary" disabled={gravando || !nome.trim()}>{editando ? 'Salvar' : 'Adicionar'}</button>
          {editando && <button className="btn btn-outline-secondary" type="button" disabled={gravando}
            onClick={() => editar(null)}>Cancelar</button>}
        </div>
      </form>
      {!generos && <Carregando />}
      {generos?.length === 0 && <p>Nenhum gênero listado.</p>}
      <ul className="list-group">
        {generos?.map(genero => (
          <li key={genero.id} className="list-group-item d-flex flex-wrap gap-2 align-items-center">
            <span className="me-auto">{genero.nome}</span>
            <button type="button" className="btn btn-outline-primary" disabled={gravando} onClick={() => editar(genero)}>Editar</button>
            <button type="button" className="btn btn-outline-danger" disabled={gravando} onClick={() => definirConfirmacao(genero)}>Excluir</button>
          </li>
        ))}
      </ul>
      {confirmacao && <div className="alert alert-warning mt-3" role="alert">
        <p>Excluir o gênero {confirmacao.nome}?</p>
        <button type="button" className="btn btn-danger me-2" disabled={gravando}
          onClick={() => gravar(() => generoApi.excluir(confirmacao.id))}>Confirmar exclusão</button>
        <button type="button" className="btn btn-outline-secondary" disabled={gravando}
          onClick={() => definirConfirmacao(null)}>Cancelar</button>
      </div>}
    </section>
  )
}
