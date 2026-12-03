import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export function Password({ input, placeholder = 'Enter your password' }: { input: React.InputHTMLAttributes<HTMLInputElement>; placeholder?: string }) {
  const [visible,setVisible] = useState(false)
  return <span className="password"><input {...input} type={visible ? 'text' : 'password'} placeholder={placeholder}/><button type="button" className="icon-plain" title={visible ? 'Hide password' : 'Show password'} aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>
}
