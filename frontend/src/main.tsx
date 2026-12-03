import { Component,StrictMode,type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient,QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import '@fontsource-variable/inter'
import './styles/app.css'
import { AppRoutes } from './app/router'
import { onSessionExpired } from './services/api'

const query = new QueryClient({defaultOptions:{ queries:{ retry:false,staleTime:15_000,refetchOnWindowFocus:false } }})
onSessionExpired(() => {
  void query.cancelQueries()
  query.removeQueries({predicate:q => q.queryKey[0] !== 'session'})
  query.setQueryData(['session'],null)
})
class AppError extends Component<{ children:ReactNode },{ failed:boolean }> {
  state = { failed:false }
  static getDerivedStateFromError() { return { failed:true } }
  render() {
    return this.state.failed ? <main className="empty app-failed" role="alert"><h1>SmartCity could not continue</h1><p>Reload the application to recover your workspace.</p><button className="button button-primary" onClick={() => location.reload()}>Reload application</button></main> : this.props.children
  }
}
createRoot(document.getElementById('root')!).render(<StrictMode><AppError><QueryClientProvider client={query}><BrowserRouter><AppRoutes/></BrowserRouter><Toaster richColors position="bottom-right"/></QueryClientProvider></AppError></StrictMode>)
