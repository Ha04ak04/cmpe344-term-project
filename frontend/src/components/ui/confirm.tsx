import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactNode } from 'react'
import { Button } from './button'
export function Confirm({ trigger, title, description, accept, onAccept }: { trigger: ReactNode; title: string; description: string; accept: string; onAccept: () => void }) {
  return <AlertDialog.Root><AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger><AlertDialog.Portal>
    <AlertDialog.Overlay className="dialog-overlay" />
    <AlertDialog.Content className="dialog">
      <AlertDialog.Title>{title}</AlertDialog.Title>
      <AlertDialog.Description>{description}</AlertDialog.Description>
      <div className="actions"><AlertDialog.Cancel asChild><Button variant="outline">Back</Button></AlertDialog.Cancel>
      <AlertDialog.Action asChild><Button variant="danger" onClick={onAccept}>{accept}</Button></AlertDialog.Action></div>
    </AlertDialog.Content>
  </AlertDialog.Portal></AlertDialog.Root>
}
