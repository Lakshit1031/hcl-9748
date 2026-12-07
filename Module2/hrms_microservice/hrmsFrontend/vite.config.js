import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'HRMS_')
  const gateway = env.HRMS_GATEWAY_URL || 'http://localhost:8080'
  const proxy = {
    '/v1/user/api': { target: env.HRMS_ATTENDANCE_URL || gateway, changeOrigin: true },
    '/api/payroll': { target: env.HRMS_PAYROLL_URL || gateway, changeOrigin: true },
  }
  return { plugins: [react()], server: { proxy }, preview: { proxy } }
})
