import { Fragment } from 'react'

export default function Paginacao({ pagina, totalPaginas, aoMudarPagina }) {
  if (totalPaginas <= 1) return null

  const atual = Math.min(pagina, totalPaginas)
  const numeros = [...new Set([1, atual - 1, atual, atual + 1, totalPaginas])]
    .filter((numero) => numero >= 1 && numero <= totalPaginas)
    .sort((a, b) => a - b)

  return (
    <nav className="mt-4" aria-label="Paginação do catálogo">
      <ul className="pagination flex-wrap">
        <li className="page-item">
          <button type="button" className="page-link" disabled={pagina <= 1}
            onClick={() => aoMudarPagina(Math.min(pagina - 1, totalPaginas))}>
            Anterior
          </button>
        </li>
        {numeros.map((numero, indice) => (
          <Fragment key={numero}>
            {indice > 0 && numero - numeros[indice - 1] > 1 && (
              <li className="page-item disabled" aria-hidden="true"><span className="page-link">…</span></li>
            )}
            <li className={pagina === numero ? 'page-item active' : 'page-item'}>
              <button type="button" className="page-link"
                aria-label={`Página ${numero}`} aria-current={pagina === numero ? 'page' : undefined}
                disabled={pagina === numero} onClick={() => aoMudarPagina(numero)}>
                {numero}
              </button>
            </li>
          </Fragment>
        ))}
        <li className="page-item">
          <button type="button" className="page-link" disabled={pagina >= totalPaginas}
            onClick={() => aoMudarPagina(pagina + 1)}>
            Próxima
          </button>
        </li>
      </ul>
    </nav>
  )
}
