import { useState } from 'react'
import { supabase } from './lib/supabase'

export default function LoginPage() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const resetState = (newMode) => {
    setMode(newMode)
    setError('')
    setSuccess('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setError('Lỗi đăng nhập Google: ' + error.message)
    setGoogleLoading(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Mật khẩu xác nhận không khớp')
        return
      }
      if (password.length < 6) {
        setError('Mật khẩu phải có ít nhất 6 ký tự')
        return
      }
    }

    setLoading(true)

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setError(
          error.message.includes('Invalid login credentials')
            ? 'Email hoặc mật khẩu không đúng'
            : error.message
        )
      }
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setError(
          error.message.includes('already registered')
            ? 'Email này đã được đăng ký. Hãy đăng nhập.'
            : error.message
        )
      } else {
        setSuccess('Đăng ký thành công! Kiểm tra email để xác nhận tài khoản.')
        setPassword('')
        setConfirmPassword('')
      }
    }

    setLoading(false)
  }

  return (
    <div
      className="min-h-screen bg-[#0b1326] flex items-center justify-center relative overflow-hidden"
      style={{ fontFamily: 'Be Vietnam Pro, sans-serif' }}
    >
      {/* Ambient glow blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-80px] left-[-80px] w-[500px] h-[500px] rounded-full bg-cyan-500/5 blur-[120px]" />
        <div className="absolute bottom-[-80px] right-[-80px] w-[400px] h-[400px] rounded-full bg-purple-500/5 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-blue-500/3 blur-[150px]" />
      </div>

      {/* Grid lines overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#8aebff 1px, transparent 1px), linear-gradient(90deg, #8aebff 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 w-full max-w-md mx-6">
        {/* Logo + Branding */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-[#8aebff] text-lg">grid_view</span>
            </div>
            <h1
              className="text-3xl font-bold bg-gradient-to-r from-[#8aebff] to-[#22d3ee] bg-clip-text text-transparent tracking-tight"
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              NEON KANBAN
            </h1>
          </div>
          <p className="text-[#c8d8dc] text-sm">Command Center · Project Management</p>
        </div>

        {/* Auth Card */}
        <div className="bg-[#171f33]/90 backdrop-blur-xl border border-[#3c494c]/30 rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,0.7)] overflow-hidden">
          {/* Tab toggle */}
          <div className="flex border-b border-[#3c494c]/20 bg-[#0f1729]/50">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                onClick={() => resetState(m)}
                className={`flex-1 py-4 text-sm font-bold transition-all duration-200 ${
                  mode === m
                    ? 'text-[#8aebff] bg-[#8aebff]/5 shadow-[inset_0_-2px_0_#8aebff]'
                    : 'text-[#c8d8dc] hover:text-[#dae2fd] hover:bg-white/5'
                }`}
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                {m === 'login' ? 'Đăng nhập' : 'Đăng ký'}
              </button>
            ))}
          </div>

          <div className="p-7 space-y-5">
            {/* Google button */}
            <button
              onClick={handleGoogleLogin}
              disabled={loading || googleLoading}
              className="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-[#3c494c]/50 text-[#dae2fd] text-sm font-semibold hover:bg-white/5 hover:border-[#8aebff]/40 hover:shadow-[0_0_15px_rgba(138,235,255,0.1)] transition-all duration-200 disabled:opacity-50"
            >
              {googleLoading ? (
                <div className="w-4 h-4 border-2 border-[#8aebff]/30 border-t-[#8aebff] rounded-full animate-spin" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" className="flex-shrink-0">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              Tiếp tục với Google
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#3c494c]/30" />
              <span className="text-[10px] text-[#c8d8dc]/60 uppercase tracking-widest font-bold">hoặc</span>
              <div className="flex-1 h-px bg-[#3c494c]/30" />
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label className="block text-[10px] font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
                  Email
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#c8d8dc]/60 text-lg pointer-events-none">
                    mail
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ten@example.com"
                    className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 pl-10 pr-4 text-sm text-[#dae2fd] placeholder-[#bbc9cd]/40 focus:border-[#8aebff]/50 transition-colors"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-[10px] font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
                  Mật khẩu
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#c8d8dc]/60 text-lg pointer-events-none">
                    lock
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? '••••••••' : 'Ít nhất 6 ký tự'}
                    className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 pl-10 pr-10 text-sm text-[#dae2fd] placeholder-[#bbc9cd]/40 focus:border-[#8aebff]/50 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c8d8dc]/60 hover:text-[#8aebff] transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Confirm Password (register only) */}
              {mode === 'register' && (
                <div>
                  <label className="block text-[10px] font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
                    Xác nhận mật khẩu
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#c8d8dc]/60 text-lg pointer-events-none">
                      lock_reset
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 pl-10 pr-4 text-sm text-[#dae2fd] placeholder-[#bbc9cd]/40 focus:border-[#8aebff]/50 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 px-4 py-3 bg-[#93000a]/20 border border-[#ffb4ab]/20 rounded-xl">
                  <span className="material-symbols-outlined text-[#ffb4ab] text-base flex-shrink-0">error</span>
                  <p className="text-xs text-[#ffb4ab]">{error}</p>
                </div>
              )}

              {/* Success */}
              {success && (
                <div className="flex items-center gap-2 px-4 py-3 bg-green-500/10 border border-green-400/20 rounded-xl">
                  <span className="material-symbols-outlined text-green-400 text-base flex-shrink-0">mark_email_read</span>
                  <p className="text-xs text-green-400">{success}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8aebff] to-[#22d3ee] text-[#005763] text-sm font-bold shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:shadow-[0_0_30px_rgba(34,211,238,0.5)] hover:scale-[1.01] transition-all duration-200 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#005763]/40 border-t-[#005763] rounded-full animate-spin" />
                    Đang xử lý...
                  </>
                ) : mode === 'login' ? (
                  <>
                    <span className="material-symbols-outlined text-base">login</span>
                    Đăng nhập
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-base">person_add</span>
                    Tạo tài khoản
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-[10px] text-[#c8d8dc]/40 mt-5 tracking-widest uppercase">
          © 2026 Neon Kanban · Project Alpha 0.1.x
        </p>
      </div>
    </div>
  )
}
