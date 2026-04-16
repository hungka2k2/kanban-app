import { useState, useEffect, useCallback } from 'react'
import { supabase } from './lib/supabase'
import LoginPage from './LoginPage'

// ─── Helpers ────────────────────────────────────────────────────────────────
const COLUMNS = [
  {
    id: 'todo',
    label: 'CẦN LÀM',
    dotColor: 'bg-[#8aebff]',
    dotShadow: 'shadow-[0_0_8px_#8aebff]',
    borderHover: 'hover:border-primary/20',
  },
  {
    id: 'doing',
    label: 'ĐANG LÀM',
    dotColor: 'bg-[#cebdff]',
    dotShadow: 'shadow-[0_0_8px_#cebdff]',
    borderHover: 'hover:border-secondary/20',
  },
  {
    id: 'done',
    label: 'HOÀN THÀNH',
    dotColor: 'bg-green-400',
    dotShadow: 'shadow-[0_0_8px_#4ade80]',
    borderHover: 'hover:border-green-400/20',
  },
]

const PRIORITY_OPTIONS = ['Thấp', 'Trung bình', 'Cao']

// Priority mapping: UI (Việt) ↔ Database (English)
const PRIORITY_TO_DB = { 'Thấp': 'low', 'Trung bình': 'medium', 'Cao': 'high' }
const PRIORITY_FROM_DB = { 'low': 'Thấp', 'medium': 'Trung bình', 'high': 'Cao' }

const PRIORITY_STYLE = {
  Cao: 'bg-[#ffd0e3]/20 text-[#ffd0e3] border-l-2 border-[#ffd0e3]',
  'Trung bình': 'bg-[#cebdff]/10 text-[#cebdff]',
  Thấp: 'bg-[#8aebff]/10 text-[#8aebff]',
}

