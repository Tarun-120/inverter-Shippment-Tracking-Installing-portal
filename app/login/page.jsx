'use client'

import { AnimatePresence, motion } from 'framer-motion'
import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    Eye,
    EyeOff,
    Key,
    Loader2,
    Lock,
    Mail
} from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import apiService from '../../services/apiService'
import authStorage from '../../services/authStorage'
import { cn } from '../../utils/cn'

const features = [

]

export default function LoginPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)

    const getErrorMessage = (err) => {
        if (!err.response) return 'Cannot reach server. Check your connection.'
        const s = err.response.status
        if (s === 401) return 'Invalid email or password.'
        if (s === 404) return 'Account not found.'
        return err.response.data?.message || 'Login failed. Please try again.'
    }

    const handleLogin = async (e) => {
        e?.preventDefault()
        setLoading(true)
        setError(null)
        setSuccess(null)
        try {
            const res = await apiService.post('/auth/login', { email, password })
            if (res.access_token) {
                await authStorage.setToken(res.access_token)
                if (res.user)
                    await authStorage.setUser({
                        ...res.user,
                        roles: res.roles || [],
                        permissions: res.permissions || []
                    })
                setSuccess('Authenticated successfully.')
                setTimeout(() => {
                    const roles = res.roles || []
                    router.replace(roles.includes('SITE_ENGINEER') || roles.includes('ENGINEER') ? '/assignments' : '/home')
                }, 800)
            }
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    // Animation Variants
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.15, delayChildren: 0.1 }
        }
    }

    const itemLeftVariants = {
        hidden: { opacity: 0, x: -30 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: 'easeOut' } }
    }

    const itemRightVariants = {
        hidden: { opacity: 0, x: 30 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: 'easeOut' } }
    }

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 font-sans">
            {/* Premium Background Overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.12),_transparent_50%),_radial-gradient(ellipse_at_bottom_left,_rgba(168,85,247,0.08),_transparent_50%)] pointer-events-none" />
            <div className="absolute inset-0 backdrop-blur-[1px] pointer-events-none" />

            {/* Subtle Grid Pattern */}
            <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.08'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                }}
            />

            {/* Floating Orbs */}
            <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 0.3, scale: 1 }}
                transition={{ duration: 2, ease: 'easeOut' }}
                className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 0.2, scale: 1 }}
                transition={{ duration: 2, delay: 0.3, ease: 'easeOut' }}
                className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]"
            />

            {/* Top Branding */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="absolute left-8 top-8 z-20"
            >
                <div className="flex items-center gap-3">
                    <Image
                        src="/assets/voltcore_logo_white.png"
                        alt="VoltCore"
                        width={140}
                        height={40}
                        className="object-contain"
                        priority
                    />

                </div>
            </motion.div>

            {/* Bottom Copyright */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                transition={{ duration: 1.5, delay: 1 }}
                className="absolute bottom-6 left-8 z-20 hidden lg:block"
            >
                <p className="text-[10px] font-medium tracking-widest text-slate-600">
                    © 2025 VOLTCORE – ALL RIGHTS RESERVED
                </p>
            </motion.div>

            {/* Bottom Right Co-branding */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 0.6, y: 0 }}
                whileHover={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.5 }}
                className="absolute bottom-6 right-8 z-20 flex items-center gap-3"
            >

                <Image
                    src="/assets/parent_company_logo.png"
                    alt="Parent Company"
                    width={60}
                    height={15}
                    className="object-contain opacity-100"
                />
            </motion.div>

            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="relative z-10 flex w-full max-w-6xl flex-col items-center justify-center gap-12 lg:flex-row lg:gap-24"
            >
                {/* Left Panel – Value Proposition */}
                <motion.div variants={itemLeftVariants} className="hidden max-w-md lg:block">
                    <div className="space-y-4">
                        <div className="space-y-3">


                            <h1 className="text-2xl font-black leading-[1.1] tracking-tight text-white">
                                Energy with Intelligence
                            </h1>

                            <p className="text-sm leading-relaxed text-slate-400/90">
                                Unified portal for real-time fleet intelligence, logistics tracking, and multi-role security.
                            </p>
                        </div>

                        {/* Feature Grid */}
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {features.map((feat, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.3 + idx * 0.1 }}
                                    className="group rounded-2xl border border-slate-800/60 bg-slate-900/40 p-4 backdrop-blur-sm transition-all hover:border-indigo-500/40 hover:bg-slate-900/80"
                                >
                                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20">
                                        <feat.icon size={18} />
                                    </div>
                                    <h3 className="text-sm font-semibold text-white">{feat.title}</h3>
                                    <p className="text-xs text-slate-500">{feat.desc}</p>
                                </motion.div>
                            ))}
                        </div>

                        {/* Hardware Visual */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 0.9, scale: 1 }}
                            transition={{ delay: 0.5 }}
                            className="relative mt-6 flex justify-center"
                        >
                            <div className="absolute -inset-10 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 blur-[60px]" />
                            <Image
                                src="/assets/voltcore_bess_unit.png"
                                alt="BESS Core Unit"
                                width={320}
                                height={220}
                                className="relative z-10 object-contain drop-shadow-2xl"
                                priority
                            />
                        </motion.div>
                    </div>
                </motion.div>

                {/* Right Panel – Login Card (Premium) */}
                <motion.div variants={itemRightVariants} className="w-full max-w-[420px]">
                    <div className="relative">
                        {/* Glow Effect */}
                        <div className="absolute -inset-1 rounded-[40px] bg-gradient-to-r from-indigo-500/20 to-purple-500/20 blur-2xl" />

                        {/* Card */}
                        <div className="relative rounded-[32px] border border-slate-800/50 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl md:p-10">
                            {/* Header */}
                            <div className="mb-8 text-center">
                                <div className="mb-4 inline-flex rounded-full bg-indigo-500/10 p-2">
                                    <Lock size={20} className="text-indigo-400" />
                                </div>
                                <h2 className="text-1xl font-bold text-white">Secure Access</h2>
                                <p className="mt-1 text-xs text-slate-500">Enter your credentials to continue</p>
                            </div>

                            <form onSubmit={handleLogin} className="space-y-5">
                                {/* Email Field */}
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2 text-xs font-medium  tracking-wider text-slate-400">
                                        <Mail size={12} /> Work Email
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="name@example.com"
                                            required
                                            className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/50 pl-11 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                        />
                                        <Mail
                                            size={16}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                                        />
                                    </div>
                                </div>

                                {/* Password Field */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="flex items-center gap-2 text-xs font-medium  tracking-wider text-slate-400">
                                            <Key size={12} /> Password
                                        </label>
                                        <button
                                            type="button"
                                            className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                                        >
                                            Forgot?
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            required
                                            className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/50 pl-11 pr-11 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                        />
                                        <Lock
                                            size={16}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors hover:text-slate-400"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Alerts */}
                                <AnimatePresence>
                                    {error && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="flex items-start gap-3 rounded-xl border border-red-800/50 bg-red-950/30 p-3"
                                        >
                                            <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
                                            <p className="text-xs font-medium text-red-200">{error}</p>
                                        </motion.div>
                                    )}
                                    {success && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="flex items-start gap-3 rounded-xl border border-emerald-800/50 bg-emerald-950/30 p-3"
                                        >
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" />
                                            <p className="text-xs font-medium text-emerald-200">{success}</p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={cn(
                                        'group relative h-10 w-full overflow-hidden rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40',
                                        loading && 'cursor-not-allowed opacity-70'
                                    )}
                                >
                                    <span className="absolute inset-0 bg-white/10 opacity-0 transition-opacity group-hover:opacity-100" />
                                    <span className="relative flex items-center justify-center gap-2">
                                        {loading ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                Authenticating...
                                            </>
                                        ) : (
                                            <>
                                                Access Portal
                                                <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                                            </>
                                        )}
                                    </span>
                                </button>

                                {/* Register Link */}
                                <div className="pt-4 text-center">
                                    <button
                                        type="button"
                                        onClick={() => router.push('/auth/register')}
                                        className="text-xs font-medium text-slate-500 transition-colors hover:text-indigo-400"
                                    >
                                        New user? Request access →
                                    </button>
                                </div>
                            </form>


                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </div>
    )
}