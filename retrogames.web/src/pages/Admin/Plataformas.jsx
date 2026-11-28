import { useEffect, useState } from 'react'
import { obterMensagemErro } from '../../api/erros.js'
import { plataformaApi } from '../../api/servicos.js'
import { Carregando, EstadoVazio, MensagemErro } from '../../components/MensagensEstado.jsx'

const camposVazios = { nome: '', fabricante: '', anoLancamento: '' }

export default function Plataformas({ aoSessaoExpirada }) {
  const [lista, definirLista] = useState({ dados: null, erro: null })
  const [tentativa, definirTentativa] = useState(0)
  const [campos, definirCampos] = useState(camposVazios)
  const [idEditado, definirIdEditado] = useState(null)
  const [confirmacao, definirConfirmacao] = useState(null)
  const [gravando, definirGravando] = useState(false)
  const [erroGravacao, definirErroGravacao] = useState(null)
  const [aviso, definirAviso] = useState(null)

  useEffect(() => {
    const controle = new AbortController()
    definirLista({ dados: null, erro: null })

    plataformaApi.listar(controle.signal).then((dados) => {
      if (!controle.signal.aborted) definirLista({ dados, erro: null })
    }).catch((erro) => {
      if (!controle.signal.aborted) definirLista({ dados: null, erro: obterMensagemErro(erro) })
    })

    return () => controle.abort()
  }, [tentativa])

  function atualizarLista() {
    definirTentativa((anterior) => anterior + 1)
  }

  function editar(plataforma) {
    definirConfirmacao(null)
    definirAviso(null)
    definirErroGravacao(null)
    definirIdEditado(plataforma.id)
    definirCampos({
      nome: plataforma.nome,
      fabricante: plataforma.fabricante,
      anoLancamento: String(plataforma.anoLancamento),
    })
  }

  function limparFormulario() {
    definirIdEditado(null)
    definirCampos(camposVazios)
  }

  function alterarCampo(evento) {
    const { name, value } = evento.target
    definirCampos((anterior) => ({ ...anterior, [name]: value }))
  }

  async function gravar(operacao, mensagemDeSucesso) {
    if (gravando) return

    definirGravando(true)
    definirErroGravacao(null)
    definirAviso(null)
    try {
      await operacao()
      definirAviso(mensagemDeSucesso)
      atualizarLista()
    } catch (erro) {
      if (erro.response?.status === 401) aoSessaoExpirada()
      else definirErroGravacao(obterMensagemErro(erro))
    } finally {
      definirGravando(false)
    }
  }

  async function salvar(evento) {
    evento.preventDefault()
    const dados = {
      nome: campos.nome.trim(),
      fabricante: campos.fabricante.trim(),
      anoLancamento: Number(campos.anoLancamento),
    }

    await gravar(async () => {
      if (idEditado === null) await plataformaApi.inserir(dados)
      else await plataformaApi.alterar(idEditado, dados)
      limparFormulario()
    }, idEditado === null ? 'Plataforma cadastrada.' : 'Plataforma atualizada.')
  }

  async function excluir() {
    if (!confirmacao) return

    const { id } = confirmacao
    definirConfirmacao(null)
    await gravar(async () => {
      await plataformaApi.excluir(id)
      if (idEditado === id) limparFormulario()
    }, 'Plataforma excluída.')
  }

  return (
    <>
      <h1 className="mb-4">Plataformas</h1>
      {erroGravacao && <MensagemErro mensagem={erroGravacao} />}
      {aviso && <p role="status" className="alert alert-success">{aviso}</p>}
      <section className="mb-5" aria-labelledby="titulo-formulario-plataforma">
        <h2 id="titulo-formulario-plataforma" className="h4">
          {idEditado === null ? 'Nova plataforma' : 'Editar plataforma'}
        </h2>
        <form onSubmit={salvar}>
          <fieldset className="row g-3 align-items-end" disabled={gravando || Boolean(confirmacao)}>
            <div className="col-12 col-md">
              <label className="form-label" htmlFor="plataforma-nome">Nome</label>
              <input id="plataforma-nome" className="form-control" name="nome"
                value={campos.nome} onChange={alterarCampo} maxLength={80} required />
            </div>
            <div className="col-12 col-md">
              <label className="form-label" htmlFor="plataforma-fabricante">Fabricante</label>
              <input id="plataforma-fabricante" className="form-control" name="fabricante"
                value={campos.fabricante} onChange={alterarCampo} maxLength={80} required />
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label" htmlFor="plataforma-ano">Ano de lançamento</label>
              <input id="plataforma-ano" className="form-control" name="anoLancamento" type="number"
                value={campos.anoLancamento} onChange={alterarCampo} min={1970} max={2100} required />
            </div>
            <div className="d-flex gap-2">
              <button className="btn btn-primary" type="submit">{gravando ? 'Salvando...' : 'Salvar'}</button>
              {idEditado !== null && (
                <button className="btn btn-outline-secondary" type="button" onClick={limparFormulario}>
                  Cancelar edição
                </button>
              )}
            </div>
          </fieldset>
        </form>
      </section>

      <section aria-labelledby="titulo-lista-plataformas">
        <h2 id="titulo-lista-plataformas" className="h4">Plataformas cadastradas</h2>
        {confirmacao && (
          <div className="alert alert-warning">
            <p>Excluir <strong>{confirmacao.nome}</strong>?</p>
            <div className="d-flex gap-2">
              <button className="btn btn-danger" type="button" onClick={excluir}>Confirmar exclusão</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => definirConfirmacao(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {lista.erro && <MensagemErro mensagem={lista.erro} aoTentarNovamente={atualizarLista} />}
        {!lista.dados && !lista.erro && <Carregando mensagem="Carregando plataformas..." />}
        {lista.dados?.length === 0 && <EstadoVazio mensagem="Nenhuma plataforma cadastrada." />}
        {lista.dados?.length > 0 && (
          <div className="table-responsive">
            <table className="table align-middle">
              <thead>
                <tr>
                  <th scope="col">Nome</th>
                  <th scope="col">Fabricante</th>
                  <th scope="col">Ano</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {lista.dados.map((plataforma) => (
                  <tr key={plataforma.id}>
                    <th scope="row">{plataforma.nome}</th>
                    <td>{plataforma.fabricante}</td>
                    <td>{plataforma.anoLancamento}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        <button className="btn btn-sm btn-outline-primary" type="button" disabled={gravando}
                          aria-label={'Editar ' + plataforma.nome} onClick={() => editar(plataforma)}>
                          Editar
                        </button>
                        <button className="btn btn-sm btn-outline-danger" type="button" disabled={gravando}
                          aria-label={'Excluir ' + plataforma.nome} onClick={() => definirConfirmacao(plataforma)}>
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
