import { AuditList } from '../admin/AdminAuditScreen'
import { fetchSalonAudit } from '../../api/salonApi'
import { useAuth } from '../../auth/AuthContext'

// Owner / Manager: who changed what in this salon, newest first. Read only (same as the website's Audit history).
export default function AuditScreen() {
  const { activeSalonId } = useAuth()
  return <AuditList queryKey={['audit', activeSalonId]} fetchPage={fetchSalonAudit} />
}
