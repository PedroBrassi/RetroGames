const corPorSituacao = {
  1: 'amarela',
  2: 'verde',
  3: 'azul',
  4: 'vermelha',
}

export default function SituacaoPedido({ id, descricao }) {
  const cor = corPorSituacao[id] ?? 'neutra'

  return <span className={`loja-etiqueta loja-etiqueta--${cor}`}>
    <span className="loja-etiqueta__ponto" aria-hidden="true" />
    {descricao}
  </span>
}
