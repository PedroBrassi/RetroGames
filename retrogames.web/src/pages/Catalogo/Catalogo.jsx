import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { obterMensagemErro } from '../../api/erros.js'
import { generoApi, jogoApi, plataformaApi } from '../../api/servicos.js'
import CardJogo from '../../components/CardJogo.jsx'
import { Carregando, EstadoVazio, MensagemErro } from '../../components/MensagensEstado.jsx'
import Paginacao from '../../components/Paginacao.jsx'

const tamanhoPagina = 12
const resultadoInicial = { dados: null, erro: null }

function lerInteiroPositivo(valor) {
  if (!valor || !/^\d+$/.test(valor)) return undefined

  const numero = Number(valor)
  return numero > 0 && numero <= 2147483647 ? numero : undefined
}

export default function Catalogo() {
  const [parametros, definirParametros] = useSearchParams()
  const [resultado, definirResultado] = useState(resultadoInicial)
  const [opcoes, definirOpcoes] = useState(resultadoInicial)
  const [tentativaJogos, definirTentativaJogos] = useState(0)
  const [tentativaFiltros, definirTentativaFiltros] = useState(0)

  const busca = (parametros.get('busca') ?? '').trim()
  const idPlataforma = lerInteiroPositivo(parametros.get('idPlataforma'))
  const idGenero = lerInteiroPositivo(parametros.get('idGenero'))
  const pagina = lerInteiroPositivo(parametros.get('pagina')) ?? 1

  useEffect(() => {
    const controle = new AbortController()
    definirOpcoes(resultadoInicial)

    Promise.all([
      plataformaApi.listar(controle.signal),
      generoApi.listar(controle.signal),
    ]).then(([plataformas, generos]) => {
      if (!controle.signal.aborted) {
        definirOpcoes({ dados: { plataformas, generos }, erro: null })
      }
    }).catch((erro) => {
      if (!controle.signal.aborted) {
        definirOpcoes({ dados: null, erro: obterMensagemErro(erro) })
      }
    })

    return () => controle.abort()
  }, [tentativaFiltros])

  useEffect(() => {
    const controle = new AbortController()
    definirResultado(resultadoInicial)

    jogoApi.listar(
      { busca: busca || undefined, idPlataforma, idGenero, pagina, tamanhoPagina },
      controle.signal,
    ).then((dados) => {
      if (!controle.signal.aborted) {
        definirResultado({ dados, erro: null })
      }
    }).catch((erro) => {
      if (!controle.signal.aborted) {
        definirResultado({ dados: null, erro: obterMensagemErro(erro) })
      }
    })

    return () => controle.abort()
  }, [busca, idPlataforma, idGenero, pagina, tentativaJogos])

  function alterarFiltro(campo, valor) {
    definirParametros((atuais) => {
      const novos = new URLSearchParams(atuais)
      if (valor) novos.set(campo, valor)
      else novos.delete(campo)
      novos.delete('pagina')
      return novos
    })
  }

  function pesquisar(evento) {
    evento.preventDefault()
    const formulario = new FormData(evento.currentTarget)
    const texto = String(formulario.get('busca') ?? '').trim()
    if (texto !== busca) alterarFiltro('busca', texto)
  }

  function mudarPagina(novaPagina) {
    definirParametros((atuais) => {
      const novos = new URLSearchParams(atuais)
      if (novaPagina === 1) novos.delete('pagina')
      else novos.set('pagina', String(novaPagina))
      return novos
    })
  }

  function refazerConsulta() {
    definirTentativaJogos((atual) => atual + 1)
    if (opcoes.erro) definirTentativaFiltros((atual) => atual + 1)
  }

  const dados = resultado.dados

  return (
    <>
      <header className="loja-hero-banner">
        <span className="loja-hero-kicker">Arcade &amp; Clássicos</span>
        <h1 className="loja-titulo-catalogo">Catálogo de jogos</h1>
        <p className="loja-hero-subtitulo">
          Cartuchos, consoles e títulos retrô selecionados para a sua coleção.
        </p>
      </header>
      <form className="loja-card loja-painel loja-filtros" onSubmit={pesquisar} aria-label="Filtrar catálogo">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-lg">
            <label className="form-label" htmlFor="busca-jogo">Buscar por nome</label>
            <div className="input-group">
              <input key={busca} id="busca-jogo" name="busca" className="form-control" type="search"
                placeholder="Ex.: Super Mario, Sonic, Street Fighter..." defaultValue={busca} />
              <button className="btn btn-primary" type="submit">Buscar</button>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label" htmlFor="filtro-plataforma">Plataforma</label>
            <select id="filtro-plataforma" className="form-select" value={idPlataforma ?? ''}
              disabled={!opcoes.dados} onChange={(evento) => alterarFiltro('idPlataforma', evento.target.value)}>
              <option value="">Todas as plataformas</option>
              {opcoes.dados?.plataformas.map((plataforma) => (
                <option key={plataforma.id} value={plataforma.id}>{plataforma.nome}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label" htmlFor="filtro-genero">Gênero</label>
            <select id="filtro-genero" className="form-select" value={idGenero ?? ''}
              disabled={!opcoes.dados} onChange={(evento) => alterarFiltro('idGenero', evento.target.value)}>
              <option value="">Todos os gêneros</option>
              {opcoes.dados?.generos.map((genero) => (
                <option key={genero.id} value={genero.id}>{genero.nome}</option>
              ))}
            </select>
          </div>
        </div>
      </form>

      {opcoes.erro && !resultado.erro && (
        <MensagemErro
          mensagem={'Não foi possível carregar os filtros. ' + opcoes.erro}
          aoTentarNovamente={() => definirTentativaFiltros((atual) => atual + 1)}
        />
      )}
      {resultado.erro && <MensagemErro mensagem={resultado.erro} aoTentarNovamente={refazerConsulta} />}
      {!dados && !resultado.erro && <Carregando mensagem="Carregando jogos..." />}
      {dados?.itens.length === 0 && <EstadoVazio mensagem="Nenhum jogo encontrado nesta página." />}
      {dados?.itens.length > 0 && (
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3 g-xl-4">
          {dados.itens.map((jogo) => (
            <div className="col" key={jogo.id}><CardJogo jogo={jogo} /></div>
          ))}
        </div>
      )}
      {dados && (
        <Paginacao pagina={dados.pagina} totalPaginas={dados.totalPaginas} aoMudarPagina={mudarPagina} />
      )}
    </>
  )
}
