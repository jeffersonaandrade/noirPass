'use client'

import { ThemeProvider } from '@/contexts/ThemeContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { NotificationProvider } from '@/contexts/NotificationContext'
import Layout from '@/components/Layout/Layout'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <Layout>{children}</Layout>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
