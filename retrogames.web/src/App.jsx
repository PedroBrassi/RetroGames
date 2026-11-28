import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { autenticacaoApi } from './api/servicos.js'
import AreaAdministrativa from './components/AreaAdministrativa.jsx'
import Layout from './components/Layout.jsx'
import Plataformas from './pages/Admin/Plataformas.jsx'
import Jogos from './pages/Admin/Jogos.jsx'
import FormularioJogo from './pages/Admin/FormularioJogo.jsx'
import Catalogo from './pages/Catalogo/Catalogo.jsx'
import DetalheJogo from './pages/DetalheJogo/DetalheJogo.jsx'
import Login from './pages/Login/Login.jsx'
import NaoEncontrada from './pages/NaoEncontrada.jsx'

export default function App() {
  const [usuario, definirUsuario] = useState(null)
  const [verificandoSessao, definirVerificandoSessao] = useState(true)

  useEffect(() => {
    const controle = new AbortController()

    autenticacaoApi.eu(controle.signal).then((dados) => {
      if (!controle.signal.aborted) definirUsuario(dados)
    }).catch(() => {
      if (!controle.signal.aborted) definirUsuario(null)
    }).finally(() => {
      if (!controle.signal.aborted) definirVerificandoSessao(false)
    })

    return () => controle.abort()
  }, [])

  async function sair() {
    try {
      await autenticacaoApi.logout()
    } catch (erro) {
      if (erro.response?.status !== 401) throw erro
    }
    definirUsuario(null)
  }

  return (
    <Routes>
      <Route element={<Layout usuario={usuario} verificandoSessao={verificandoSessao} aoSair={sair} />}>
        <Route index element={<Catalogo />} />
        <Route path="jogos/:id" element={<DetalheJogo />} />
        <Route path="login" element={
          <Login usuario={usuario} verificandoSessao={verificandoSessao} aoEntrar={definirUsuario} />
        } />
        <Route path="admin" element={
          <AreaAdministrativa usuario={usuario} verificandoSessao={verificandoSessao} />
        }>
          <Route index element={<Navigate to="plataformas" replace />} />
          <Route path="plataformas" element={<Plataformas aoSessaoExpirada={() => definirUsuario(null)} />} />
          <Route path="jogos" element={<Jogos aoSessaoExpirada={() => definirUsuario(null)} />} />
          <Route path="jogos/novo" element={<FormularioJogo aoSessaoExpirada={() => definirUsuario(null)} />} />
          <Route path="jogos/:id/editar" element={<FormularioJogo aoSessaoExpirada={() => definirUsuario(null)} />} />
        </Route>
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