const PRIORITY_BADGE = {
  Cao: 'bg-[#ffd0e3]/20 text-[#ffd0e3]',
  'Trung bình': 'bg-[#cebdff]/10 text-[#cebdff]',
  Thấp: 'bg-[#8aebff]/10 text-[#8aebff]',
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${String(d.getDate()).padStart(2, '0')} Thg ${String(d.getMonth() + 1).padStart(2, '0')}`
}

// ─── Toast ───────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000)
    return () => clearTimeout(t)
  }, [onClose])

  const colors =
    type === 'error'
      ? 'bg-[#93000a] text-[#ffdad6] border border-[#ffb4ab]/30'
      : 'bg-[#131b2e] text-[#8aebff] border border-[#8aebff]/30'

  return (
    <div
      className={`toast fixed bottom-20 right-6 z-[300] px-5 py-3 rounded-xl text-sm font-bold shadow-[0_0_20px_rgba(34,211,238,0.2)] flex items-center gap-3 ${colors}`}
    >
      <span className="material-symbols-outlined text-base">
        {type === 'error' ? 'error' : 'check_circle'}
      </span>
      {message}
    </div>
  )
}

// ─── Task Modal ──────────────────────────────────────────────────────────────
function TaskModal({ task, onClose, onSave }) {
  const isEdit = !!task?.id
  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'todo',
    priority: task?.priority ?? 'Trung bình',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    await onSave({ ...form, id: task?.id })
    setSaving(false)
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg mx-4 bg-[#171f33] border border-[#3c494c]/30 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#3c494c]/20 flex items-center justify-between bg-[#222a3d]/50">
          <h3 className="font-headline font-bold text-[#dae2fd]">
            {isEdit ? 'Chỉnh sửa tác vụ' : 'Tạo tác vụ mới'}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#c8d8dc] hover:text-[#8aebff] hover:bg-[#8aebff]/10 transition-colors"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
              Tiêu đề *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Nhập tên tác vụ..."
              className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 px-4 text-sm text-[#dae2fd] placeholder-[#c8d8dc]/60"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
              Mô tả
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Chi tiết công việc..."
              className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 px-4 text-sm text-[#dae2fd] placeholder-[#c8d8dc]/60 resize-none"
            />
          </div>

          {/* Status + Priority row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
                Trạng thái
              </label>
              <div className="relative">
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="neon-input w-full appearance-none bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 px-4 text-sm text-[#dae2fd] cursor-pointer"
                >
                  <option value="todo">Cần làm</option>
                  <option value="doing">Đang làm</option>
                  <option value="done">Hoàn thành</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#c8d8dc] pointer-events-none text-lg">
                  expand_more
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">
                Ưu tiên
              </label>
              <div className="relative">
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="neon-input w-full appearance-none bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 px-4 text-sm text-[#dae2fd] cursor-pointer"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#c8d8dc] pointer-events-none text-lg">
                  expand_more
                </span>
              </div>
            </div>
          </div>



          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[#3c494c]/40 text-[#c8d8dc] text-sm font-bold hover:border-[#8aebff]/50 hover:text-[#8aebff] transition-all"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#8aebff] to-[#22d3ee] text-[#005763] text-sm font-bold font-headline shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:shadow-[0_0_25px_rgba(34,211,238,0.5)] transition-all disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo tác vụ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Task Card ───────────────────────────────────────────────────────────────
function TaskCard({ task, onEdit, onDelete, onMove, columnId }) {
  const isHighPriority = task.priority === 'Cao'
  const isDone = columnId === 'done'

  const canMoveNext =
    columnId === 'todo'
      ? 'doing'
      : columnId === 'doing'
      ? 'done'
      : null

  return (
    <div
      className={`task-card group relative bg-[#2d3449] p-4 rounded-xl transition-all duration-300 hover:scale-[1.02] cursor-default border border-transparent ${
        isHighPriority ? 'border-l-2 border-l-[#ffd0e3]' : ''
      } ${isDone ? 'opacity-70 hover:opacity-100' : ''}`}
    >
      {/* Action buttons */}
      <div className="task-actions absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity duration-200 z-10">
        <button
          onClick={() => onEdit(task)}
          className="w-8 h-8 flex items-center justify-center bg-[#0b1326]/80 backdrop-blur-md rounded-lg text-[#c8d8dc] hover:text-[#8aebff] transition-colors"
          title="Chỉnh sửa"
        >
          <span className="material-symbols-outlined text-base">edit</span>
        </button>
        {canMoveNext && (
          <button
            onClick={() => onMove(task.id, canMoveNext)}
            className="w-8 h-8 flex items-center justify-center bg-[#0b1326]/80 backdrop-blur-md rounded-lg text-[#c8d8dc] hover:text-[#8aebff] transition-colors"
            title="Chuyển sang bước tiếp theo"
          >
            <span className="material-symbols-outlined text-base">trending_flat</span>
          </button>
        )}
        <button
          onClick={() => onDelete(task.id)}
          className="w-8 h-8 flex items-center justify-center bg-[#0b1326]/80 backdrop-blur-md rounded-lg text-[#c8d8dc] hover:text-[#ffb4ab] transition-colors"
          title="Xoá"
        >
          <span className="material-symbols-outlined text-base">delete</span>
        </button>
      </div>

      {/* Done badge */}
      {isDone && (
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-green-400/10 text-green-400 uppercase">
            Hoàn thành
          </span>
          <span
            className="material-symbols-outlined text-green-400 text-sm"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            check_circle
          </span>
        </div>
      )}

      {/* Priority badge (top) – show when not done */}
      {!isDone && isHighPriority && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-[#ffd0e3]/20 text-[#ffd0e3] uppercase animate-pulse">
            ⚡ Ưu tiên cao
          </span>
        </div>
      )}

      {/* Title */}
      <h4
        className={`font-bold text-[#dae2fd] mb-2 leading-snug text-sm ${
          isDone ? 'line-through decoration-[#bbc9cd]/50' : ''
        }`}
      >
        {task.title}
      </h4>

      {/* Description */}
      {task.description && !isDone && (
        <p className="text-xs text-[#c8d8dc] line-clamp-2 leading-relaxed mb-3">
          {task.description}
        </p>
      )}

      {/* Footer */}
      {!isDone && (
        <div className="flex justify-end items-center pt-1">
          {task.priority && (
            <span
              className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                PRIORITY_BADGE[task.priority] ?? 'bg-[#8aebff]/10 text-[#8aebff]'
              }`}
            >
              {task.priority}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Kanban Column ────────────────────────────────────────────────────────────
