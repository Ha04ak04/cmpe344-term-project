import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, ChevronDown, ChevronRight, ClipboardList, FlaskConical, Gauge, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Tag, UserRound, Users, Wrench, X, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { api, mockMode } from '../services/api'
import { resetDemo } from '../services/mock/service'
import { ServiceError } from '../services/api/contract'
import { sessionKey, useSession } from '../hooks/data'
import { errorMessage, initials } from '../lib/format'
import { roleNames, type RoleName, type Session } from '../types/model'
import { Button } from '../components/ui/button'
import { Confirm } from '../components/ui/confirm'
import { Loading, Problem } from '../components/shared'
import { Brand } from './auth'
import { ThemeToggle } from '../components/theme-toggle'

type Item = { to: string; label: string; icon: LucideIcon }
const home = { to:'/',label:'Dashboard',icon:LayoutDashboard }
const reports = { to:'/complaints',label:'Complaints',icon:ClipboardList }
const orders = { to:'/repairs',label:'Repairs',icon:Wrench }
const profile = { to:'/profile',label:'Profile',icon:UserRound }
const groups: Record<RoleName,[string,Item[]][]> = {
  EMPLOYEE: [['Overview',[home]],['Operations',[reports,orders]],['People',[
    {to:'/citizens',label:'Citizens',icon:Users},{to:'/workers',label:'Workers',icon:Wrench},
    {to:'/employees',label:'Employees',icon:Users},{to:'/users',label:'User Accounts',icon:UserRound}]],
    ['Configuration',[{to:'/categories',label:'Categories',icon:Tag}]],['Reporting',[{to:'/analytics',label:'Analytics',icon:BarChart3}]],['Account',[profile]]],
  WORKER: [['Workspace',[home,{...reports,label:'Assigned Complaints'},{...orders,label:'My Repairs'},{to:'/performance',label:'Performance',icon:Gauge}]],['Account',[profile]]],
  CITIZEN: [['Workspace',[home,{to:'/complaints/new',label:'Submit Complaint',icon:Plus},{...reports,label:'My Complaints'}]],['Account',[profile]]],
}
export function Gate({ roles }: { roles?: RoleName[] }) {
  const session = useSession()
  const location = useLocation()
  if (session.isPending) return <Loading/>
  if (session.isError) return <Problem error={session.error} retry={() => void session.refetch()}/>
  if (!session.data) return <Navigate to="/login" state={{ from:location.pathname + location.search }} replace/>
  if (roles && !roles.includes(session.data.role)) return <Problem error={new ServiceError(403,'Your role does not have access to this page.')}/>
  return roles ? <Outlet/> : <Layout user={session.data}/>
}
function Layout({ user }: { user: Session }) {
  const [collapsed,setCollapsed] = useState(false)
  const [drawer,setDrawer] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const client = useQueryClient()
  const logout = useMutation({ mutationFn:api.logout, onSuccess:exit,onError:error => toast.error(errorMessage(error)) })
  function exit() {
    void client.cancelQueries()
    client.removeQueries({ predicate:q => q.queryKey[0] !== 'session' })
    client.setQueryData(sessionKey,null)
    navigate('/login',{replace:true})
  }
  const segments = location.pathname.split('/').filter(Boolean)
  const section = groups[user.role].flatMap(([,items]) => items).find(i => i.to === '/' + segments[0])
  const context = { EMPLOYEE:'Municipal operations', WORKER:'Field operations', CITIZEN:'Resident services' }[user.role]
  const title = section?.label ?? (segments.length ? 'Workspace' : 'Dashboard')
  const sub = segments.length > 1 ? segments.at(-1) === 'new' ? (segments[0] === 'complaints' ? 'Submit complaint' : 'Create repair') : segments.at(-1) === 'edit' ? 'Edit record' : 'Details' : null
  return <div className={'shell' + (collapsed ? ' collapsed' : '')} onKeyDown={e => { if (e.key === 'Escape') setDrawer(false) }}>
    <a className="skip" href="#main">Skip to content</a>
    {drawer && <button className="drawer-cover" aria-label="Close navigation" onClick={() => setDrawer(false)}/>}
    <aside className={'sidebar' + (drawer ? ' drawer-open' : '')} aria-label="Workspace navigation" id="workspace-navigation">
      <Link to="/" aria-label="SmartCity dashboard" className="brand-link" onClick={() => setDrawer(false)}><Brand/></Link>
      <button className="icon-plain drawer-close" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={20}/></button>
      <nav>{groups[user.role].map(([group,items]) => <section key={group}><span className="nav-heading">{group}</span>{items.map(i => <NavLink key={i.to} to={i.to} end={i.to === '/' || (i.to === '/complaints' && location.pathname === '/complaints/new')} title={i.label} onClick={() => setDrawer(false)}><i.icon size={18}/><span>{i.label}</span></NavLink>)}
        {group === 'Account' && <button className="nav-logout" type="button" title="Log out" disabled={logout.isPending} onClick={() => logout.mutate()}><LogOut size={18}/><span>Log out</span></button>}</section>)}</nav>
      <div className="sidebar-bottom"><span className="avatar">{initials(user.full_name)}</span><div><strong>{user.full_name}</strong><small>{roleNames[user.role]}</small></div></div>
    </aside>
    <div className="workspace"><header className="topbar"><div className="top-start">
      <Button variant="ghost" size="icon" className="desktop-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}</Button>
      <Button variant="ghost" size="icon" className="mobile-toggle" aria-label="Open menu" aria-controls="workspace-navigation" aria-expanded={drawer} onClick={() => setDrawer(!drawer)}><Menu size={21}/></Button>
      <nav aria-label="Breadcrumb" className="crumb"><Link to="/">{context}</Link><ChevronRight size={14}/>{sub && section ? <><Link to={section.to}>{title}</Link><ChevronRight size={14}/><strong>{sub}</strong></> : <strong>{title}</strong>}</nav></div>
      <div className="top-end"><ThemeToggle/>{mockMode && <span className="demo-tag"><FlaskConical size={14}/> Demo mode</span>}
        <details className="account-menu"><summary title="Account menu"><span className="avatar">{initials(user.full_name)}</span><span className="account-name">{user.full_name}<small>{roleNames[user.role]}</small></span><ChevronDown size={14}/></summary><div className="account-popup">
          <Button asChild variant="ghost"><Link to="/profile">Profile</Link></Button>
          {mockMode && <Confirm trigger={<Button variant="ghost">Reset demo data</Button>} title="Reset demo data?" description="This clears the changes made in this browser and signs you out." accept="Reset data" onAccept={() => { resetDemo(); exit(); toast.success('Demo data reset') }}/>}
          <Button variant="ghost" disabled={logout.isPending} onClick={() => logout.mutate()}>Log out</Button>
        </div></details>
      </div></header>
      <main id="main" className="content"><Outlet context={user}/></main><footer className="app-footer">SmartCity Municipal Services <span>CMPE344 · Cyprus International University</span></footer>
    </div>
  </div>
}



