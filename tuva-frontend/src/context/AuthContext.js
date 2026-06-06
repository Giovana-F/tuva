'use client'
import { createContext, useContext, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [token, setToken] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const router = useRouter()

  useEffect(() => {
  const tokenSalvo = localStorage.getItem('tuva_token')
  const usuarioSalvo = localStorage.getItem('tuva_usuario')
  
  // Modifique o IF para garantir que a string não seja nula nem o texto "undefined"
  if (tokenSalvo && usuarioSalvo && usuarioSalvo !== "undefined") {
    try {
      setToken(tokenSalvo)
      setUsuario(JSON.parse(usuarioSalvo))
    } catch (e) {
      console.error("Erro ao ler dados do localStorage", e)
      localStorage.removeItem('tuva_usuario')
    }
  }
  setCarregando(false)
}, [])

  function salvarSessao(token, usuario) {
    localStorage.setItem('tuva_token', token)
    localStorage.setItem('tuva_usuario', JSON.stringify(usuario))
    setToken(token)
    setUsuario(usuario)
  }

  function logout() {
    localStorage.removeItem('tuva_token')
    localStorage.removeItem('tuva_usuario')
    setToken(null)
    setUsuario(null)
    router.push('/login')
  }

  return (
    <AuthContext.Provider value={{ usuario, token, salvarSessao, logout, carregando }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)