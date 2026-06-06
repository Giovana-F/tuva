'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'

export default function Entrar() {
  const [pin, setPin] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const { usuario } = useAuth()
  const router = useRouter()

  async function handleEntrar(e) {
    e.preventDefault()
    setCarregando(true)
    setErro('')

    if (!usuario) {
      router.push('/login')
      return
    }

    try {
      const { data } = await api.get(`/sessao/pin/${pin}`)
      localStorage.setItem('tuva_pin', pin)
      router.push(`/sessao/${data.sessao.id}/aluno`)
    } catch (err) {
      setErro(err.response?.data?.erro || 'PIN inválido. Verifique o código.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    /* Forçando o mesmo padrão de background misturando roxo e rosa pastel */
    <div className="w-full min-h-screen flex items-center justify-center p-4 antialiased bg-gradient-to-br from-[#f1e8ff] via-[#fdf2ff] to-[#fff0f6]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        /* Substituída a glass-card por propriedades diretas com borda e sombra roxa suave */
        className="p-8 w-full max-w-md bg-white/95 backdrop-blur-sm border border-purple-100 rounded-2xl shadow-xl shadow-purple-100/40"
      >
        <div className="text-center mb-8">
          {/* Logo TUVA com a cor oficial da marca */}
          <h1 className="text-5xl font-extrabold text-[#7c3aed] tracking-tight mb-2">TUVA</h1>
          <p className="text-slate-900 font-semibold text-sm">Digite o código da sala</p>
        </div>

        {/* Alerta de identificação do usuário */}
        {usuario ? (
          <div className="p-3 text-center mb-6 bg-purple-50/80 rounded-xl border border-purple-100">
            <p className="text-slate-900 font-semibold text-sm">
              Entrando como <span className="text-[#7c3aed] font-extrabold">{usuario.nome}</span>
            </p>
          </div>
        ) : (
          <div className="p-3 text-center mb-6 bg-amber-50 rounded-xl border border-amber-200">
            <p className="text-amber-800 font-semibold text-sm">
              Você precisa estar logado para participar.{' '}
              <a href="/login" className="text-[#7c3aed] hover:underline font-extrabold">
                Fazer login
              </a>
            </p>
          </div>
        )}

        <form onSubmit={handleEntrar} className="space-y-4">
          <div className="space-y-2">
            {/* Texto escurecido de Label */}
            <Label className="text-slate-900 font-bold">Código PIN</Label>
            <Input
              placeholder="000000"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              /* Input adaptado para combinar com os tons claros e bordas arredondadas */
              className="text-center text-3xl font-extrabold tracking-widest h-16 bg-slate-50 border-slate-200 text-slate-900 focus:border-[#7c3aed] focus:ring-[#7c3aed] rounded-xl"
              maxLength={6}
              required
            />
            <p className="text-slate-900 font-medium text-xs text-center">
              Digite o código de 6 dígitos exibido pelo professor
            </p>
          </div>

          {erro && (
            <p className="text-red-500 font-bold text-sm text-center">{erro}</p>
          )}

          <Button
            type="submit"
            disabled={pin.length !== 6 || carregando || !usuario}
            className="w-full bg-green-600 hover:bg-green-500 text-slate-900 font-extrabold h-12 text-lg shadow-sm"
          >
            {carregando ? 'Entrando...' : 'Entrar na sala →'}
          </Button>
        </form>

        {usuario && (
          <div className="mt-6 text-center">
            <button
              onClick={() => router.push('/dashboard/aluno')}
              /* Botão voltar escurecido usando o tom da marca */
              className="text-[#7c3aed] font-bold text-sm hover:underline"
            >
              🏠 Voltar ao dashboard
            </button>
          </div>
        )}
      </motion.div>
    </div>
  )
}