import { useEffect, useState } from 'react'

const chave = 'retrogames.carrinhos'

function lerCarrinhos() {
  try {
    const dados = JSON.parse(localStorage.getItem(chave) ?? '{}')
    return dados && typeof dados === 'object' && !Array.isArray(dados) ? dados : {}
  } catch {
    return {}
  }
}

export function useCarrinho(idUsuario) {
  const [carrinhos, definirCarrinhos] = useState(lerCarrinhos)
  const itens = idUsuario && Array.isArray(carrinhos[idUsuario]) ? carrinhos[idUsuario] : []

  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(carrinhos))
    } catch {
      // A sessão continua funcionando se o navegador bloquear o armazenamento.
    }
  }, [carrinhos])

  function atualizar(operacao) {
    if (!idUsuario) return
    definirCarrinhos(atuais => ({
      ...atuais,
      [idUsuario]: operacao(Array.isArray(atuais[idUsuario]) ? atuais[idUsuario] : []),
    }))
  }

  function adicionar(jogo) {
    atualizar(atuais => {
      const existente = atuais.find(item => item.idJogo === jogo.id)
      const quantidade = Math.min((existente?.quantidade ?? 0) + 1, jogo.estoque, 10)
      if (quantidade < 1) return atuais
      const item = { idJogo: jogo.id, nome: jogo.nome, preco: jogo.preco, quantidade }
      return existente
        ? atuais.map(x => x.idJogo === jogo.id ? item : x)
        : [...atuais, item]
    })
  }

  return {
    itens,
    adicionar,
    alterar: (id, quantidade) => atualizar(atuais => atuais.map(item => item.idJogo === id
      ? { ...item, quantidade: Math.min(10, Math.max(1, quantidade)) } : item)),
    remover: (id) => atualizar(atuais => atuais.filter(item => item.idJogo !== id)),
    limpar: () => atualizar(() => []),
  }
}
