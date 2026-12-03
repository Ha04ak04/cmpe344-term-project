import { useQueryClient } from '@tanstack/react-query'
import { sessionKey,useSession,useWrite } from '../../hooks/data'
import { api } from '../../services/api'
import { date,initials } from '../../lib/format'
import { roleNames,type ProfileInput } from '../../types/model'
import { Details,PageHeader,Panel } from '../../components/shared'
import { RecordForm,formValues } from '../../components/record-form'
import { identity,identityFields,profileFields,profileInput } from '../management/fields'

export function ProfilePage(){
  const session=useSession().data!,client=useQueryClient()
  const write=useWrite((v:ProfileInput)=>api.profile(v),'Profile saved',s=>client.setQueryData(sessionKey,s))
  const fields=[...identityFields,...profileFields[session.role]]
  return <><PageHeader title="My Profile" description="Review and update your account and profile information."/>
    <div className="detail-grid"><Panel title="Profile information"><RecordForm key={session.user.UpdatedAt} fields={fields} initial={formValues({...session.user,...session.profile})} busy={write.isPending} submit={v=>write.mutate({...identity(v),...profileInput(session.role,v)})}/></Panel>
    <Panel title="Account details"><div className="panel-body"><span className="avatar avatar-large">{initials(session.full_name)}</span><Details entries={[
      ['Name',session.full_name],['User type',roleNames[session.role]],['User ID',session.user.UserID],['Member since',date(session.user.CreatedAt)],
    ]}/></div></Panel></div></>
}
