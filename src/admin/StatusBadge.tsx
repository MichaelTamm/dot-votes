import React from 'react';
import { Chip } from '@mui/material';
import { useRecordContext } from 'react-admin';
import { AlertCircle, Archive, CheckCircle } from 'lucide-react';

const StatusBadge = (props: { label?: string }) => {
  const record = useRecordContext();
  if (!record) return null;

  const status = record._status;
  let label = 'Aktiv';
  let color: any = 'success';
  let icon = <CheckCircle size={14} />;

  if (status === 'closed') {
    label = 'Beendet';
    color = 'default';
    icon = <AlertCircle size={14} />;
  } else if (status === 'archived') {
    label = 'Archiviert';
    color = 'error';
    icon = <Archive size={14} />;
  }

  return (
    <Chip 
      icon={icon as any}
      label={label} 
      color={color} 
      variant="outlined" 
      size="small"
      sx={{ 
        borderRadius: '8px', 
        fontWeight: 'bold',
        fontSize: '0.75rem',
        borderWidth: '2px'
      }} 
    />
  );
};

export default StatusBadge;
