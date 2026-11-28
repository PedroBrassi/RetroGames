export function Carregando({ mensagem = 'Carregando...' }) {
  return <p role="status">{mensagem}</p>
}

export function MensagemErro({ mensagem, aoTentarNovamente }) {
  return (
    <div className="alert alert-danger" role="alert">
      <p className={aoTentarNovamente ? 'mb-2' : 'mb-0'}>{mensagem}</p>
      {aoTentarNovamente && (
        <button type="button" className="btn btn-outline-danger" onClick={aoTentarNovamente}>
          Tentar novamente
        </button>
      )}
    </div>
  )
}

export function EstadoVazio({ mensagem = 'Nenhum resultado encontrado.' }) {
  return <p className="text-body-secondary">{mensagem}</p>
}
