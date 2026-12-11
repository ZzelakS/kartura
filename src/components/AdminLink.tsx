import { Link } from 'react-router-dom'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { isConvexConfigured } from '@/lib/convex'

interface Viewer { email: string | null; isAdmin: boolean; allowlistConfigured: boolean }

function DashboardLink() {
  const viewer = useQuery(api.products.viewer) as Viewer | null | undefined
  if (!viewer?.isAdmin) return null
  return <Link to="/admin" className="link link-quiet text-sm">Dashboard</Link>
}

/** Visible in the nav only once an approved admin is signed in. */
export function AdminNavLink() {
  if (!isConvexConfigured) return null
  return <DashboardLink />
}

/** Always present, deliberately quiet. */
export function StudioFooterLink() {
  return <Link to="/admin" className="text-xs text-paper/40 transition-colors duration-500 hover:text-paper">Admin</Link>
}
