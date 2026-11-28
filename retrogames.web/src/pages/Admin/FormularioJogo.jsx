import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { obterMensagemErro } from '../../api/erros.js'
import { condicaoJogoApi, generoApi, jogoApi, plataformaApi } from '../../api/servicos.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'

export default function FormularioJogo({ aoSessaoExpirada }) {
  const { id } = useParams()
  return <EditorJogo key={id ?? 'novo'} id={id} aoSessaoExpirada={aoSessaoExpirada} />
}

function EditorJogo({ id, aoSessaoExpirada }) {
  const navegar = useNavigate()
  const editando = id !== undefined
  const idValido = !editando || (
    /^\d+$/.test(id) && Number(id) > 0 && Number(id) <= 2147483647
  )
  const [resultado, definirResultado] = useState({ dados: null, erro: null })
  const [tentativa, definirTentativa] = useState(0)
  const [salvando, definirSalvando] = useState(false)
  const [erroFormulario, definirErroFormulario] = useState(null)

  useEffect(() => {
    if (!idValido) return

    const controle = new AbortController()
    definirResultado({ dados: null, erro: null })

    Promise.all([
      editando ? jogoApi.buscarPorId(id, controle.signal) : Promise.resolve(null),
      plataformaApi.listar(controle.signal),
      generoApi.listar(controle.signal),
      condicaoJogoApi.listar(controle.signal),
    ]).then(([jogo, plataformas, generos, condicoes]) => {
      if (!controle.signal.aborted) {
        definirResultado({ dados: { jogo, plataformas, generos, condicoes }, erro: null })
      }
    }).catch((erro) => {
      if (!controle.signal.aborted) {
        definirResultado({ dados: null, erro: obterMensagemErro(erro) })
      }
    })

    return () => controle.abort()
  }, [editando, id, idValido, tentativa])

  async function salvar(evento) {
    evento.preventDefault()
    if (salvando) return

    const campos = new FormData(evento.currentTarget)
    const idsGeneros = campos.getAll('idsGeneros').map(Number)
    if (idsGeneros.length === 0) {
      definirErroFormulario('Selecione pelo menos um gênero.')
      return
    }

    const dados = {
      nome: String(campos.get('nome') ?? '').trim(),
      descricao: String(campos.get('descricao') ?? '').trim() || null,
      anoLancamento: Number(campos.get('anoLancamento')),
      preco: Number(campos.get('preco')),
      estoque: Number(campos.get('estoque')),
      idPlataforma: Number(campos.get('idPlataforma')),
      idCondicaoJogo: Number(campos.get('idCondicaoJogo')),
      idsGeneros,
    }

    definirSalvando(true)
    definirErroFormulario(null)
    try {
      if (editando) await jogoApi.alterar(id, { ...dados, ativo: campos.has('ativo') })
      else await jogoApi.inserir(dados)

      navegar('/admin/jogos', {
        replace: true,
        state: { aviso: editando ? 'Jogo atualizado.' : 'Jogo cadastrado.' },
      })
    } catch (erro) {
      if (erro.response?.status === 401) aoSessaoExpirada()
      else definirErroFormulario(obterMensagemErro(erro))
    } finally {
      definirSalvando(false)
    }
  }

  const dados = resultado.dados
  const jogo = dados?.jogo
  const generosDoJogo = new Set(jogo?.generos.map((genero) => genero.id))

  return (
    <>
      <h1 className="mb-3">{editando ? 'Editar jogo' : 'Novo jogo'}</h1>
      <Link className="d-inline-block mb-4" to="/admin/jogos">Voltar à lista de jogos</Link>
      {!idValido && <MensagemErro mensagem="Jogo não encontrado." />}
      {idValido && !dados && !resultado.erro && <Carregando mensagem="Carregando formulário..." />}
      {resultado.erro && (
        <MensagemErro mensagem={resultado.erro} aoTentarNovamente={() => definirTentativa((valor) => valor + 1)} />
      )}
      {erroFormulario && <MensagemErro mensagem={erroFormulario} />}

      {dados && (
        <form onSubmit={salvar}>
          <fieldset className="row g-3" disabled={salvando}>
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="jogo-nome">Nome</label>
              <input id="jogo-nome" name="nome" className="form-control"
                defaultValue={jogo?.nome ?? ''} maxLength={150} required />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="jogo-plataforma">Plataforma</label>
              <select id="jogo-plataforma" name="idPlataforma" className="form-select"
                defaultValue={jogo?.idPlataforma ?? ''} required>
                <option value="" disabled>Selecione uma plataforma</option>
                {dados.plataformas.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="jogo-condicao">Condição</label>
              <select id="jogo-condicao" name="idCondicaoJogo" className="form-select"
                defaultValue={jogo?.idCondicaoJogo ?? ''} required>
                <option value="" disabled>Selecione uma condição</option>
                {dados.condicoes.map((item) => <option key={item.id} value={item.id}>{item.descricao}</option>)}
              </select>
            </div>
            <div className="col-12 col-md">
              <label className="form-label" htmlFor="jogo-ano">Ano de lançamento</label>
              <input id="jogo-ano" name="anoLancamento" className="form-control" type="number"
                defaultValue={jogo?.anoLancamento ?? ''} min={1970} max={2100} required />
            </div>
            <div className="col-12 col-md">
              <label className="form-label" htmlFor="jogo-preco">Preço (R$)</label>
              <input id="jogo-preco" name="preco" className="form-control" type="number"
                defaultValue={jogo?.preco ?? ''} min="0.01" max="99999999.99" step="0.01" required />
            </div>
            <div className="col-12 col-md">
              <label className="form-label" htmlFor="jogo-estoque">Estoque</label>
              <input id="jogo-estoque" name="estoque" className="form-control" type="number"
                defaultValue={jogo?.estoque ?? 0} min={0} max={2147483647} step={1} required />
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="jogo-descricao">Descrição</label>
              <textarea id="jogo-descricao" name="descricao" className="form-control"
                defaultValue={jogo?.descricao ?? ''} maxLength={1000} rows={4} />
            </div>
            <fieldset className="col-12">
              <legend className="form-label fs-6">Gêneros</legend>
              {dados.generos.map((genero) => (
                <label className="form-check form-check-inline" key={genero.id}>
                  <input className="form-check-input" name="idsGeneros" type="checkbox"
                    value={genero.id} defaultChecked={generosDoJogo.has(genero.id)} />
                  <span className="form-check-label">{genero.nome}</span>
                </label>
              ))}
            </fieldset>
            {editando && (
              <div className="col-12">
                <label className="form-check form-switch">
                  <input className="form-check-input" name="ativo" type="checkbox" defaultChecked={jogo?.ativo} />
                  <span className="form-check-label">Ativo no catálogo</span>
                </label>
              </div>
            )}
            <div className="col-12">
              <button className="btn btn-primary" type="submit" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar jogo'}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </>
  )
}
