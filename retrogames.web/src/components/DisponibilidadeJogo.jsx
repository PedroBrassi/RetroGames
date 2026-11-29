export default function DisponibilidadeJogo({ estoque }) {
  const disponivel = estoque > 0

  return (
    <span className={disponivel ? 'loja-etiqueta loja-etiqueta--verde' : 'loja-etiqueta loja-etiqueta--neutra'}>
      {disponivel ? `${estoque} em estoque` : 'Esgotado'}
    </span>
  )
}