function KanbanColumn({ col, tasks, onEdit, onDelete, onMove, onAddInColumn }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Column Header */}
      <div className="column-header flex items-center justify-between px-2 py-1">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${col.dotColor} ${col.dotShadow}`} />
          <h3 className="font-headline font-bold text-xs tracking-widest text-[#c8d8dc]">
            {col.label}
          </h3>
          <span className="bg-[#222a3d] text-[10px] px-2 py-0.5 rounded-full text-[#c8d8dc] font-bold">
            {tasks.length}
          </span>
        </div>
        <div className="column-actions opacity-0 flex items-center gap-1 transition-opacity duration-200">
          <button
            onClick={() => onAddInColumn(col.id)}
            className="p-1 hover:text-[#8aebff] transition-colors text-[#c8d8dc]"
            title="Thêm tác vụ"
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
          </button>
        </div>
      </div>

      {/* Card List */}
      <div
        className={`flex flex-col gap-4 p-3 bg-[#131b2e] rounded-xl min-h-[600px] ${
          col.id === 'done' ? 'opacity-80' : ''
        }`}
      >
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            columnId={col.id}
            onEdit={onEdit}
            onDelete={onDelete}
            onMove={onMove}
          />
        ))}

        {/* Quick add button */}
        <button
          onClick={() => onAddInColumn(col.id)}
          className="mt-2 py-3 border-2 border-dashed border-[#3c494c]/30 rounded-xl text-[#c8d8dc] text-xs font-bold hover:border-[#8aebff] hover:text-[#8aebff] hover:bg-[#8aebff]/5 transition-all flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          Thêm nhanh tác vụ
        </button>
      </div>
    </div>
  )
}

// ─── Clock Widget ─────────────────────────────────────────────────────────────
function ClockWidget() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const hh = String(time.getHours()).padStart(2, '0')
  const mm = String(time.getMinutes()).padStart(2, '0')
  const ss = String(time.getSeconds()).padStart(2, '0')
  const dd = String(time.getDate()).padStart(2, '0')
  const mo = String(time.getMonth() + 1).padStart(2, '0')
  const yy = time.getFullYear()
  return (
    <div className="fixed bottom-6 right-6 z-[100] p-4 bg-[#060e20]/40 backdrop-blur-md border border-[#8aebff]/20 rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.1)] font-headline flex flex-col items-end pointer-events-none">
      <div className="text-[#8aebff] text-2xl font-bold tracking-tighter leading-none">
        {hh}:{mm}:{ss}
      </div>
      <div className="text-[#8aebff]/60 text-[10px] font-medium tracking-widest uppercase mt-1">
        {dd}/{mo}/{yy}
      </div>
    </div>
  )
}

// ─── Profile Modal ───────────────────────────────────────────────────────────
function ProfileModal({ session, onClose }) {
  const user = session?.user
  const meta = user?.user_metadata || {}
  const joinedAt = user?.created_at ? new Date(user.created_at).toLocaleDateString('vi-VN') : '—'
  const provider = user?.app_metadata?.provider || 'email'

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm mx-4 bg-[#171f33] border border-[#3c494c]/30 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#3c494c]/20 flex items-center justify-between bg-[#222a3d]/50">
          <h3 className="font-bold text-[#dae2fd] text-sm" style={{fontFamily:'Space Grotesk,sans-serif'}}>Thông tin tài khoản</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#c8d8dc] hover:text-[#8aebff] hover:bg-[#8aebff]/10 transition-colors">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>
        <div className="p-6 space-y-4">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full border-2 border-[#8aebff]/40 bg-[#222a3d] flex items-center justify-center overflow-hidden flex-shrink-0">
              {meta.avatar_url ? <img src={meta.avatar_url} alt="avatar" className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-[#8aebff] text-3xl">person</span>}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[#dae2fd] truncate">{meta.full_name || meta.name || 'Người dùng'}</p>
              <p className="text-xs text-[#c8d8dc] truncate">{user?.email}</p>
              <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-[#8aebff]/10 text-[#8aebff] uppercase mt-1 inline-block">{provider}</span>
            </div>
          </div>
          {/* Info rows */}
          {[
            { icon: 'mail', label: 'Email', value: user?.email },
            { icon: 'calendar_month', label: 'Tham gia', value: joinedAt },
            { icon: 'verified_user', label: 'Xác minh', value: user?.email_confirmed_at ? '✓ Đã xác minh' : '✗ Chưa xác minh' },
            { icon: 'key', label: 'Đăng nhập qua', value: provider === 'google' ? 'Google OAuth' : 'Email / Mật khẩu' },
          ].map(({ icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 py-2 border-b border-[#3c494c]/15 last:border-0">
              <span className="material-symbols-outlined text-[#8aebff] text-base w-5 flex-shrink-0">{icon}</span>
              <span className="text-xs text-[#c8d8dc] w-24 flex-shrink-0">{label}</span>
              <span className="text-xs text-[#dae2fd] truncate">{value || '—'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Settings Modal ───────────────────────────────────────────────────────────
function SettingsModal({ darkMode, onToggleDark, onClose, onToast }) {
  const [tab, setTab] = useState('appearance') // 'appearance' | 'password'
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwLoading, setPwLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (pwForm.next.length < 6) { onToast('Mật khẩu mới phải ít nhất 6 ký tự', 'error'); return }
    if (pwForm.next !== pwForm.confirm) { onToast('Mật khẩu xác nhận không khớp', 'error'); return }
    setPwLoading(true)
    const { error } = await supabase.auth.updateUser({ password: pwForm.next })
    if (error) onToast('Lỗi: ' + error.message, 'error')
    else { onToast('Đổi mật khẩu thành công!'); setPwForm({ current: '', next: '', confirm: '' }); onClose() }
    setPwLoading(false)
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm mx-4 bg-[#171f33] border border-[#3c494c]/30 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#3c494c]/20 flex items-center justify-between bg-[#222a3d]/50">
          <h3 className="font-bold text-[#dae2fd] text-sm" style={{fontFamily:'Space Grotesk,sans-serif'}}>Cài đặt</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#c8d8dc] hover:text-[#8aebff] hover:bg-[#8aebff]/10 transition-colors">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>
        {/* Tabs */}
        <div className="flex border-b border-[#3c494c]/20">
          {[['appearance','palette','Giao diện'],['password','lock','Đổi mật khẩu']].map(([id,icon,label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold transition-all ${
                tab === id ? 'text-[#8aebff] shadow-[inset_0_-2px_0_#8aebff] bg-[#8aebff]/5' : 'text-[#c8d8dc] hover:text-[#dae2fd]'
              }`}>
              <span className="material-symbols-outlined text-sm">{icon}</span>{label}
            </button>
          ))}
        </div>
        <div className="p-6">
          {tab === 'appearance' && (
            <div className="space-y-4">
              <p className="text-xs text-[#c8d8dc] uppercase tracking-widest font-bold mb-3">Chế độ hiển thị</p>
              {/* Dark / Light toggle */}
              <div className="flex items-center justify-between p-3 bg-[#222a3d] rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#8aebff]">{darkMode ? 'dark_mode' : 'light_mode'}</span>
                  <div>
                    <p className="text-sm font-bold text-[#dae2fd]">{darkMode ? 'Dark Mode' : 'Light Mode'}</p>
                    <p className="text-[10px] text-[#c8d8dc]">Chuyển đổi giao diện sáng/tối</p>
                  </div>
                </div>
                <button onClick={onToggleDark}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                    darkMode ? 'bg-[#8aebff]' : 'bg-[#3c494c]'
                  }`}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300 ${
                    darkMode ? 'left-6' : 'left-0.5'
                  }`} />
                </button>
              </div>
            </div>
          )}
          {tab === 'password' && (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {[{key:'next',label:'Mật khẩu mới',ph:'Ít nhất 6 ký tự'},{key:'confirm',label:'Xác nhận mật khẩu',ph:'Nhập lại mật khẩu mới'}].map(({key,label,ph}) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold text-[#c8d8dc] uppercase tracking-widest mb-2">{label}</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'} required
                      value={pwForm[key]}
                      onChange={(e) => setPwForm({...pwForm,[key]:e.target.value})}
                      placeholder={ph}
                      className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-xl py-2.5 pl-4 pr-10 text-sm text-[#dae2fd] placeholder-[#c8d8dc]/55"
                    />
                    {key === 'next' && (
                      <button type="button" onClick={() => setShowPw(!showPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c8d8dc]/60 hover:text-[#8aebff]">
                        <span className="material-symbols-outlined text-lg">{showPw ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button type="submit" disabled={pwLoading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8aebff] to-[#22d3ee] text-[#005763] text-sm font-bold shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:shadow-[0_0_25px_rgba(34,211,238,0.5)] transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {pwLoading ? <div className="w-4 h-4 border-2 border-[#005763]/30 border-t-[#005763] rounded-full animate-spin"/> : <span className="material-symbols-outlined text-base">lock_reset</span>}
                {pwLoading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────
function ConfirmModal({ onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="w-full max-w-sm mx-4 bg-[#171f33] border border-[#3c494c]/30 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] p-6 text-center">
        <span
          className="material-symbols-outlined text-[#ffb4ab] text-4xl mb-3 block"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          delete_forever
        </span>
        <h3 className="font-headline font-bold text-[#dae2fd] mb-2">Xoá tác vụ?</h3>
        <p className="text-sm text-[#c8d8dc] mb-6">Hành động này không thể hoàn tác.</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-[#3c494c]/40 text-[#c8d8dc] text-sm font-bold hover:border-[#8aebff]/50 hover:text-[#8aebff] transition-all"
          >
            Huỷ
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-[#93000a] text-[#ffdad6] text-sm font-bold hover:bg-[#93000a]/80 transition-all shadow-[0_0_15px_rgba(147,0,10,0.3)]"
          >
            Xoá
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(undefined)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterPriority, setFilterPriority] = useState('Tất cả')
  const [modal, setModal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState(null)
  const [syncTime, setSyncTime] = useState(null)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('nk-theme') !== 'light')
  const [profileOpen, setProfileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // ── Theme ────────────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle('light-mode', !darkMode)
    localStorage.setItem('nk-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  // ── Auth ────────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  const handleLogout = async () => { await supabase.auth.signOut() }

  const showToast = (msg, type = 'success') => setToast({ msg, type })

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks').select('*').order('created_at', { ascending: false })
    if (error) {
      showToast('Lỗi kết nối Supabase: ' + error.message, 'error')
    } else {
      const mapped = (data ?? []).map((t) => ({ ...t, priority: PRIORITY_FROM_DB[t.priority] ?? t.priority }))
      setTasks(mapped)
      setSyncTime(new Date())
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!session) return
    fetchTasks()
    const channel = supabase.channel('tasks-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, fetchTasks)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [fetchTasks, session])

  // ── Auth guard ───────────────────────────────────────────────────────────
  if (session === undefined) {
    return (
      <div className="min-h-screen bg-[#0b1326] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-[#8aebff]/20 border-t-[#8aebff] rounded-full animate-spin" />
      </div>
    )
  }
  if (session === null) return <LoginPage />


  // ── Add ──────────────────────────────────────────────────────────────────
  const handleSave = async (form) => {
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: PRIORITY_TO_DB[form.priority] ?? form.priority,
    }

    let error
    if (form.id) {
      // Update
      ;({ error } = await supabase.from('tasks').update(payload).eq('id', form.id))
      if (!error) showToast('Đã cập nhật tác vụ!')
    } else {
      // Insert
      ;({ error } = await supabase.from('tasks').insert([payload]))
      if (!error) showToast('Đã tạo tác vụ mới!')
    }

    if (error) {
      showToast('Lỗi: ' + error.message, 'error')
    } else {
      setModal(null)
      fetchTasks()
    }
  }

  // ── Move ─────────────────────────────────────────────────────────────────
  const handleMove = async (id, newStatus) => {
    const { error } = await supabase.from('tasks').update({ status: newStatus }).eq('id', id)
    if (error) {
      showToast('Lỗi: ' + error.message, 'error')
    } else {
      const labels = { todo: 'Cần làm', doing: 'Đang làm', done: 'Hoàn thành' }
      showToast(`Chuyển sang "${labels[newStatus]}"`)
      fetchTasks()
    }
  }

  // ── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    const { error } = await supabase.from('tasks').delete().eq('id', deleteTarget)
    if (error) {
      showToast('Lỗi: ' + error.message, 'error')
    } else {
      showToast('Đã xoá tác vụ')
      fetchTasks()
    }
    setDeleteTarget(null)
  }

  // ── Filtered tasks ───────────────────────────────────────────────────────
  const filtered = tasks.filter((t) => {
    const q = searchQuery.toLowerCase()
    const matchSearch =
      !q || t.title?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
    const matchPriority = filterPriority === 'Tất cả' || t.priority === filterPriority
    return matchSearch && matchPriority
  })

  const formatSync = () => {
    if (!syncTime) return 'Chưa đồng bộ'
    const diff = Math.floor((new Date() - syncTime) / 1000)
    if (diff < 60) return `${diff} giây trước`
    return `${Math.floor(diff / 60)} phút trước`
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="bg-[#0b1326] min-h-screen text-[#dae2fd]" style={{ fontFamily: 'Be Vietnam Pro, sans-serif' }}>
      {/* ── Top Nav ── */}
      <header className="fixed top-0 left-0 w-full flex justify-between items-center px-6 py-3 bg-[#0b1326]/60 backdrop-blur-xl border-b border-cyan-500/10 z-50 shadow-[0_0_20px_rgba(34,211,238,0.1)]">
        <div className="flex items-center gap-8">
          <h1
            className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-cyan-600 bg-clip-text text-transparent tracking-tight"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
          >
            NEON KANBAN
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {/* Reload button */}
          <button
            onClick={fetchTasks}
            disabled={loading}
            className="tooltip-trigger relative p-2 text-[#c8d8dc] hover:text-[#8aebff] transition-colors"
            title="Làm mới"
          >
            <span className={`material-symbols-outlined ${loading ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <div className="tooltip-box absolute bottom-[-40px] left-1/2 -translate-x-1/2 px-2 py-1 bg-[#2d3449] text-[10px] text-[#8aebff] rounded opacity-0 invisible translate-y-2 transition-all duration-200 whitespace-nowrap z-[60]">
              Làm mới
            </div>
          </button>

          {/* Notifications */}
          <button className="p-2 text-[#c8d8dc] hover:text-[#8aebff] transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>

          {/* Dark/Light toggle button in header */}
          <button
            onClick={() => setDarkMode(d => !d)}
            className="p-2 text-[#c8d8dc] hover:text-[#8aebff] transition-colors"
            title={darkMode ? 'Chuyển Light Mode' : 'Chuyển Dark Mode'}
          >
            <span className="material-symbols-outlined">{darkMode ? 'light_mode' : 'dark_mode'}</span>
          </button>

          {/* Avatar */}
          <div className="avatar-trigger relative ml-2">
            <div className="w-10 h-10 rounded-full border-2 border-[#8aebff]/30 p-0.5 cursor-pointer overflow-hidden transition-all duration-300 hover:border-[#8aebff] bg-[#222a3d] flex items-center justify-center">
              {session?.user?.user_metadata?.avatar_url ? (
                <img src={session.user.user_metadata.avatar_url} alt="avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-[#8aebff]">person</span>
              )}
            </div>
            <div className="avatar-dropdown absolute top-full right-0 mt-3 w-64 bg-[#222a3d] border border-[#3c494c]/30 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] opacity-0 invisible translate-y-2 transition-all duration-300 overflow-hidden z-50">
              <div className="p-4 border-b border-[#3c494c]/20 bg-[#2d3449]/50">
                <p className="text-sm font-bold text-[#dae2fd] truncate" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {session?.user?.user_metadata?.full_name || session?.user?.user_metadata?.name || 'Người dùng'}
                </p>
                <p className="text-xs text-[#c8d8dc] truncate">{session?.user?.email}</p>
              </div>
              <div className="py-2">
                <button
                  onClick={() => setProfileOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#c8d8dc] hover:bg-[#8aebff]/10 hover:text-[#8aebff] transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">person</span> Thông tin tài khoản
                </button>
                <button
                  onClick={() => setSettingsOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#c8d8dc] hover:bg-[#8aebff]/10 hover:text-[#8aebff] transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">settings</span> Cài đặt
                </button>
                <div className="h-[1px] bg-[#3c494c]/20 my-1 mx-4" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#ffd0e3] hover:bg-[#ffd0e3]/10 transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">logout</span> Đăng xuất
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Sidebar ── */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#0b1326] flex flex-col pt-20 border-r border-cyan-500/10 z-40 hidden md:flex">
        <div className="px-6 mb-8">
          <div className="flex items-center gap-3 p-3 bg-[#131b2e] rounded-xl border border-cyan-500/5">
            <div className="w-8 h-8 bg-[#8aebff]/20 rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-[#8aebff] text-xl">grid_view</span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-cyan-400" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Command Center
              </h3>
              <p className="text-[10px] text-slate-400">v2.4.0-Stable</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {[
            { icon: 'grid_view', label: 'Công việc', active: true },
            { icon: 'calendar_today', label: 'Lịch trình', active: false },
            { icon: 'bar_chart', label: 'Báo cáo', active: false },
            { icon: 'archive', label: 'Lưu trữ', active: false },
          ].map((item) => (
            <a
              key={item.label}
              href="#"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                item.active
                  ? 'bg-cyan-500/10 text-cyan-400 border-r-4 border-cyan-400'
                  : 'text-slate-300 hover:bg-[#131b2e] hover:text-cyan-300'
              }`}
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="p-6 border-t border-cyan-500/5 space-y-4">
          <a href="#" className="flex items-center gap-3 text-slate-300 hover:text-cyan-300 text-sm transition-colors" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            <span className="material-symbols-outlined text-lg">help</span> Trợ giúp
          </a>
          <a href="#" className="flex items-center gap-3 text-slate-300 hover:text-cyan-300 text-sm transition-colors" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            <span className="material-symbols-outlined text-lg">contact_support</span> Liên hệ
          </a>
        </div>
      </aside>

      {/* ── Main Canvas ── */}
      <main className="pt-24 pl-64 pr-6 min-h-screen bg-[#0b1326] pb-16">
        <div className="max-w-[1400px] mx-auto">
          {/* Page Header */}
          <div className="mb-8 flex justify-between items-end">
            <div>
              <div className="flex items-center gap-2 text-[#8aebff] mb-1">
                <span className="material-symbols-outlined text-sm">terminal</span>
                <span className="text-[10px] font-bold tracking-[0.2em] uppercase">Architecture Stream</span>
              </div>
              <h2 className="text-4xl font-bold text-[#dae2fd]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Công việc Alpha Zero
              </h2>
            </div>
            <div className="flex gap-3 items-center">
              {/* Stats badges */}
              <div className="hidden md:flex gap-2 text-[10px]">
                {COLUMNS.map((col) => (
                  <div key={col.id} className="px-3 py-1.5 bg-[#131b2e] rounded-lg border border-[#3c494c]/20">
                    <span className="text-[#c8d8dc]">{col.label}: </span>
                    <span className="font-bold text-[#8aebff]">
                      {tasks.filter((t) => t.status === col.id).length}
                    </span>
                  </div>
                ))}
              </div>

              {/* New Task button */}
              <button
                onClick={() => setModal({ mode: 'add', task: null, defaultStatus: 'todo' })}
                className="bg-gradient-to-r from-[#8aebff] to-[#22d3ee] text-[#005763] px-6 py-2 rounded-lg font-bold text-sm shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:shadow-[0_0_25px_rgba(34,211,238,0.5)] transition-all"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                Tạo tác vụ mới
              </button>
            </div>
          </div>

          {/* Toolbar */}
          <div className="mb-6 flex flex-wrap gap-4 items-center justify-between bg-[#131b2e]/50 p-4 rounded-xl border border-cyan-500/10">
            <div className="flex-1 min-w-[300px] relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#c8d8dc] text-lg">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm công việc..."
                className="neon-input w-full bg-[#2d3449] border border-[#3c494c]/30 rounded-lg py-2 pl-10 pr-4 text-sm text-[#dae2fd] placeholder-[#c8d8dc]/60"
              />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#c8d8dc] uppercase tracking-widest">Ưu tiên:</span>
              <div className="relative min-w-[140px]">
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="neon-input w-full appearance-none bg-[#2d3449] border border-[#3c494c]/30 rounded-lg py-2 px-3 text-sm text-[#dae2fd] cursor-pointer"
                >
                  <option>Tất cả</option>
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[#c8d8dc] pointer-events-none text-lg">
                  expand_more
                </span>
              </div>
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="w-10 h-10 border-2 border-[#8aebff]/20 border-t-[#8aebff] rounded-full animate-spin" />
              <span className="text-sm text-[#c8d8dc]">Đang tải dữ liệu...</span>
            </div>
          )}

          {/* Kanban Board */}
          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {COLUMNS.map((col) => (
                <KanbanColumn
                  key={col.id}
                  col={col}
                  tasks={filtered.filter((t) => t.status === col.id)}
                  onEdit={(task) => setModal({ mode: 'edit', task })}
                  onDelete={(id) => setDeleteTarget(id)}
                  onMove={handleMove}
                  onAddInColumn={(status) =>
                    setModal({ mode: 'add', task: { status }, defaultStatus: status })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="fixed bottom-0 left-64 right-0 px-6 py-2 bg-[#060e20]/80 backdrop-blur-md border-t border-cyan-500/5 flex justify-between items-center z-30">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${loading ? 'bg-yellow-400' : 'bg-green-400'}`} />
            <span className="text-[10px] text-[#c8d8dc] uppercase font-bold tracking-widest">
              {loading ? 'Syncing...' : 'System Online'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px] text-[#8aebff]">database</span>
            <span className="text-[10px] text-[#c8d8dc]">Supabase Connected</span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-[10px] text-[#c8d8dc]">
          <span>Last sync: {formatSync()}</span>
          <div className="w-[1px] h-3 bg-[#3c494c]/30" />
          <span className="font-bold text-[#8aebff]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            PROJECT_ALPHA_0.1.X
          </span>
        </div>
      </footer>

      {/* ── Clock ── */}
      <ClockWidget />

      {/* ── Modals ── */}
      {modal && (
        <TaskModal
          task={modal.mode === 'edit' ? modal.task : { status: modal.defaultStatus ?? 'todo' }}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {deleteTarget && (
        <ConfirmModal
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
      {profileOpen && <ProfileModal session={session} onClose={() => setProfileOpen(false)} />}
      {settingsOpen && (
        <SettingsModal
          darkMode={darkMode}
          onToggleDark={() => setDarkMode(d => !d)}
          onClose={() => setSettingsOpen(false)}
          onToast={showToast}
        />
      )}

      {/* ── Toast ── */}
      {toast && (
        <Toast
          message={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}
