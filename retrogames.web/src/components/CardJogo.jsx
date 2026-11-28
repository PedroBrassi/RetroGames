import { Link } from 'react-router-dom'
import { formatarPreco } from '../lib/formato.js'

export default function CardJogo({ jogo }) {
  return (
    <article className="card h-100">
      <div className="card-body d-flex flex-column">
        <p className="text-body-secondary small mb-1">{jogo.nomePlataforma} · {jogo.anoLancamento}</p>
        <h2 className="card-title h5">{jogo.nome}</h2>
        <p className="mb-1">{jogo.descricaoCondicaoJogo}</p>
        {jogo.generos.length > 0 && <p className="text-body-secondary">{jogo.generos.join(', ')}</p>}
        <p className="mb-3 mt-auto">
          <strong>{formatarPreco(jogo.preco)}</strong>
          {jogo.estoque === 0 && <span className="ms-2 text-body-secondary">Esgotado</span>}
        </p>
        <Link to={'/jogos/' + jogo.id} className="btn btn-outline-primary align-self-start"
          aria-label={'Ver detalhes de ' + jogo.nome}>
          Ver detalhes
        </Link>
      </div>
    </article>
  )
}
