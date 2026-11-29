import { Link } from 'react-router-dom'
import { formatarPreco } from '../lib/formato.js'
import DisponibilidadeJogo from './DisponibilidadeJogo.jsx'

export default function CardJogo({ jogo }) {
  const subtitulo = [jogo.descricaoCondicaoJogo, ...jogo.generos].filter(Boolean).join(' · ')

  return (
    <article className="loja-card loja-card-jogo">
      <div className="loja-card-jogo__faixa" aria-hidden="true" />
      <div className="loja-card-jogo__cabecalho">
        <div className="loja-metadados">
          <span className="loja-etiqueta loja-etiqueta--roxa">{jogo.nomePlataforma}</span>
          <span className="loja-texto-secundario loja-ano-tag">{jogo.anoLancamento}</span>
        </div>
        <h2>{jogo.nome}</h2>
        {subtitulo && (
          <div className="loja-texto-secundario loja-card-jogo__generos">{subtitulo}</div>
        )}
      </div>
      <div className="loja-card-jogo__compra">
        <div className="loja-preco-estoque">
          <strong className="loja-preco">{formatarPreco(jogo.preco)}</strong>
          <DisponibilidadeJogo estoque={jogo.estoque} />
        </div>
        <Link to={'/jogos/' + jogo.id} className="btn btn-outline-primary"
          aria-label={'Ver detalhes de ' + jogo.nome}>
          Ver detalhes
        </Link>
      </div>
    </article>
  )
}
